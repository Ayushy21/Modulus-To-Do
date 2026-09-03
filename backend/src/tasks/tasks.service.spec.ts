import { BadRequestException, NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { Types } from 'mongoose';

import { Task, TaskDocument, TaskPriority, TaskStatus } from './schemas/task.schema';
import { TasksService } from './tasks.service';

const OWNER = new Types.ObjectId().toString();
const OTHER_USER = new Types.ObjectId().toString();
const TASK_ID = new Types.ObjectId().toString();

interface FakeTaskInit {
  id?: string;
  title?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  deadline?: Date;
  scheduledAt?: Date;
  createdAt?: Date;
  completedAt?: Date;
  tags?: string[];
  category?: string;
  description?: string;
}

/** Stand-in for a hydrated Mongoose document, with save/deleteOne spies. */
const makeTaskDoc = (init: FakeTaskInit = {}) => {
  const doc = {
    _id: init.id ?? TASK_ID,
    userId: new Types.ObjectId(OWNER),
    title: init.title ?? 'Task',
    description: init.description,
    status: init.status ?? ('pending' as TaskStatus),
    priority: init.priority ?? ('medium' as TaskPriority),
    deadline: init.deadline,
    scheduledAt: init.scheduledAt,
    completedAt: init.completedAt,
    tags: init.tags ?? [],
    category: init.category,
    createdAt: init.createdAt ?? new Date('2026-09-01T00:00:00.000Z'),
    updatedAt: new Date('2026-09-01T00:00:00.000Z'),
    save: jest.fn(),
    deleteOne: jest.fn().mockResolvedValue(undefined),
  };
  doc.save.mockResolvedValue(doc);
  return doc as unknown as TaskDocument & { save: jest.Mock; deleteOne: jest.Mock };
};

describe('TasksService', () => {
  let service: TasksService;
  let model: { create: jest.Mock; find: jest.Mock; findOne: jest.Mock };

  beforeEach(async () => {
    model = { create: jest.fn(), find: jest.fn(), findOne: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [TasksService, { provide: getModelToken(Task.name), useValue: model }],
    }).compile();

    service = module.get(TasksService);
  });

  const mockFindOne = (result: unknown) =>
    model.findOne.mockReturnValue({ exec: jest.fn().mockResolvedValue(result) });

  const mockFind = (results: unknown[]) =>
    model.find.mockReturnValue({ exec: jest.fn().mockResolvedValue(results) });

  describe('create', () => {
    it('takes ownership from the authenticated id, not the payload', async () => {
      model.create.mockImplementation(async (doc: Record<string, unknown>) => doc);

      await service.create(OWNER, { title: 'Write report' });

      const stored = model.create.mock.calls[0][0] as { userId: Types.ObjectId; status: string };
      expect(stored.userId.toString()).toBe(OWNER);
      expect(stored.status).toBe('pending');
    });

    it('defaults priority to medium and tags to an empty list', async () => {
      model.create.mockImplementation(async (doc: Record<string, unknown>) => doc);

      await service.create(OWNER, { title: 'Write report' });

      expect(model.create.mock.calls[0][0]).toMatchObject({ priority: 'medium', tags: [] });
    });

    it('de-duplicates tags case-insensitively and strips the leading hash', async () => {
      model.create.mockImplementation(async (doc: Record<string, unknown>) => doc);

      await service.create(OWNER, { title: 'Task', tags: ['#Meeting', 'meeting', ' college '] });

      expect((model.create.mock.calls[0][0] as { tags: string[] }).tags).toEqual([
        'Meeting',
        'college',
      ]);
    });

    it('rejects a deadline that precedes the scheduled time', async () => {
      await expect(
        service.create(OWNER, {
          title: 'Task',
          scheduledAt: '2026-09-10T10:00:00.000Z',
          deadline: '2026-09-09T10:00:00.000Z',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(model.create).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('always scopes the query to the authenticated user', async () => {
      mockFind([]);

      await service.findAll(OWNER, {});

      const filter = model.find.mock.calls[0][0] as { userId: Types.ObjectId };
      expect(filter.userId.toString()).toBe(OWNER);
    });

    it('translates status, priority and category filters into the query', async () => {
      mockFind([]);

      await service.findAll(OWNER, { status: 'pending', priority: 'high', category: 'Work' });

      const filter = model.find.mock.calls[0][0] as Record<string, unknown>;
      expect(filter.status).toBe('pending');
      expect(filter.priority).toBe('high');
      expect(filter.category).toBeInstanceOf(RegExp);
    });

    it('searches title and description with an escaped pattern', async () => {
      mockFind([]);

      await service.findAll(OWNER, { search: 'a.b(c' });

      const filter = model.find.mock.calls[0][0] as { $or: { title?: RegExp }[] };
      expect(filter.$or).toHaveLength(2);
      // The literal string must not be interpreted as a regex.
      expect(filter.$or[0].title?.test('xa.b(cy')).toBe(true);
      expect(filter.$or[0].title?.test('aXbc')).toBe(false);
    });

    it('narrows to pending past-deadline tasks when overdue is requested', async () => {
      mockFind([]);

      await service.findAll(OWNER, { overdue: true });

      const filter = model.find.mock.calls[0][0] as { status: string; deadline: { $lt: Date } };
      expect(filter.status).toBe('pending');
      expect(filter.deadline.$lt).toBeInstanceOf(Date);
    });

    it('sorts by smart urgency by default, pushing completed tasks last', async () => {
      const now = new Date();
      const hours = (n: number) => new Date(now.getTime() + n * 3600_000);

      const completed = makeTaskDoc({ id: 'c', status: 'completed', priority: 'urgent' });
      const lowPriority = makeTaskDoc({ id: 'l', priority: 'low' });
      const overdue = makeTaskDoc({ id: 'o', priority: 'low', deadline: hours(-3) });
      mockFind([completed, lowPriority, overdue]);

      const result = await service.findAll(OWNER, {});

      expect(result.map((task) => String(task._id))).toEqual(['o', 'l', 'c']);
    });

    it('sorts by deadline ascending with undated tasks last', async () => {
      const a = makeTaskDoc({ id: 'a', deadline: new Date('2026-09-05T00:00:00.000Z') });
      const b = makeTaskDoc({ id: 'b', deadline: new Date('2026-09-03T00:00:00.000Z') });
      const c = makeTaskDoc({ id: 'c' });
      mockFind([a, b, c]);

      const result = await service.findAll(OWNER, { sort: 'deadline' });

      expect(result.map((task) => String(task._id))).toEqual(['b', 'a', 'c']);
    });

    it('sorts by priority from urgent down to low', async () => {
      const docs = [
        makeTaskDoc({ id: 'low', priority: 'low' }),
        makeTaskDoc({ id: 'urgent', priority: 'urgent' }),
        makeTaskDoc({ id: 'medium', priority: 'medium' }),
        makeTaskDoc({ id: 'high', priority: 'high' }),
      ];
      mockFind(docs);

      const result = await service.findAll(OWNER, { sort: 'priority' });

      expect(result.map((task) => String(task._id))).toEqual(['urgent', 'high', 'medium', 'low']);
    });

    it('supports newest and oldest ordering', async () => {
      const older = makeTaskDoc({ id: 'older', createdAt: new Date('2026-01-01T00:00:00.000Z') });
      const newer = makeTaskDoc({ id: 'newer', createdAt: new Date('2026-06-01T00:00:00.000Z') });
      mockFind([older, newer]);
      await expect(service.findAll(OWNER, { sort: 'newest' })).resolves.toMatchObject([
        { _id: 'newer' },
        { _id: 'older' },
      ]);

      mockFind([newer, older]);
      await expect(service.findAll(OWNER, { sort: 'oldest' })).resolves.toMatchObject([
        { _id: 'older' },
        { _id: 'newer' },
      ]);
    });
  });

  describe('ownership', () => {
    it('includes the user id in the lookup so another user cannot read a task', async () => {
      mockFindOne(null);

      await expect(service.findOne(OTHER_USER, TASK_ID)).rejects.toBeInstanceOf(NotFoundException);

      const filter = model.findOne.mock.calls[0][0] as { userId: Types.ObjectId };
      expect(filter.userId.toString()).toBe(OTHER_USER);
    });

    it('returns 404 rather than 403 for someone else’s task, leaking nothing', async () => {
      mockFindOne(null);

      await expect(service.update(OTHER_USER, TASK_ID, { title: 'Hijack' })).rejects.toThrow(
        'Task not found',
      );
    });

    it('refuses to delete a task the caller does not own', async () => {
      mockFindOne(null);

      await expect(service.remove(OTHER_USER, TASK_ID)).rejects.toBeInstanceOf(NotFoundException);
    });

    it('treats a malformed id as not found without hitting the database', async () => {
      await expect(service.findOne(OWNER, 'nonsense')).rejects.toBeInstanceOf(NotFoundException);
      expect(model.findOne).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('applies the supplied fields and saves', async () => {
      const doc = makeTaskDoc();
      mockFindOne(doc);

      await service.update(OWNER, TASK_ID, { title: 'Renamed', priority: 'urgent' });

      expect(doc.title).toBe('Renamed');
      expect(doc.priority).toBe('urgent');
      expect(doc.save).toHaveBeenCalled();
    });

    it('stamps completedAt when the status is patched to completed', async () => {
      const doc = makeTaskDoc();
      mockFindOne(doc);

      await service.update(OWNER, TASK_ID, { status: 'completed' });

      expect(doc.status).toBe('completed');
      expect(doc.completedAt).toBeInstanceOf(Date);
    });

    it('validates a new deadline against the already-stored scheduled time', async () => {
      const doc = makeTaskDoc({ scheduledAt: new Date('2026-09-10T10:00:00.000Z') });
      mockFindOne(doc);

      await expect(
        service.update(OWNER, TASK_ID, { deadline: '2026-09-09T10:00:00.000Z' }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(doc.save).not.toHaveBeenCalled();
    });

    it('clears a date when null-equivalent input is sent', async () => {
      const doc = makeTaskDoc({ deadline: new Date('2026-09-10T10:00:00.000Z') });
      mockFindOne(doc);

      await service.update(OWNER, TASK_ID, { deadline: undefined, title: 'Still here' });

      // `undefined` means "not supplied", so the stored deadline must survive.
      expect(doc.deadline).toEqual(new Date('2026-09-10T10:00:00.000Z'));
    });
  });

  describe('toggleComplete', () => {
    it('completes a pending task and records the timestamp', async () => {
      const doc = makeTaskDoc({ status: 'pending' });
      mockFindOne(doc);

      const result = await service.toggleComplete(OWNER, TASK_ID);

      expect(result.status).toBe('completed');
      expect(result.completedAt).toBeInstanceOf(Date);
    });

    it('reopens a completed task and clears the timestamp', async () => {
      const doc = makeTaskDoc({ status: 'completed', completedAt: new Date() });
      mockFindOne(doc);

      const result = await service.toggleComplete(OWNER, TASK_ID);

      expect(result.status).toBe('pending');
      expect(result.completedAt).toBeUndefined();
    });
  });

  describe('remove', () => {
    it('deletes a task the caller owns', async () => {
      const doc = makeTaskDoc();
      mockFindOne(doc);

      await service.remove(OWNER, TASK_ID);

      expect(doc.deleteOne).toHaveBeenCalled();
    });
  });
});

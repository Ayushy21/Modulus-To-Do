import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';

import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/filters/http-exception.filter';
import { TransformInterceptor } from '../src/common/interceptors/transform.interceptor';

/**
 * Full HTTP round-trip against a real (in-memory) MongoDB.
 *
 * This is the suite that proves the pieces actually fit together: routing,
 * global validation, the JWT guard, ownership scoping and persistence. It needs
 * no installed database — mongodb-memory-server starts a throwaway mongod.
 */
describe('Todo API (e2e)', () => {
  let app: INestApplication;
  let mongo: MongoMemoryServer;
  let server: ReturnType<INestApplication['getHttpServer']>;

  const alice = { name: 'Alice', email: 'alice@example.com', password: 'Password123' };
  const bob = { name: 'Bob', email: 'bob@example.com', password: 'Password456' };

  let aliceToken: string;
  let bobToken: string;

  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();

    // The app reads config from the environment, so point it at the temp server.
    process.env.MONGODB_URI = mongo.getUri('todo_app_e2e');
    process.env.JWT_SECRET = 'e2e-test-secret-value-long-enough';
    process.env.JWT_EXPIRES_IN = '1h';

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    // Mirror the runtime wiring from main.ts so the tests exercise the real setup.
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    app.useGlobalFilters(new AllExceptionsFilter());
    app.useGlobalInterceptors(new TransformInterceptor());

    await app.init();
    server = app.getHttpServer();
  });

  afterAll(async () => {
    await app?.close();
    await mongoose.disconnect();
    await mongo?.stop();
  });

  describe('registration', () => {
    it('creates an account and returns a token (201)', async () => {
      const response = await request(server).post('/api/auth/register').send(alice).expect(201);

      expect(response.body.data.accessToken).toEqual(expect.any(String));
      expect(response.body.data.user).toMatchObject({ email: alice.email, name: alice.name });
      expect(response.body.data.user.id).toEqual(expect.any(String));
      aliceToken = response.body.data.accessToken;
    });

    it('never returns the password hash', async () => {
      const response = await request(server).post('/api/auth/register').send(bob).expect(201);

      expect(JSON.stringify(response.body)).not.toContain('passwordHash');
      expect(response.body.data.user.passwordHash).toBeUndefined();
      bobToken = response.body.data.accessToken;
    });

    it('rejects a duplicate email with 409', async () => {
      await request(server).post('/api/auth/register').send(alice).expect(409);
    });

    it('treats emails case-insensitively when detecting duplicates', async () => {
      await request(server)
        .post('/api/auth/register')
        .send({ ...alice, email: 'ALICE@Example.com' })
        .expect(409);
    });

    it('rejects a weak password with 400 and a helpful message', async () => {
      const response = await request(server)
        .post('/api/auth/register')
        .send({ email: 'weak@example.com', password: 'short' })
        .expect(400);

      // All broken rules are reported in `errors`; `message` is just the first.
      expect(response.body.errors).toEqual(
        expect.arrayContaining([expect.stringContaining('at least 8 characters')]),
      );
    });

    it('rejects a password with no digit', async () => {
      await request(server)
        .post('/api/auth/register')
        .send({ email: 'nodigit@example.com', password: 'PasswordOnly' })
        .expect(400);
    });

    it('rejects a malformed email', async () => {
      await request(server)
        .post('/api/auth/register')
        .send({ email: 'not-an-email', password: 'Password123' })
        .expect(400);
    });

    it('rejects unknown fields (forbidNonWhitelisted)', async () => {
      await request(server)
        .post('/api/auth/register')
        .send({ ...alice, email: 'x@example.com', role: 'admin' })
        .expect(400);
    });
  });

  describe('login', () => {
    it('accepts correct credentials with 200', async () => {
      const response = await request(server)
        .post('/api/auth/login')
        .send({ email: alice.email, password: alice.password })
        .expect(200);

      expect(response.body.data.accessToken).toEqual(expect.any(String));
      aliceToken = response.body.data.accessToken;
    });

    it('accepts a differently cased email', async () => {
      await request(server)
        .post('/api/auth/login')
        .send({ email: 'ALICE@EXAMPLE.COM', password: alice.password })
        .expect(200);
    });

    it('rejects a wrong password with 401', async () => {
      await request(server)
        .post('/api/auth/login')
        .send({ email: alice.email, password: 'WrongPassword1' })
        .expect(401);
    });

    it('rejects an unknown account with 401', async () => {
      await request(server)
        .post('/api/auth/login')
        .send({ email: 'ghost@example.com', password: 'Password123' })
        .expect(401);
    });
  });

  describe('GET /auth/me', () => {
    it('returns the profile for a valid token', async () => {
      const response = await request(server)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${aliceToken}`)
        .expect(200);

      expect(response.body.data).toMatchObject({ email: alice.email, name: alice.name });
    });

    it('rejects a missing token with 401', async () => {
      await request(server).get('/api/auth/me').expect(401);
    });

    it('rejects a garbage token with 401', async () => {
      await request(server)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer not.a.real.token')
        .expect(401);
    });
  });

  describe('task CRUD', () => {
    let taskId: string;

    it('requires authentication on every task route', async () => {
      await request(server).get('/api/tasks').expect(401);
      await request(server).post('/api/tasks').send({ title: 'x' }).expect(401);
      await request(server).get('/api/tasks/507f1f77bcf86cd799439011').expect(401);
      await request(server).patch('/api/tasks/507f1f77bcf86cd799439011').send({}).expect(401);
      await request(server).delete('/api/tasks/507f1f77bcf86cd799439011').expect(401);
    });

    it('creates a task with every supported field (201)', async () => {
      const response = await request(server)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({
          title: 'Prepare sprint review',
          description: 'Collect metrics and demo the new flow',
          scheduledAt: '2026-09-10T09:00:00.000Z',
          deadline: '2026-09-11T17:00:00.000Z',
          priority: 'urgent',
          category: 'Work',
          tags: ['#meeting', 'Meeting', 'review'],
        })
        .expect(201);

      const task = response.body.data;
      taskId = task.id;

      expect(task).toMatchObject({
        title: 'Prepare sprint review',
        priority: 'urgent',
        status: 'pending',
        category: 'Work',
      });
      // Tags are de-duplicated case-insensitively and the # is stripped.
      expect(task.tags).toEqual(['meeting', 'review']);
      expect(task.userId).toBeDefined();
      expect(response.body.message).toBe('Task created successfully');
    });

    it('rejects a task with no title', async () => {
      await request(server)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ description: 'orphan' })
        .expect(400);
    });

    it('rejects a deadline earlier than the scheduled time', async () => {
      const response = await request(server)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({
          title: 'Impossible',
          scheduledAt: '2026-09-11T09:00:00.000Z',
          deadline: '2026-09-10T09:00:00.000Z',
        })
        .expect(400);

      expect(response.body.message).toMatch(/Deadline cannot be earlier/);
    });

    it('rejects an unknown priority', async () => {
      await request(server)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ title: 'Bad priority', priority: 'catastrophic' })
        .expect(400);
    });

    it('ignores a client-supplied userId by rejecting the field outright', async () => {
      await request(server)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ title: 'Sneaky', userId: '507f1f77bcf86cd799439011' })
        .expect(400);
    });

    it('reads a single task back', async () => {
      const response = await request(server)
        .get(`/api/tasks/${taskId}`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .expect(200);

      expect(response.body.data.id).toBe(taskId);
    });

    it('updates a task', async () => {
      const response = await request(server)
        .patch(`/api/tasks/${taskId}`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ title: 'Prepare sprint review (updated)', priority: 'high' })
        .expect(200);

      expect(response.body.data).toMatchObject({
        title: 'Prepare sprint review (updated)',
        priority: 'high',
      });
    });

    it('toggles completion and records completedAt', async () => {
      const completed = await request(server)
        .patch(`/api/tasks/${taskId}/toggle-complete`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .expect(200);

      expect(completed.body.data.status).toBe('completed');
      expect(completed.body.data.completedAt).toEqual(expect.any(String));

      const reopened = await request(server)
        .patch(`/api/tasks/${taskId}/toggle-complete`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .expect(200);

      expect(reopened.body.data.status).toBe('pending');
      expect(reopened.body.data.completedAt).toBeUndefined();
    });

    it('returns 404 for a task id that does not exist', async () => {
      await request(server)
        .get('/api/tasks/507f1f77bcf86cd799439011')
        .set('Authorization', `Bearer ${aliceToken}`)
        .expect(404);
    });

    it('returns 404 for a malformed task id', async () => {
      await request(server)
        .get('/api/tasks/not-an-id')
        .set('Authorization', `Bearer ${aliceToken}`)
        .expect(404);
    });
  });

  describe('user isolation', () => {
    let aliceTaskId: string;

    beforeAll(async () => {
      const response = await request(server)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ title: 'Alice private task', category: 'Personal' })
        .expect(201);
      aliceTaskId = response.body.data.id;

      await request(server)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${bobToken}`)
        .send({ title: 'Bob private task' })
        .expect(201);
    });

    it('only lists the caller’s own tasks', async () => {
      const bobList = await request(server)
        .get('/api/tasks')
        .set('Authorization', `Bearer ${bobToken}`)
        .expect(200);

      const titles = bobList.body.data.map((task: { title: string }) => task.title);
      expect(titles).toContain('Bob private task');
      expect(titles).not.toContain('Alice private task');
    });

    it('hides another user’s task behind a 404 on read', async () => {
      await request(server)
        .get(`/api/tasks/${aliceTaskId}`)
        .set('Authorization', `Bearer ${bobToken}`)
        .expect(404);
    });

    it('refuses to update another user’s task', async () => {
      await request(server)
        .patch(`/api/tasks/${aliceTaskId}`)
        .set('Authorization', `Bearer ${bobToken}`)
        .send({ title: 'Hijacked' })
        .expect(404);

      // And the original is untouched.
      const original = await request(server)
        .get(`/api/tasks/${aliceTaskId}`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .expect(200);
      expect(original.body.data.title).toBe('Alice private task');
    });

    it('refuses to complete another user’s task', async () => {
      await request(server)
        .patch(`/api/tasks/${aliceTaskId}/toggle-complete`)
        .set('Authorization', `Bearer ${bobToken}`)
        .expect(404);
    });

    it('refuses to delete another user’s task', async () => {
      await request(server)
        .delete(`/api/tasks/${aliceTaskId}`)
        .set('Authorization', `Bearer ${bobToken}`)
        .expect(404);
    });
  });

  describe('filtering, search and sorting', () => {
    beforeAll(async () => {
      const past = new Date(Date.now() - 48 * 3600_000).toISOString();
      const soon = new Date(Date.now() + 3 * 3600_000).toISOString();
      const later = new Date(Date.now() + 20 * 24 * 3600_000).toISOString();

      const seed = [
        { title: 'Overdue budget report', deadline: past, priority: 'low', category: 'Work' },
        {
          title: 'Team meeting prep',
          deadline: soon,
          priority: 'high',
          category: 'Work',
          tags: ['meeting'],
        },
        { title: 'Buy groceries', deadline: later, priority: 'low', category: 'Shopping' },
        {
          title: 'Read a book',
          description: 'about meeting people',
          priority: 'medium',
          category: 'Personal',
        },
      ];

      for (const task of seed) {
        await request(server)
          .post('/api/tasks')
          .set('Authorization', `Bearer ${bobToken}`)
          .send(task)
          .expect(201);
      }
    });

    const listBob = (query = '') =>
      request(server)
        .get(`/api/tasks${query}`)
        .set('Authorization', `Bearer ${bobToken}`)
        .expect(200);

    it('filters by priority', async () => {
      const response = await listBob('?priority=low');
      const priorities = response.body.data.map((task: { priority: string }) => task.priority);
      expect(priorities.length).toBeGreaterThan(0);
      expect(new Set(priorities)).toEqual(new Set(['low']));
    });

    it('filters by category case-insensitively', async () => {
      const response = await listBob('?category=work');
      const categories = response.body.data.map((task: { category: string }) => task.category);
      expect(categories.length).toBe(2);
      expect(new Set(categories)).toEqual(new Set(['Work']));
    });

    it('filters by tag', async () => {
      const response = await listBob('?tags=meeting');
      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].title).toBe('Team meeting prep');
    });

    it('searches title and description', async () => {
      const response = await listBob('?search=meeting');
      const titles = response.body.data.map((task: { title: string }) => task.title);
      expect(titles).toEqual(expect.arrayContaining(['Team meeting prep', 'Read a book']));
    });

    it('returns only overdue pending tasks when overdue=true', async () => {
      const response = await listBob('?overdue=true');
      const titles = response.body.data.map((task: { title: string }) => task.title);
      expect(titles).toEqual(['Overdue budget report']);
    });

    it('puts the overdue task first under smart sorting despite its low priority', async () => {
      const response = await listBob('?sort=smart');
      expect(response.body.data[0].title).toBe('Overdue budget report');
    });

    it('orders by deadline when asked', async () => {
      const response = await listBob('?sort=deadline&status=pending');
      const withDeadlines = response.body.data.filter(
        (task: { deadline?: string }) => task.deadline,
      );
      const times = withDeadlines.map((task: { deadline: string }) =>
        new Date(task.deadline).getTime(),
      );
      expect(times).toEqual([...times].sort((a: number, b: number) => a - b));
    });

    it('rejects an unsupported sort value with 400', async () => {
      await request(server)
        .get('/api/tasks?sort=random')
        .set('Authorization', `Bearer ${bobToken}`)
        .expect(400);
    });
  });

  describe('persistence and deletion', () => {
    it('keeps tasks in MongoDB across a fresh login', async () => {
      const before = await request(server)
        .get('/api/tasks')
        .set('Authorization', `Bearer ${bobToken}`)
        .expect(200);

      const relogin = await request(server)
        .post('/api/auth/login')
        .send({ email: bob.email, password: bob.password })
        .expect(200);

      const after = await request(server)
        .get('/api/tasks')
        .set('Authorization', `Bearer ${relogin.body.data.accessToken}`)
        .expect(200);

      expect(after.body.data).toHaveLength(before.body.data.length);
    });

    it('deletes a task and then reports it as missing', async () => {
      const created = await request(server)
        .post('/api/tasks')
        .set('Authorization', `Bearer ${bobToken}`)
        .send({ title: 'Temporary task' })
        .expect(201);

      await request(server)
        .delete(`/api/tasks/${created.body.data.id}`)
        .set('Authorization', `Bearer ${bobToken}`)
        .expect(200);

      await request(server)
        .get(`/api/tasks/${created.body.data.id}`)
        .set('Authorization', `Bearer ${bobToken}`)
        .expect(404);
    });
  });

  describe('health', () => {
    it('is reachable without a token', async () => {
      const response = await request(server).get('/api/health').expect(200);
      expect(response.body.data.status).toBe('ok');
    });
  });
});

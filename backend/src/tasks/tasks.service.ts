import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';

import { CreateTaskDto, normaliseTags } from './dto/create-task.dto';
import { QueryTasksDto, TaskSort } from './dto/query-tasks.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { Task, TaskDocument } from './schemas/task.schema';
import { calculateTaskUrgency } from './task-urgency';

/** Escapes a user-supplied string so it can be used literally inside a RegExp. */
const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

@Injectable()
export class TasksService {
  constructor(@InjectModel(Task.name) private readonly taskModel: Model<TaskDocument>) {}

  async create(userId: string, dto: CreateTaskDto): Promise<TaskDocument> {
    this.assertDatesAreCoherent(dto.scheduledAt, dto.deadline);

    return this.taskModel.create({
      // Ownership comes from the JWT, never from the request body.
      userId: new Types.ObjectId(userId),
      title: dto.title,
      description: dto.description,
      scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : undefined,
      deadline: dto.deadline ? new Date(dto.deadline) : undefined,
      priority: dto.priority ?? 'medium',
      status: 'pending',
      category: dto.category,
      tags: normaliseTags(dto.tags ?? []),
    });
  }

  /**
   * Lists the caller's tasks.
   *
   * Filtering happens in MongoDB (indexed); ordering happens here because the
   * `smart` ranking is a computed score that no single index can express. A
   * personal task list is small enough that sorting in memory is cheaper than
   * maintaining a denormalised score column that would go stale every minute.
   */
  async findAll(userId: string, query: QueryTasksDto): Promise<TaskDocument[]> {
    const now = new Date();
    const filter: FilterQuery<TaskDocument> = { userId: new Types.ObjectId(userId) };

    if (query.status) {
      filter.status = query.status;
    }
    if (query.priority) {
      filter.priority = query.priority;
    }
    if (query.category) {
      filter.category = new RegExp(`^${escapeRegExp(query.category)}$`, 'i');
    }
    if (query.tags?.length) {
      // Match any of the requested tags, case-insensitively.
      filter.tags = { $in: query.tags.map((tag) => new RegExp(`^${escapeRegExp(tag)}$`, 'i')) };
    }
    if (query.search) {
      const pattern = new RegExp(escapeRegExp(query.search), 'i');
      filter.$or = [{ title: pattern }, { description: pattern }];
    }
    if (query.overdue) {
      // Overdue means: still pending and the deadline is in the past.
      filter.status = 'pending';
      filter.deadline = { $lt: now };
    }

    const tasks = await this.taskModel.find(filter).exec();
    return this.sortTasks(tasks, query.sort ?? 'smart', now);
  }

  async findOne(userId: string, taskId: string): Promise<TaskDocument> {
    return this.findOwnedTask(userId, taskId);
  }

  async update(userId: string, taskId: string, dto: UpdateTaskDto): Promise<TaskDocument> {
    const task = await this.findOwnedTask(userId, taskId);

    // Validate against the merged result so that changing only one of the two
    // dates is still checked against the value already stored.
    this.assertDatesAreCoherent(
      dto.scheduledAt !== undefined ? dto.scheduledAt : task.scheduledAt,
      dto.deadline !== undefined ? dto.deadline : task.deadline,
    );

    if (dto.title !== undefined) task.title = dto.title;
    if (dto.description !== undefined) task.description = dto.description;
    if (dto.scheduledAt !== undefined) {
      task.scheduledAt = dto.scheduledAt ? new Date(dto.scheduledAt) : undefined;
    }
    if (dto.deadline !== undefined) {
      task.deadline = dto.deadline ? new Date(dto.deadline) : undefined;
    }
    if (dto.priority !== undefined) task.priority = dto.priority;
    if (dto.category !== undefined) task.category = dto.category;
    if (dto.tags !== undefined) task.tags = normaliseTags(dto.tags);

    // Keep `completedAt` consistent whenever status changes through PATCH.
    if (dto.status !== undefined && dto.status !== task.status) {
      task.status = dto.status;
      task.completedAt = dto.status === 'completed' ? new Date() : undefined;
    }

    return task.save();
  }

  async remove(userId: string, taskId: string): Promise<void> {
    const task = await this.findOwnedTask(userId, taskId);
    await task.deleteOne();
  }

  /** Flips pending ⇄ completed and maintains the completion timestamp. */
  async toggleComplete(userId: string, taskId: string): Promise<TaskDocument> {
    const task = await this.findOwnedTask(userId, taskId);
    const nowCompleted = task.status !== 'completed';

    task.status = nowCompleted ? 'completed' : 'pending';
    task.completedAt = nowCompleted ? new Date() : undefined;

    return task.save();
  }

  /**
   * Single point of ownership enforcement.
   *
   * The `userId` is part of the query rather than checked after loading, so a
   * task belonging to somebody else is indistinguishable from one that does not
   * exist — the response is 404 either way, leaking nothing about other users.
   */
  private async findOwnedTask(userId: string, taskId: string): Promise<TaskDocument> {
    if (!Types.ObjectId.isValid(taskId)) {
      throw new NotFoundException('Task not found');
    }

    const task = await this.taskModel
      .findOne({ _id: new Types.ObjectId(taskId), userId: new Types.ObjectId(userId) })
      .exec();

    if (!task) {
      throw new NotFoundException('Task not found');
    }
    return task;
  }

  /** Rejects a deadline that falls before the scheduled start — almost always a typo. */
  private assertDatesAreCoherent(
    scheduledAt?: Date | string | null,
    deadline?: Date | string | null,
  ): void {
    if (!scheduledAt || !deadline) return;

    const scheduledMs = new Date(scheduledAt).getTime();
    const deadlineMs = new Date(deadline).getTime();
    if (Number.isNaN(scheduledMs) || Number.isNaN(deadlineMs)) return;

    if (deadlineMs < scheduledMs) {
      throw new BadRequestException('Deadline cannot be earlier than the scheduled time');
    }
  }

  /**
   * Applies the requested ordering. Every branch falls back to a stable
   * tie-breaker (newest first, then id) so the same data always yields the same
   * order — important for a list the user scrolls repeatedly.
   */
  private sortTasks(tasks: TaskDocument[], sort: TaskSort, now: Date): TaskDocument[] {
    const byNewest = (a: TaskDocument, b: TaskDocument) =>
      b.createdAt.getTime() - a.createdAt.getTime() || String(a._id).localeCompare(String(b._id));

    /** Missing dates sort last regardless of direction. */
    const byDate = (
      a?: Date | null,
      b?: Date | null,
      direction: 'asc' | 'desc' = 'asc',
    ): number => {
      const aMs = a ? a.getTime() : null;
      const bMs = b ? b.getTime() : null;
      if (aMs === null && bMs === null) return 0;
      if (aMs === null) return 1;
      if (bMs === null) return -1;
      return direction === 'asc' ? aMs - bMs : bMs - aMs;
    };

    const priorityRank: Record<string, number> = { urgent: 0, high: 1, medium: 2, low: 3 };
    const sorted = [...tasks];

    switch (sort) {
      case 'deadline':
        return sorted.sort((a, b) => byDate(a.deadline, b.deadline) || byNewest(a, b));
      case 'scheduled':
        return sorted.sort((a, b) => byDate(a.scheduledAt, b.scheduledAt) || byNewest(a, b));
      case 'priority':
        return sorted.sort(
          (a, b) =>
            priorityRank[a.priority] - priorityRank[b.priority] ||
            byDate(a.deadline, b.deadline) ||
            byNewest(a, b),
        );
      case 'oldest':
        return sorted.sort(
          (a, b) =>
            a.createdAt.getTime() - b.createdAt.getTime() ||
            String(a._id).localeCompare(String(b._id)),
        );
      case 'newest':
        return sorted.sort(byNewest);
      case 'smart':
      default: {
        // Score once per task rather than on every comparison.
        const scored = sorted.map((task) => ({ task, score: calculateTaskUrgency(task, now) }));
        scored.sort(
          (a, b) =>
            b.score - a.score ||
            byDate(a.task.deadline, b.task.deadline) ||
            byNewest(a.task, b.task),
        );
        return scored.map((entry) => entry.task);
      }
    }
  }
}

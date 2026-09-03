import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, HydratedDocument, Types } from 'mongoose';

export const TASK_PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const TASK_STATUSES = ['pending', 'completed'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export type TaskDocument = HydratedDocument<Task>;

@Schema({
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform: (_doc: Document, ret: Record<string, unknown>) => {
      ret.id = String(ret._id);
      delete ret._id;
      delete ret.__v;
      return ret;
    },
  },
})
export class Task {
  /** Owner. Every query in TasksService is scoped by this field. */
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ required: true, trim: true, maxlength: 120 })
  title!: string;

  @Prop({ trim: true, maxlength: 2000 })
  description?: string;

  /** When the user intends to start working on this. */
  @Prop({ type: Date })
  scheduledAt?: Date;

  /** Hard due date. Drives overdue detection and most of the urgency score. */
  @Prop({ type: Date })
  deadline?: Date;

  @Prop({ type: String, enum: TASK_PRIORITIES, default: 'medium', index: true })
  priority!: TaskPriority;

  @Prop({ type: String, enum: TASK_STATUSES, default: 'pending', index: true })
  status!: TaskStatus;

  @Prop({ trim: true, maxlength: 40 })
  category?: string;

  @Prop({ type: [String], default: [] })
  tags!: string[];

  /** Set when status flips to `completed`, cleared when reopened. */
  @Prop({ type: Date })
  completedAt?: Date;

  createdAt!: Date;
  updatedAt!: Date;
}

export const TaskSchema = SchemaFactory.createForClass(Task);

/*
 * Compound indexes chosen from the actual read patterns:
 *  - the task list is always "this user's tasks, newest or most urgent first"
 *  - the dashboard counts pending/completed and overdue per user
 * Leading with userId keeps every one of them usable for the scoped queries.
 */
TaskSchema.index({ userId: 1, createdAt: -1 });
TaskSchema.index({ userId: 1, status: 1, deadline: 1 });
TaskSchema.index({ userId: 1, priority: 1 });
TaskSchema.index({ userId: 1, category: 1 });
TaskSchema.index({ userId: 1, tags: 1 });
// Supports the `search` query parameter across title and description.
TaskSchema.index({ title: 'text', description: 'text' });

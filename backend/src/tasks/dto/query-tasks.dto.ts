import { Transform } from 'class-transformer';
import { IsArray, IsBoolean, IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

import { TASK_PRIORITIES, TASK_STATUSES, TaskPriority, TaskStatus } from '../schemas/task.schema';

export const TASK_SORTS = [
  'smart',
  'deadline',
  'scheduled',
  'priority',
  'newest',
  'oldest',
] as const;
export type TaskSort = (typeof TASK_SORTS)[number];

/** Accepts `?tags=a&tags=b` as well as `?tags=a,b`. */
const toStringArray = ({ value }: { value: unknown }): string[] | undefined => {
  if (value === undefined || value === null || value === '') return undefined;
  const raw = Array.isArray(value) ? value : String(value).split(',');
  const cleaned = raw
    .map((item) => String(item).trim().replace(/^#+/, ''))
    .filter((item) => item.length > 0);
  return cleaned.length ? cleaned : undefined;
};

/** Query strings are always text, so `true`/`1` both mean boolean true. */
const toBoolean = ({ value }: { value: unknown }): boolean | undefined => {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value === 'boolean') return value;
  const text = String(value).toLowerCase();
  if (text === 'true' || text === '1') return true;
  if (text === 'false' || text === '0') return false;
  return undefined;
};

export class QueryTasksDto {
  @IsOptional()
  @IsEnum(TASK_STATUSES, { message: 'status must be pending or completed' })
  status?: TaskStatus;

  @IsOptional()
  @IsEnum(TASK_PRIORITIES, { message: 'priority must be low, medium, high or urgent' })
  priority?: TaskPriority;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  category?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @Transform(toStringArray)
  tags?: string[];

  /** Case-insensitive substring match across title and description. */
  @IsOptional()
  @IsString()
  @MaxLength(120)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  search?: string;

  /** When true, restricts the result to pending tasks whose deadline has passed. */
  @IsOptional()
  @IsBoolean()
  @Transform(toBoolean)
  overdue?: boolean;

  @IsOptional()
  @IsEnum(TASK_SORTS, { message: `sort must be one of: ${TASK_SORTS.join(', ')}` })
  sort?: TaskSort;
}

import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

import { TASK_PRIORITIES, TaskPriority } from '../schemas/task.schema';

/** Trims a string field, turning a whitespace-only value into `undefined`. */
const trimToUndefined = ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed.length ? trimmed : undefined;
};

/**
 * Normalises the tag list: trims, drops the leading `#` the UI displays,
 * removes empties, and de-duplicates case-insensitively while preserving the
 * casing the user typed first.
 */
export const normaliseTags = (value: unknown): string[] => {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of value) {
    if (typeof raw !== 'string') continue;
    const tag = raw.trim().replace(/^#+/, '').trim();
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(tag);
  }
  return result;
};

export class CreateTaskDto {
  @IsString()
  @MinLength(1, { message: 'Title is required' })
  @MaxLength(120, { message: 'Title must be at most 120 characters' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000, { message: 'Description must be at most 2000 characters' })
  @Transform(trimToUndefined)
  description?: string;

  @IsOptional()
  @IsDateString({}, { message: 'Scheduled date must be a valid ISO date' })
  scheduledAt?: string;

  @IsOptional()
  @IsDateString({}, { message: 'Deadline must be a valid ISO date' })
  deadline?: string;

  @IsOptional()
  @IsEnum(TASK_PRIORITIES, { message: 'Priority must be low, medium, high or urgent' })
  priority?: TaskPriority;

  @IsOptional()
  @IsString()
  @MaxLength(40, { message: 'Category must be at most 40 characters' })
  @Transform(trimToUndefined)
  category?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10, { message: 'A task can have at most 10 tags' })
  @IsString({ each: true })
  @MaxLength(24, { each: true, message: 'Each tag must be at most 24 characters' })
  @Type(() => String)
  @Transform(({ value }) => normaliseTags(value))
  tags?: string[];
}

import { PartialType } from '@nestjs/mapped-types';
import { IsEnum, IsOptional } from 'class-validator';

import { TASK_STATUSES, TaskStatus } from '../schemas/task.schema';
import { CreateTaskDto } from './create-task.dto';

/**
 * Every create field becomes optional, plus `status` so a task can be completed
 * or reopened through the normal PATCH as well as the dedicated toggle route.
 * `userId` is intentionally absent — ownership is never client-supplied.
 */
export class UpdateTaskDto extends PartialType(CreateTaskDto) {
  @IsOptional()
  @IsEnum(TASK_STATUSES, { message: 'Status must be pending or completed' })
  status?: TaskStatus;
}

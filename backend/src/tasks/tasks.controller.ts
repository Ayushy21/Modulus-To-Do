import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';

import { CurrentUser } from '../common/decorators/current-user.decorator';
import { CreateTaskDto } from './dto/create-task.dto';
import { QueryTasksDto } from './dto/query-tasks.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TasksService } from './tasks.service';

/**
 * All routes here are protected: `JwtAuthGuard` is registered globally and this
 * controller carries no `@Public()` decorator. The user id always comes from
 * `@CurrentUser('id')`, i.e. from the verified token.
 */
@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get()
  async findAll(@CurrentUser('id') userId: string, @Query() query: QueryTasksDto) {
    const tasks = await this.tasksService.findAll(userId, query);
    return { data: tasks, message: 'Tasks loaded' };
  }

  @Get(':id')
  async findOne(@CurrentUser('id') userId: string, @Param('id') id: string) {
    const task = await this.tasksService.findOne(userId, id);
    return { data: task, message: 'Task loaded' };
  }

  @Post()
  async create(@CurrentUser('id') userId: string, @Body() dto: CreateTaskDto) {
    const task = await this.tasksService.create(userId, dto);
    return { data: task, message: 'Task created successfully' };
  }

  @Patch(':id')
  async update(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateTaskDto,
  ) {
    const task = await this.tasksService.update(userId, id, dto);
    return { data: task, message: 'Task updated successfully' };
  }

  @Patch(':id/toggle-complete')
  async toggleComplete(@CurrentUser('id') userId: string, @Param('id') id: string) {
    const task = await this.tasksService.toggleComplete(userId, id);
    return {
      data: task,
      message: task.status === 'completed' ? 'Task completed' : 'Task reopened',
    };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async remove(@CurrentUser('id') userId: string, @Param('id') id: string) {
    await this.tasksService.remove(userId, id);
    return { data: { id }, message: 'Task deleted successfully' };
  }
}

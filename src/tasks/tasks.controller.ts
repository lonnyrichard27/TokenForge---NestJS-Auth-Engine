import { Controller, Get, Post, Patch, Delete, Body, Param, HttpStatus  } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TasksService } from './tasks.service';
import { CreateTaskDto } from './dto/create-tassk.dto';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import type { User } from 'src/db/schema';

@ApiTags('tasks')
@ApiBearerAuth()
@Controller('tasks')
export class TasksController {
    constructor(private tasksService: TasksService) {}

    @Get()
    @ApiOperation({ summary: 'Get all tasks for the current user' })
    findAll(@CurrentUser() user: User) {
        return this.tasksService.findAll(user.id);
    }

    @Post()
    @ApiOperation({ summary: 'Create a new task'})
    create(@CurrentUser() user: User, @Body() dto: CreateTaskDto){
        return this.tasksService.create(user.id, dto);
    }

    @Patch(':id')
    @ApiOperation({ summary: 'Update a task'})
    update(@CurrentUser() user: User, @Param('id') id: string, @Body() dto: Partial<CreateTaskDto>){
        return this.tasksService.update(id, user.id, dto);
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Delete a task'})
    delete(@CurrentUser() user: User, @Param('id') id: string){
        return this.tasksService.delete(id, user.id);
    }

    // @Get(':id')
    // @ApiOperation({ summary: 'Get a task by id'})
    // findById(@CurrentUser() user: User, @Param('id') id: string){
    //     return this.tasksService.findById(id, user.id);
    // }
}

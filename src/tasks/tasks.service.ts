import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { db } from 'src/db';
import { tasks } from 'src/db/schema';
import { eq, and } from 'drizzle-orm';
import { CreateTaskDto } from './dto/create-tassk.dto';

@Injectable()
export class TasksService {
    async findAll(userId: string) {
        return db.query.tasks.findMany({
            where: eq(tasks.userId, userId),
        });
    }
    async create(userId: string, createTaskDto: CreateTaskDto) {
        const [ newTask ] = await db.insert(tasks).values({
            ...createTaskDto,
            userId,
        }).returning();
        return newTask;
    }

    async update(id: string, userId: string, data: Partial<CreateTaskDto>) {
        const task = await db.query.tasks.findFirst({
            where: eq(tasks.id, id),
        });
        if (!task) {
            throw new NotFoundException('Task not found');
        }
        if (task.userId !== userId) {
            throw new ForbiddenException('You are not allowed to update this task');
        }

        const [ updatedTask ] = await db
        .update(tasks)
        .set(({ ...data, updatedAt: new Date() }))
        .where(and(eq(tasks.id, id), eq(tasks.userId, userId)))
        .returning();

        return updatedTask;
    }

    async delete(id: string, userId: string) {
        const task = await db.query.tasks.findFirst({
            where: eq(tasks.id, id),
        });
        if (!task) {
            throw new NotFoundException('Task not found');
        }
        if (task.userId !== userId) {
            throw new ForbiddenException('You are not allowed to delete this task');
        }
        await db.delete(tasks).where(and(eq(tasks.id, id), eq(tasks.userId, userId)));
        return {
            message: 'Task deleted successfully',
        };
    }
}

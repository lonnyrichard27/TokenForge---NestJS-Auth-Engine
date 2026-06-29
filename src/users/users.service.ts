import { Injectable } from "@nestjs/common";
import { db } from "src/db";
import { users } from "src/db/schema";
import { eq } from "drizzle-orm";
import type{ NewUser } from "src/db/schema";

@Injectable()
export class UsersService {
    async findByEmail(email: string) {
        return db.query.users.findFirst({
            where: eq(users.email, email),
        })
    }

    async findById(id: string) {
        return db.query.users.findFirst({
            where: eq(users.id, id),
        })
    }

    async createUser(user: NewUser) {
        const [ newUser ] = await db.insert(users).values(user).returning();
        return newUser;
    }

    async updateUser(id: string, user: Partial<NewUser>) {
        const [ updatedUser ] = await db.update(users).set(user).where(eq(users.id, id)).returning();
        return updatedUser;
    }

    async findAll() {
        return db.query.users.findMany();
    }

    async deleteUser(id: string) {
        await db.delete(users).where(eq(users.id, id));
    }
}
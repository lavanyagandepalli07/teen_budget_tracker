import { drizzle } from "drizzle-orm/neon-http";
import { Pool } from "@neondatabase/serverless";
import * as schema from "@shared/schema";
import { eq } from "drizzle-orm";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not set");
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema });

// modify the interface with any CRUD methods
// you might need

export class DbStorage {
  async getUser(id: string) {
    const user = await db.query.users.findFirst({
      where: eq(schema.users.id, id),
    });
    return user;
  }

  async getUserByUsername(username: string) {
    const user = await db.query.users.findFirst({
      where: eq(schema.users.username, username),
    });
    return user;
  }

  async createUser(user: schema.InsertUser) {
    const newUser = await db
      .insert(schema.users)
      .values(user)
      .returning();
    return newUser[0];
  }

  async getGoals(userId: string) {
    const goals = await db.query.goals.findMany({
      where: eq(schema.goals.userId, userId),
    });
    return goals;
  }

  async createGoal(goal: typeof schema.goals.$inferInsert) {
    const newGoal = await db.insert(schema.goals).values(goal).returning();
    return newGoal[0];
  }

  async updateGoal(goal: typeof schema.goals.$inferSelect) {
    const updatedGoal = await db
      .update(schema.goals)
      .set(goal)
      .where(eq(schema.goals.id, goal.id))
      .returning();
    return updatedGoal[0];
  }

  async deleteGoal(id: string) {
    await db.delete(schema.goals).where(eq(schema.goals.id, id));
  }

  async getExpenses(userId: string) {
    const expenses = await db.query.expenses.findMany({
      where: eq(schema.expenses.userId, userId),
    });
    return expenses;
  }

  async createExpense(expense: typeof schema.expenses.$inferInsert) {
    const newExpense = await db
      .insert(schema.expenses)
      .values(expense)
      .returning();
    return newExpense[0];
  }

  async deleteExpense(id: string) {
    await db.delete(schema.expenses).where(eq(schema.expenses.id, id));
  }

  async getSavingsHistory(userId: string) {
    const savingsHistory = await db.query.savingsHistory.findMany({
      where: eq(schema.savingsHistory.userId, userId),
    });
    return savingsHistory;
  }

  async createSavingsHistory(
    history: typeof schema.savingsHistory.$inferInsert,
  ) {
    const newHistory = await db
      .insert(schema.savingsHistory)
      .values(history)
      .returning();
    return newHistory[0];
  }
}

export const storage = new DbStorage();

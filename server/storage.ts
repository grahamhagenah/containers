import { db } from "./db";
import {
  designs,
  type InsertDesign,
  type Design,
  type UpdateDesignRequest
} from "@shared/schema";
import { eq } from "drizzle-orm";

export interface IStorage {
  getDesigns(): Promise<Design[]>;
  getDesign(id: number): Promise<Design | undefined>;
  createDesign(design: InsertDesign): Promise<Design>;
  updateDesign(id: number, updates: UpdateDesignRequest): Promise<Design>;
  deleteDesign(id: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getDesigns(): Promise<Design[]> {
    return await db.select().from(designs).orderBy(designs.createdAt);
  }

  async getDesign(id: number): Promise<Design | undefined> {
    const [design] = await db.select().from(designs).where(eq(designs.id, id));
    return design;
  }

  async createDesign(insertDesign: InsertDesign): Promise<Design> {
    const [design] = await db.insert(designs).values(insertDesign).returning();
    return design;
  }

  async updateDesign(id: number, updates: UpdateDesignRequest): Promise<Design> {
    const [updated] = await db
      .update(designs)
      .set(updates)
      .where(eq(designs.id, id))
      .returning();
    return updated;
  }

  async deleteDesign(id: number): Promise<void> {
    await db.delete(designs).where(eq(designs.id, id));
  }
}

export const storage = new DatabaseStorage();

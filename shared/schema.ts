import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// === TABLE DEFINITIONS ===
export const designs = pgTable("designs", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().default("My Container"),
  width: integer("width").notNull().default(100), // mm
  length: integer("length").notNull().default(100), // mm
  depth: integer("depth").notNull().default(50), // mm
  radius: integer("radius").notNull().default(5), // mm
  wallThickness: integer("wall_thickness").notNull().default(2), // mm
  color: text("color").notNull().default("#ffffff"),
  createdAt: timestamp("created_at").defaultNow(),
});

// === BASE SCHEMAS ===
export const insertDesignSchema = createInsertSchema(designs).omit({ id: true, createdAt: true });

// === EXPLICIT API CONTRACT TYPES ===
export type Design = typeof designs.$inferSelect;
export type InsertDesign = z.infer<typeof insertDesignSchema>;

export type CreateDesignRequest = InsertDesign;
export type UpdateDesignRequest = Partial<InsertDesign>;

export type DesignResponse = Design;
export type DesignsListResponse = Design[];

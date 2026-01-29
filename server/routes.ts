import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // GET all designs
  app.get(api.designs.list.path, async (req, res) => {
    const designs = await storage.getDesigns();
    res.json(designs);
  });

  // GET single design
  app.get(api.designs.get.path, async (req, res) => {
    const design = await storage.getDesign(Number(req.params.id));
    if (!design) {
      return res.status(404).json({ message: 'Design not found' });
    }
    res.json(design);
  });

  // POST create design
  app.post(api.designs.create.path, async (req, res) => {
    try {
      const input = api.designs.create.input.parse(req.body);
      const design = await storage.createDesign(input);
      res.status(201).json(design);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  // PUT update design
  app.put(api.designs.update.path, async (req, res) => {
    try {
      const input = api.designs.update.input.parse(req.body);
      const updated = await storage.updateDesign(Number(req.params.id), input);
      if (!updated) {
        return res.status(404).json({ message: 'Design not found' });
      }
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  // DELETE design
  app.delete(api.designs.delete.path, async (req, res) => {
    await storage.deleteDesign(Number(req.params.id));
    res.status(204).send();
  });

  // Seed database if empty
  const existingDesigns = await storage.getDesigns();
  if (existingDesigns.length === 0) {
    await storage.createDesign({
      name: "Standard Tray",
      width: 150,
      length: 100,
      depth: 40,
      radius: 10,
      wallThickness: 3,
      color: "#3b82f6"
    });
    console.log("Seeded database with initial design");
  }

  return httpServer;
}

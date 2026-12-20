import type { Request, Response } from 'express';
import { db } from '../../db/client.js';
import { dishes } from '../../db/schema.js';
import { desc } from 'drizzle-orm';

export default async function handler(_req: Request, res: Response) {
  try {
    const rows = await db.select().from(dishes).orderBy(desc(dishes.createdAt));
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch dishes', message: String(error) });
  }
}

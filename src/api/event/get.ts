import type { Request, Response } from 'express';
import { db } from '../../db/client.js';
import { event } from '../../db/schema.js';
import { eq } from 'drizzle-orm';

/** GET /api/event — event details (read-only for everyone). */
export default async function handler(_req: Request, res: Response) {
  try {
    const row = await db.select().from(event).where(eq(event.id, 1)).limit(1);
    res.json({ details: row[0]?.details ?? '' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch details', message: String(error) });
  }
}

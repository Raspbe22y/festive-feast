import type { Request, Response } from 'express';
import { db } from '../../db/client.js';
import { wishlist } from '../../db/schema.js';
import { asc } from 'drizzle-orm';

/** GET /api/wishlist */
export default async function handler(_req: Request, res: Response) {
  try {
    res.json(await db.select().from(wishlist).orderBy(asc(wishlist.createdAt)));
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch wish list', message: String(error) });
  }
}

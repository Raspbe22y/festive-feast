import type { Request, Response } from 'express';
import { db } from '../../db/client.js';
import { wishlist } from '../../db/schema.js';
import { eq } from 'drizzle-orm';
import { str, isCategory, cleanDiet } from '../../lib/menu.js';

/** POST /api/wishlist — wish for a dish someone else could make. */
export default async function handler(req: Request, res: Response) {
  try {
    const name = str(req.body?.name);
    const requestedBy = str(req.body?.requestedBy);
    const category = req.body?.category;

    if (!name) return res.status(400).json({ error: 'Dish name is required' });
    if (!requestedBy) return res.status(400).json({ error: 'Your name is required' });
    if (!isCategory(category)) return res.status(400).json({ error: 'Invalid category' });

    const result = await db.insert(wishlist).values({
      name,
      description: str(req.body?.description, 500),
      category,
      requestedBy,
      diet: cleanDiet(req.body?.diet),
    });

    const row = await db.select().from(wishlist).where(eq(wishlist.id, Number(result[0].insertId))).limit(1);
    res.status(201).json(row[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to add wish', message: String(error) });
  }
}

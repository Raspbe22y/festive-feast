import type { Request, Response } from 'express';
import { db } from '../../../../db/client.js';
import { wishlist } from '../../../../db/schema.js';
import { eq, sql } from 'drizzle-orm';
import { parseId } from '../../../../lib/menu.js';

/**
 * POST /api/wishlist/:id/vote  { count?: 1-50 }
 * Adds votes to a wish. No limit per person: every click counts.
 * The page batches quick clicks into one request, hence `count`.
 */
export default async function handler(req: Request<{ id: string }>, res: Response) {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid wish id' });

    const n = Number(req.body?.count ?? 1);
    if (!Number.isInteger(n) || n < 1 || n > 50) return res.status(400).json({ error: 'Invalid vote count' });

    // Atomic increment: simultaneous voters never overwrite each other.
    await db.update(wishlist).set({ votes: sql`${wishlist.votes} + ${n}` }).where(eq(wishlist.id, id));

    const row = await db.select({ votes: wishlist.votes }).from(wishlist).where(eq(wishlist.id, id)).limit(1);
    if (!row[0]) return res.status(404).json({ error: 'Wish not found' });
    res.json({ votes: row[0].votes });
  } catch (error) {
    res.status(500).json({ error: 'Failed to save vote', message: String(error) });
  }
}
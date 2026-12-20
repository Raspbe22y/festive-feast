import type { Request, Response } from 'express';
import { db } from '../../../db/client.js';
import { wishlist, reactions, wishVotes } from '../../../db/schema.js';
import { and, eq } from 'drizzle-orm';
import { parseId } from '../../../lib/menu.js';

/** DELETE /api/wishlist/:id — remove a wish with its reactions and votes. */
export default async function handler(req: Request<{ id: string }>, res: Response) {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid wish id' });

    await db.delete(reactions).where(and(eq(reactions.itemType, 'wish'), eq(reactions.itemId, id)));
    await db.delete(wishVotes).where(eq(wishVotes.wishId, id));
    await db.delete(wishlist).where(eq(wishlist.id, id));
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete wish', message: String(error) });
  }
}
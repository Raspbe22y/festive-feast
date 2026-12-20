import type { Request, Response } from 'express';
import { db } from '../../../../db/client.js';
import { wishlist } from '../../../../db/schema.js';
import { eq } from 'drizzle-orm';
import { parseId } from '../../../../lib/menu.js';

/** POST /api/wishlist/:id/unclaim — put a claimed wish back on the list. */
export default async function handler(req: Request<{ id: string }>, res: Response) {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid wish id' });

    await db.update(wishlist).set({ claimedBy: null, claimedAt: null }).where(eq(wishlist.id, id));
    const row = await db.select().from(wishlist).where(eq(wishlist.id, id)).limit(1);
    if (!row[0]) return res.status(404).json({ error: 'Wish not found' });
    res.json(row[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to unclaim wish', message: String(error) });
  }
}

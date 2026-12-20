import type { Request, Response } from 'express';
import { db } from '../../../../db/client.js';
import { wishlist } from '../../../../db/schema.js';
import { and, eq, isNull } from 'drizzle-orm';
import { str, parseId, affected, alreadyCooking } from '../../../../lib/menu.js';

/** POST /api/wishlist/:id/claim  { name } — volunteer to cook a wish. First claim wins. */
export default async function handler(req: Request<{ id: string }>, res: Response) {
  try {
    const id = parseId(req.params.id);
    const name = str(req.body?.name);
    if (!id) return res.status(400).json({ error: 'Invalid wish id' });
    if (!name) return res.status(400).json({ error: 'Your name is required' });
    if (await alreadyCooking(name)) {
      return res.status(409).json({ error: `${name} is already bringing a dish — unclaim it first to swap` });
    }

    // Conditional update: only succeeds while the wish is still unclaimed.
    const result = await db
      .update(wishlist)
      .set({ claimedBy: name, claimedAt: new Date() })
      .where(and(eq(wishlist.id, id), isNull(wishlist.claimedBy)));

    const row = await db.select().from(wishlist).where(eq(wishlist.id, id)).limit(1);
    if (!row[0]) return res.status(404).json({ error: 'That wish was removed' });
    if (!affected(result)) return res.status(409).json({ error: `${row[0].claimedBy} has already claimed it` });
    res.json(row[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to claim wish', message: String(error) });
  }
}

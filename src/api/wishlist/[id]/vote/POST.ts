import type { Request, Response } from 'express';
import { db } from '../../../../db/client.js';
import { wishlist, wishVotes } from '../../../../db/schema.js';
import { and, eq, sql } from 'drizzle-orm';
import { parseId, affected } from '../../../../lib/menu.js';

/**
 * POST /api/wishlist/:id/vote  { clientId }
 * Toggles this browser's vote on one wish: one vote per browser per wish,
 * but a browser can vote for as many different wishes as it likes.
 */
export default async function handler(req: Request<{ id: string }>, res: Response) {
  try {
    const wishId = parseId(req.params.id);
    const clientId = req.body?.clientId;
    if (!wishId) return res.status(400).json({ error: 'Invalid wish id' });
    if (typeof clientId !== 'string' || !/^[A-Za-z0-9-]{8,64}$/.test(clientId)) {
      return res.status(400).json({ error: 'Invalid client id' });
    }

    const exists = await db.select({ id: wishlist.id }).from(wishlist).where(eq(wishlist.id, wishId)).limit(1);
    if (!exists[0]) return res.status(404).json({ error: 'Wish not found' });

    const mine = and(eq(wishVotes.wishId, wishId), eq(wishVotes.clientId, clientId));
    let voted: boolean;
    if (affected(await db.delete(wishVotes).where(mine))) {
      voted = false; // had voted: take it back
    } else {
      try {
        await db.insert(wishVotes).values({ wishId, clientId });
      } catch (e: any) {
        // The unique index blocks a second vote from the same browser (e.g. a double-click).
        if (e?.code !== 'ER_DUP_ENTRY' && e?.cause?.code !== 'ER_DUP_ENTRY') throw e;
      }
      voted = true;
    }

    const [row] = await db
      .select({ votes: sql<number>`count(*)` })
      .from(wishVotes)
      .where(eq(wishVotes.wishId, wishId));
    res.json({ voted, votes: Number(row?.votes ?? 0) });
  } catch (error) {
    res.status(500).json({ error: 'Failed to save vote', message: String(error) });
  }
}
import type { Request, Response } from 'express';
import { asc, eq, sql } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { dishes, wishlist, reactions, wishVotes, event } from '../../db/schema.js';
import { str } from '../../lib/menu.js';

/** GET /api/menu?client=<id> — everything the page needs in one call. */
export default async function handler(req: Request, res: Response) {
  try {
    const client = str(req.query.client, 64);
    const [d, w, r, e, v] = await Promise.all([
      db.select().from(dishes).orderBy(asc(dishes.createdAt)),
      db.select().from(wishlist).orderBy(asc(wishlist.createdAt)),
      db
        .select({
          itemType: reactions.itemType,
          itemId: reactions.itemId,
          emoji: reactions.emoji,
          count: sql<number>`count(*)`,
          mine: sql<number>`sum(${reactions.clientId} = ${client})`,
        })
        .from(reactions)
        .groupBy(reactions.itemType, reactions.itemId, reactions.emoji),
      db.select().from(event).where(eq(event.id, 1)).limit(1),
      db
        .select({
          wishId: wishVotes.wishId,
          count: sql<number>`count(*)`,
          mine: sql<number>`sum(${wishVotes.clientId} = ${client})`,
        })
        .from(wishVotes)
        .groupBy(wishVotes.wishId),
    ]);

    const votesBy = new Map(v.map((x) => [x.wishId, { votes: Number(x.count), voted: Number(x.mine) > 0 }]));

    res.json({
      dishes: d,
      wishlist: w.map((x) => ({ ...x, ...(votesBy.get(x.id) ?? { votes: 0, voted: false }) })),
      reactions: r.map((x) => ({ ...x, count: Number(x.count), mine: Number(x.mine) > 0 })),
      details: e[0]?.details ?? '',
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load menu', message: String(error) });
  }
}
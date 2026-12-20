import type { Request, Response } from 'express';
import { db } from '../../db/client.js';
import { dishes, wishlist, reactions, REACTIONS } from '../../db/schema.js';
import { and, eq } from 'drizzle-orm';
import { affected } from '../../lib/menu.js';

/** POST /api/reactions  { itemType: 'dish'|'wish', itemId, emoji, clientId } — toggles a reaction. */
export default async function handler(req: Request, res: Response) {
  try {
    const { itemType, emoji, clientId } = req.body ?? {};
    const itemId = Number(req.body?.itemId);

    if (itemType !== 'dish' && itemType !== 'wish') return res.status(400).json({ error: 'Invalid item type' });
    if (!Number.isInteger(itemId) || itemId < 1) return res.status(400).json({ error: 'Invalid item id' });
    if (!REACTIONS.includes(emoji)) return res.status(400).json({ error: 'Invalid reaction' });
    if (typeof clientId !== 'string' || !/^[A-Za-z0-9-]{8,64}$/.test(clientId)) {
      return res.status(400).json({ error: 'Invalid client id' });
    }

    const table = itemType === 'dish' ? dishes : wishlist;
    const exists = await db.select({ id: table.id }).from(table).where(eq(table.id, itemId)).limit(1);
    if (!exists[0]) return res.status(404).json({ error: 'Item not found' });

    const match = and(
      eq(reactions.itemType, itemType),
      eq(reactions.itemId, itemId),
      eq(reactions.emoji, emoji),
      eq(reactions.clientId, clientId),
    );

    if (affected(await db.delete(reactions).where(match))) return res.json({ active: false });

    try {
      await db.insert(reactions).values({ itemType, itemId, emoji, clientId });
    } catch (e: any) {
      if (e?.code !== 'ER_DUP_ENTRY' && e?.cause?.code !== 'ER_DUP_ENTRY') throw e; // double-click: already there
    }
    res.json({ active: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to save reaction', message: String(error) });
  }
}
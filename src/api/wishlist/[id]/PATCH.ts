import type { Request, Response } from 'express';
import { db } from '../../../db/client.js';
import { wishlist } from '../../../db/schema.js';
import { eq } from 'drizzle-orm';
import { str, isCategory, cleanDiet, parseId, alreadyCooking } from '../../../lib/menu.js';

/** PATCH /api/wishlist/:id — edit a wish. claimedBy '' re-opens it. */
export default async function handler(req: Request<{ id: string }>, res: Response) {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid wish id' });

    const set: Partial<typeof wishlist.$inferInsert> = {};
    if ('name' in req.body) {
      set.name = str(req.body.name);
      if (!set.name) return res.status(400).json({ error: 'Dish name is required' });
    }
    if ('category' in req.body) {
      if (!isCategory(req.body.category)) return res.status(400).json({ error: 'Invalid category' });
      set.category = req.body.category;
    }
    if ('description' in req.body) set.description = str(req.body.description, 500);
    if ('diet' in req.body) set.diet = cleanDiet(req.body.diet);
    if ('claimedBy' in req.body) {
      const who = str(req.body.claimedBy);
      if (who && (await alreadyCooking(who, { type: 'wish', id }))) {
        return res.status(409).json({ error: `${who} is already bringing a dish` });
      }
      set.claimedBy = who || null;
      set.claimedAt = who ? new Date() : null;
    }
    if (!Object.keys(set).length) return res.status(400).json({ error: 'Nothing to update' });

    await db.update(wishlist).set(set).where(eq(wishlist.id, id));
    const row = await db.select().from(wishlist).where(eq(wishlist.id, id)).limit(1);
    if (!row[0]) return res.status(404).json({ error: 'Wish not found' });
    res.json(row[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update wish', message: String(error) });
  }
}

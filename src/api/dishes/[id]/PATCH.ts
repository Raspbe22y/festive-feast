import type { Request, Response } from 'express';
import { db } from '../../../db/client.js';
import { dishes } from '../../../db/schema.js';
import { eq } from 'drizzle-orm';
import { str, isCategory, cleanDiet, parseId, alreadyCooking } from '../../../lib/menu.js';

/** PATCH /api/dishes/:id — edit a dish. */
export default async function handler(req: Request<{ id: string }>, res: Response) {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid dish id' });

    const set: Partial<typeof dishes.$inferInsert> = {};
    if ('name' in req.body) {
      set.name = str(req.body.name);
      if (!set.name) return res.status(400).json({ error: 'Dish name is required' });
    }
    if ('broughtBy' in req.body) {
      set.broughtBy = str(req.body.broughtBy);
      if (!set.broughtBy) return res.status(400).json({ error: 'Who is cooking is required' });
      if (await alreadyCooking(set.broughtBy, { type: 'dish', id })) {
        return res.status(409).json({ error: `${set.broughtBy} is already bringing a dish` });
      }
    }
    if ('category' in req.body) {
      if (!isCategory(req.body.category)) return res.status(400).json({ error: 'Invalid category' });
      set.category = req.body.category;
    }
    if ('description' in req.body) set.description = str(req.body.description, 500);
    if ('diet' in req.body) set.diet = cleanDiet(req.body.diet);
    if (!Object.keys(set).length) return res.status(400).json({ error: 'Nothing to update' });

    await db.update(dishes).set(set).where(eq(dishes.id, id));
    const row = await db.select().from(dishes).where(eq(dishes.id, id)).limit(1);
    if (!row[0]) return res.status(404).json({ error: 'Dish not found' });
    res.json(row[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update dish', message: String(error) });
  }
}

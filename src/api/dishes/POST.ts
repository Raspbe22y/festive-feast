import type { Request, Response } from 'express';
import { db } from '../../db/client.js';
import { dishes } from '../../db/schema.js';
import { eq } from 'drizzle-orm';
import { str, isCategory, cleanDiet, alreadyCooking } from '../../lib/menu.js';

/** POST /api/dishes — claim a dish you will bring. */
export default async function handler(req: Request, res: Response) {
  try {
    const name = str(req.body?.name);
    const broughtBy = str(req.body?.broughtBy);
    const category = req.body?.category;

    if (!name) return res.status(400).json({ error: 'Dish name is required' });
    if (!broughtBy) return res.status(400).json({ error: 'Your name is required' });
    if (!isCategory(category)) return res.status(400).json({ error: 'Invalid category' });
    if (await alreadyCooking(broughtBy)) {
      return res.status(409).json({ error: `${broughtBy} is already bringing a dish — one each!` });
    }

    const result = await db.insert(dishes).values({
      name,
      description: str(req.body?.description, 500),
      category,
      broughtBy,
      diet: cleanDiet(req.body?.diet),
    });

    const insertId = Number(result[0].insertId);
    const newDish = await db.select().from(dishes).where(eq(dishes.id, insertId)).limit(1);
    res.status(201).json(newDish[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to add dish', message: String(error) });
  }
}

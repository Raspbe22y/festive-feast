import type { Request, Response } from 'express';
import { db } from '../../../db/client.js';
import { dishes, reactions } from '../../../db/schema.js';
import { and, eq } from 'drizzle-orm';
import { parseId } from '../../../lib/menu.js';

/** DELETE /api/dishes/:id — remove a dish and its reactions. */
export default async function handler(req: Request<{ id: string }>, res: Response) {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid dish id' });

    await db.delete(reactions).where(and(eq(reactions.itemType, 'dish'), eq(reactions.itemId, id)));
    await db.delete(dishes).where(eq(dishes.id, id));
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete dish', message: String(error) });
  }
}

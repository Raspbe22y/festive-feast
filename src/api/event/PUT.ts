import type { Request, Response } from 'express';
import { db } from '../../db/client.js';
import { event } from '../../db/schema.js';
import { str, isAdmin } from '../../lib/menu.js';

/** PUT /api/event  { details } — host only (x-admin-token header must match ADMIN_TOKEN). */
export default async function handler(req: Request, res: Response) {
  try {
    if (!isAdmin(req)) return res.status(401).json({ error: 'Only the host can edit the details' });

    const details = str(req.body?.details, 2000);
    await db.insert(event).values({ id: 1, details }).onDuplicateKeyUpdate({ set: { details } });
    res.json({ details });
  } catch (error) {
    res.status(500).json({ error: 'Failed to save details', message: String(error) });
  }
}

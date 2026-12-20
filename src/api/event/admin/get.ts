import type { Request, Response } from 'express';
import { isAdmin } from '../../../lib/menu.js';

/** GET /api/event/admin — tells the page whether to show "Edit details". */
export default function handler(req: Request, res: Response) {
  res.json({ admin: isAdmin(req) });
}

import type { Request } from 'express';
import { timingSafeEqual } from 'node:crypto';
import { sql } from 'drizzle-orm';
import { db } from '../db/client.js';
import { dishes, wishlist, CATEGORIES, DIETS, type Category } from '../db/schema.js';

/**
 * Cleaned string capped at `max` characters ('' if not a string).
 * NFKC folds full-width letters/digits that Chinese IMEs produce; ideographic spaces (U+3000)
 * and runs of whitespace collapse to one space. Slicing by code point never splits a character.
 */
export const str = (v: unknown, max = 255): string =>
  typeof v === 'string' ? [...v.normalize('NFKC').replace(/\s+/g, ' ').trim()].slice(0, max).join('') : '';

export const isCategory = (c: unknown): c is Category => CATEGORIES.includes(c as Category);

/** Keep only known dietary tags. */
export const cleanDiet = (v: unknown): string[] =>
  Array.isArray(v) ? DIETS.filter((d) => v.includes(d)) : [];

export const parseId = (s: string | undefined): number | null => {
  const n = Number.parseInt(s ?? '', 10);
  return Number.isInteger(n) && n > 0 ? n : null;
};

/** Rows changed by an UPDATE/DELETE (mysql2 result shape). */
export const affected = (r: unknown): number => Number((r as any)?.[0]?.affectedRows ?? 0);

/**
 * One dish each: true if `name` is already bringing a dish or has claimed a wish.
 * `except` skips the item being edited.
 */
export async function alreadyCooking(name: string, except?: { type: 'dish' | 'wish'; id: number }): Promise<boolean> {
  const n = str(name).toLowerCase();
  if (!n) return false;
  const [d, w] = await Promise.all([
    db.select({ id: dishes.id }).from(dishes).where(sql`lower(${dishes.broughtBy}) = ${n}`),
    db.select({ id: wishlist.id }).from(wishlist).where(sql`lower(${wishlist.claimedBy}) = ${n}`),
  ]);
  return (
    d.some((r) => !(except?.type === 'dish' && except.id === r.id)) ||
    w.some((r) => !(except?.type === 'wish' && except.id === r.id))
  );
}

/** Host check: request header x-admin-token must equal the ADMIN_TOKEN env var. */
export function isAdmin(req: Request): boolean {
  const want = process.env.ADMIN_TOKEN;
  const got = req.get('x-admin-token');
  if (!want || !got) return false;
  const a = Buffer.from(got);
  const b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
}

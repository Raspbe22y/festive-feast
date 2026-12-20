import { mysqlTable, mysqlEnum, int, varchar, text, timestamp, json, uniqueIndex } from 'drizzle-orm/mysql-core';

export const CATEGORIES = ['Starter', 'Main', 'Side', 'Dessert', 'Drinks'] as const;
export type Category = typeof CATEGORIES[number];

/** Chinese (Simplified) course labels, shown beside the English ones. */
export const CATEGORY_ZH: Record<Category, string> = {
  Starter: '前菜',
  Main: '主菜',
  Side: '小吃',
  Dessert: '甜点',
  Drinks: '饮料',
};

/*
 * Chinese text needs the utf8mb4 character set (MySQL 8 default). On older databases run:
 *   ALTER DATABASE <db> CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
 *   ALTER TABLE dishes   CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
 *   ALTER TABLE wishlist CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
 *   ALTER TABLE event    CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
 * and make sure the connection uses it too (mysql2: { charset: 'utf8mb4' }).
 */

export const DIETS = ['Vegetarian', 'Vegan', 'Gluten-free', 'Contains nuts', 'Dairy-free'] as const;
export const REACTIONS = ['😋', '🎄', '❤️', '🤩'] as const;

/** Dishes a guest has committed to bring. */
export const dishes = mysqlTable('dishes', {
  id: int('id').primaryKey().autoincrement(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  category: varchar('category', { length: 50 }).notNull().default('Side'),
  broughtBy: varchar('brought_by', { length: 255 }).notNull(),
  diet: json('diet').$type<string[]>(),
  createdAt: timestamp('created_at').defaultNow(),
});

/** Dishes someone would like; a volunteer claims one to cook it. */
export const wishlist = mysqlTable('wishlist', {
  id: int('id').primaryKey().autoincrement(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  category: varchar('category', { length: 50 }).notNull().default('Side'),
  requestedBy: varchar('requested_by', { length: 255 }).notNull(),
  claimedBy: varchar('claimed_by', { length: 255 }),
  claimedAt: timestamp('claimed_at'),
  votes: int('votes').notNull().default(0),
  diet: json('diet').$type<string[]>(),
  createdAt: timestamp('created_at').defaultNow(),
});

/** One row per (item, emoji, browser). No accounts: clientId is a random id kept in the guest's browser. */
export const reactions = mysqlTable(
  'reactions',
  {
    id: int('id').primaryKey().autoincrement(),
    itemType: mysqlEnum('item_type', ['dish', 'wish']).notNull(),
    itemId: int('item_id').notNull(),
    emoji: varchar('emoji', { length: 16 }).notNull(),
    clientId: varchar('client_id', { length: 64 }).notNull(),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (t) => [uniqueIndex('reactions_unique').on(t.itemType, t.itemId, t.emoji, t.clientId)],
);

/** Single row (id = 1) holding the event details. Only the host (ADMIN_TOKEN) can change it. */
export const event = mysqlTable('event', {
  id: int('id').primaryKey(),
  details: text('details'),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow(),
});
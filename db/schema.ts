import { primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const progressEntries = sqliteTable('progress_entries', {
  userId: text('user_id').notNull(),
  key: text('key').notNull(),
  value: text('value').notNull(),
}, (entry) => [primaryKey({columns: [entry.userId, entry.key]})]);

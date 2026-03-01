import { sqliteTable, text, integer, real, uniqueIndex } from 'drizzle-orm/sqlite-core';

export const providers = sqliteTable('providers', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  type: text('type', { enum: ['openai', 'anthropic', 'google', 'groq', 'custom'] }).notNull(),
  baseUrl: text('base_url').notNull(),
  apiVersion: text('api_version'),
  isActive: integer('is_active', { mode: 'boolean' }).default(true),
  config: text('config', { mode: 'json' }),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
});

export const models = sqliteTable('models', {
  id: text('id').primaryKey(),
  providerId: text('provider_id').notNull().references(() => providers.id),
  name: text('name').notNull(),
  modelId: text('model_id').notNull(),
  contextWindow: integer('context_window'),
  priceInput: real('price_input'),
  priceOutput: real('price_output'),
  capabilities: text('capabilities', { mode: 'json' }),
  isActive: integer('is_active', { mode: 'boolean' }).default(true),
});

export const chats = sqliteTable('chats', {
  id: text('id').primaryKey(),
  title: text('title'),
  providerId: text('provider_id').references(() => providers.id),
  modelId: text('model_id').references(() => models.id),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
});

export const messages = sqliteTable('messages', {
  id: text('id').primaryKey(),
  chatId: text('chat_id').notNull().references(() => chats.id, { onDelete: 'cascade' }),
  role: text('role', { enum: ['user', 'assistant', 'system'] }).notNull(),
  content: text('content').notNull(),
  tokensInput: integer('tokens_input').default(0),
  tokensOutput: integer('tokens_output').default(0),
  cost: real('cost').default(0),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});

export const attachments = sqliteTable('attachments', {
  id: text('id').primaryKey(),
  messageId: text('message_id').notNull().references(() => messages.id, { onDelete: 'cascade' }),
  filename: text('filename').notNull(),
  mimeType: text('mime_type').notNull(),
  size: integer('size').notNull(),
  path: text('path').notNull(),
});

export const tokenUsage = sqliteTable('token_usage', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  providerId: text('provider_id').notNull().references(() => providers.id),
  modelId: text('model_id').notNull().references(() => models.id),
  date: text('date').notNull(),
  tokensInput: integer('tokens_input').default(0),
  tokensOutput: integer('tokens_output').default(0),
  cost: real('cost').default(0),
}, (table) => ({
  uniqueUsage: uniqueIndex('unique_usage').on(table.providerId, table.modelId, table.date),
}));

export const budgets = sqliteTable('budgets', {
  id: text('id').primaryKey(),
  providerId: text('provider_id').notNull().references(() => providers.id),
  monthlyLimit: real('monthly_limit').notNull(),
  warningThreshold: real('warning_threshold').default(0.8),
});

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value', { mode: 'json' }).notNull(),
});

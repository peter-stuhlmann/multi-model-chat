import { describe, it, expect } from 'vitest';
import { providers, models, chats, messages, attachments, tokenUsage, budgets, settings } from '../schema';

describe('Database Schema', () => {
  it('providers table has required columns', () => {
    expect(providers.id).toBeDefined();
    expect(providers.name).toBeDefined();
    expect(providers.type).toBeDefined();
    expect(providers.baseUrl).toBeDefined();
    expect(providers.isActive).toBeDefined();
  });

  it('models table has required columns', () => {
    expect(models.id).toBeDefined();
    expect(models.providerId).toBeDefined();
    expect(models.name).toBeDefined();
    expect(models.modelId).toBeDefined();
    expect(models.contextWindow).toBeDefined();
    expect(models.priceInput).toBeDefined();
    expect(models.priceOutput).toBeDefined();
    expect(models.isActive).toBeDefined();
  });

  it('chats table has required columns', () => {
    expect(chats.id).toBeDefined();
    expect(chats.title).toBeDefined();
    expect(chats.providerId).toBeDefined();
    expect(chats.modelId).toBeDefined();
    expect(chats.createdAt).toBeDefined();
  });

  it('messages table has required columns', () => {
    expect(messages.id).toBeDefined();
    expect(messages.chatId).toBeDefined();
    expect(messages.role).toBeDefined();
    expect(messages.content).toBeDefined();
    expect(messages.tokensInput).toBeDefined();
    expect(messages.tokensOutput).toBeDefined();
    expect(messages.cost).toBeDefined();
  });

  it('attachments table has required columns', () => {
    expect(attachments.id).toBeDefined();
    expect(attachments.messageId).toBeDefined();
    expect(attachments.filename).toBeDefined();
    expect(attachments.mimeType).toBeDefined();
    expect(attachments.size).toBeDefined();
    expect(attachments.path).toBeDefined();
  });

  it('tokenUsage table has required columns', () => {
    expect(tokenUsage.providerId).toBeDefined();
    expect(tokenUsage.modelId).toBeDefined();
    expect(tokenUsage.date).toBeDefined();
    expect(tokenUsage.tokensInput).toBeDefined();
    expect(tokenUsage.cost).toBeDefined();
  });

  it('budgets table has required columns', () => {
    expect(budgets.providerId).toBeDefined();
    expect(budgets.monthlyLimit).toBeDefined();
    expect(budgets.warningThreshold).toBeDefined();
  });

  it('settings table has required columns', () => {
    expect(settings.key).toBeDefined();
    expect(settings.value).toBeDefined();
  });
});

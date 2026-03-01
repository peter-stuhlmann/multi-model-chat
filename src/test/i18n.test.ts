import { describe, it, expect } from 'vitest';
import i18n, { RTL_LANGUAGES } from '@/i18n';

describe('i18n', () => {
  it('defaults to German', () => {
    expect(i18n.language).toBe('de');
  });

  it('has German translations', () => {
    expect(i18n.t('app.title')).toBe('Multi Model Chat');
    expect(i18n.t('chat.newChat')).toBe('Neuer Chat');
  });

  it('can switch to English', async () => {
    await i18n.changeLanguage('en');
    expect(i18n.t('chat.newChat')).toBe('New Chat');
    await i18n.changeLanguage('de');
  });

  it('exports RTL language list', () => {
    expect(RTL_LANGUAGES).toContain('ar');
    expect(RTL_LANGUAGES).toContain('he');
    expect(RTL_LANGUAGES).not.toContain('de');
  });
});

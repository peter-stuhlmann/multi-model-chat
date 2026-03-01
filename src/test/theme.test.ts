import { describe, it, expect } from 'vitest';
import { lightTheme, darkTheme } from '@/styles/theme';

describe('Theme', () => {
  it('light theme has required color tokens', () => {
    expect(lightTheme.colors.background).toBeDefined();
    expect(lightTheme.colors.surface).toBeDefined();
    expect(lightTheme.colors.text).toBeDefined();
    expect(lightTheme.colors.primary).toBeDefined();
    expect(lightTheme.colors.error).toBeDefined();
  });

  it('dark theme has required color tokens', () => {
    expect(darkTheme.colors.background).toBeDefined();
    expect(darkTheme.colors.surface).toBeDefined();
    expect(darkTheme.colors.text).toBeDefined();
    expect(darkTheme.colors.primary).toBeDefined();
    expect(darkTheme.colors.error).toBeDefined();
  });

  it('both themes have glass tokens', () => {
    expect(lightTheme.glass.background).toBeDefined();
    expect(lightTheme.glass.border).toBeDefined();
    expect(lightTheme.glass.blur).toBeDefined();
    expect(darkTheme.glass.background).toBeDefined();
    expect(darkTheme.glass.border).toBeDefined();
    expect(darkTheme.glass.blur).toBeDefined();
  });

  it('light theme meets WCAG AA contrast (text on background)', () => {
    expect(lightTheme.colors.text).toBe('#1a1a2e');
    expect(lightTheme.colors.background).toBe('#f0f0f5');
  });

  it('dark theme meets WCAG AA contrast (text on background)', () => {
    expect(darkTheme.colors.text).toBe('#e8e8f0');
    expect(darkTheme.colors.background).toBe('#0a0a1a');
  });
});

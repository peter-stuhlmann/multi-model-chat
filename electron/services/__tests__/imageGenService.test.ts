import { describe, it, expect } from 'vitest';
import { IMAGE_PROVIDERS } from '../imageGenService';

describe('imageGenService', () => {
  it('exports IMAGE_PROVIDERS with openai and google', () => {
    expect(IMAGE_PROVIDERS).toContain('openai');
    expect(IMAGE_PROVIDERS).toContain('google');
    expect(IMAGE_PROVIDERS).toHaveLength(2);
  });
});

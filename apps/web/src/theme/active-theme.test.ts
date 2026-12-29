import { describe, expect, it } from 'vitest';
import { activeTheme, themeFromAttribute } from './active-theme';

describe('tema único (V7)', () => {
  it('retorna sempre gelo', () => {
    expect(activeTheme()).toBe('gelo');
    for (const value of ['gelo', 'classico', '', null, undefined]) {
      expect(themeFromAttribute(value)).toBe('gelo');
    }
  });
});

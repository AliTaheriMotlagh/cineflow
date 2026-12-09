import { describe, it, expect } from 'vitest';
import { contrastText, extractPalette, toHex } from './color';

describe('palette', () => {
  it('finds dominant distinct colours', () => {
    const px: number[] = [];
    for (let i = 0; i < 300; i++) px.push(200, 30, 30, 255); // red majority
    for (let i = 0; i < 100; i++) px.push(20, 20, 200, 255); // blue
    for (let i = 0; i < 100; i++) px.push(0, 0, 0, 0); // transparent ignored
    expect(extractPalette(px, 3, 1)).toEqual(['#c81e1e', '#1414c8']);
  });
  it('hex & contrast', () => {
    expect(toHex(255, 128, 0)).toBe('#ff8000');
    expect(contrastText('#ffffff')).toBe('#000');
    expect(contrastText('#101020')).toBe('#fff');
  });
});

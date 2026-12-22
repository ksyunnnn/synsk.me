import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * migrations/ のファイルの番号が 0001 から重ならずに続くこと。wrangler は名前で当てた記録を持つので、
 * 別のブランチで同じ番号を足すと、どちらも当たって順が名前の並びに任される（#410）
 */
describe('migrations の番号', () => {
  it('0001 から重ならずに続く', () => {
    const numbers = readdirSync('migrations')
      .filter((name) => name.endsWith('.sql'))
      .map((name) => Number(name.slice(0, 4)))
      .sort((a, b) => a - b);
    expect(numbers).toEqual(numbers.map((_, index) => index + 1));
  });
});

import { describe, expect, it } from 'vitest';
import { NOTE_EMBED_NAMES, renderNoteEmbed } from '@/app/notes/embeds/render-embed';

/** note の本文の埋め込みの名前と部品の対応（src/app/notes/embeds/render-embed.tsx） */
describe('note の埋め込み', () => {
  it('編集のフォームに並べる名前は、どれも部品を選べる', () => {
    expect(NOTE_EMBED_NAMES).toContain('hello-world');
    for (const name of NOTE_EMBED_NAMES) expect(renderNoteEmbed(name)).not.toBeNull();
  });

  it('知らない名前と、オブジェクトが元から持つ名前は、部品を選ばない', () => {
    expect(renderNoteEmbed('unknown')).toBeNull();
    expect(renderNoteEmbed('constructor')).toBeNull();
    expect(renderNoteEmbed('to-string')).toBeNull();
  });
});

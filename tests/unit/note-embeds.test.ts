import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { WORKS } from '@/app/about/_content';
import {
  NOTE_EMBED_RULES,
  noteEmbedProblemOf,
  renderNoteEmbed,
  renderNoteEmbedForEdit,
} from '@/app/notes/embeds/render-embed';
import type { RenderEmbed } from '@/shared/components/markdown-body';
import { MarkdownBody } from '@/shared/components/markdown-body';

const htmlOf = (renderEmbed: RenderEmbed, name: string, path: string | null) =>
  renderToStaticMarkup(createElement(Fragment, null, renderEmbed(name, path)));

/** note の本文の埋め込みの名前と部品の対応（src/app/notes/embeds/render-embed.tsx） */
describe('note の埋め込み', () => {
  it('書き方の一覧に並べる記法は、どれも部品になる', () => {
    expect(NOTE_EMBED_RULES.map(({ code }) => code)).toEqual([
      '::quote /about#works',
      '::hello-world',
    ]);
    for (const { code } of NOTE_EMBED_RULES) {
      const html = renderToStaticMarkup(
        createElement(MarkdownBody, {
          body: code,
          mediaSrc: () => null,
          renderEmbed: renderNoteEmbed,
        }),
      );
      expect(html).not.toBe('');
      expect(html).not.toContain('::');
    }
  });

  it('知らない名前と、オブジェクトが元から持つ名前は、部品を選ばない', () => {
    expect(renderNoteEmbed('unknown', null)).toBeNull();
    expect(renderNoteEmbed('constructor', null)).toBeNull();
    expect(renderNoteEmbed('hello-world', '/about')).toBeNull();
  });

  it('引用は、引用元の中身と、最後に引用元へのリンクを出す。中身に id を重ねない', () => {
    const html = htmlOf(renderNoteEmbed, 'quote', '/about#works');
    for (const { name, scope } of WORKS) {
      expect(html).toContain(name);
      expect(html).toContain(scope);
    }
    expect(html.indexOf('href="/about#works"')).toBeGreaterThan(html.indexOf(WORKS.at(-1)!.name));
    expect(html).not.toContain(' id=');
  });

  it('引用元が無ければ、訪問者には何も出さず、編集の画面では知らせる', () => {
    for (const path of ['/about#gone', '/about', 'about#works', 'あ い', null]) {
      expect(renderNoteEmbed('quote', path)).toBe(false);
      expect(noteEmbedProblemOf('quote', path)).toContain('引用元が見つかりません');
      expect(htmlOf(renderNoteEmbed, 'quote', path)).toBe('');
      expect(htmlOf(renderNoteEmbedForEdit, 'quote', path)).toContain('引用元が見つかりません');
    }
    expect(noteEmbedProblemOf('quote', '/about#works')).toBeNull();
    expect(noteEmbedProblemOf('hello-world', null)).toBeNull();
  });
});

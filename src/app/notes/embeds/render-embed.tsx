import type { ReactNode } from 'react';
import { HelloWorld } from '@/app/notes/embeds/hello-world';
import { QUOTE_SOURCES } from '@/app/notes/embeds/quote-sources';
import { SiteQuote } from '@/app/notes/embeds/site-quote';
import type { SyntaxRule } from '@/features/note/components/note-syntax-help';
import type { RenderEmbed } from '@/shared/components/markdown-body';

/**
 * note の本文の埋め込み（`::name`）の名前から部品を選ぶ。ほかの機能の部品を選べるよう、app の層に置く
 * （ADR-0026 の規則 1）。知らない名前は null を返し、記法を文字列で出す。`missingQuote` は、引用元が
 * 無い引用の代わりに出すもの
 */
const embedOf = (name: string, path: string | null, missingQuote: ReactNode): ReactNode => {
  if (name === 'quote') {
    const source = path === null ? undefined : QUOTE_SOURCES.get(path);
    return path !== null && source ? <SiteQuote path={path} source={source} /> : missingQuote;
  }
  if (name === 'hello-world' && path === null) return <HelloWorld />;
  return null;
};

/** 訪問者のページと、本番の見た目の確認で使う。引用元が無い引用は、何も出さない */
export const renderNoteEmbed: RenderEmbed = (name, path) => embedOf(name, path, false);

/** 引用元が無い引用の知らせ。ほかの記法と、引用元のある引用なら null */
export const noteEmbedProblemOf = (name: string, path: string | null): string | null => {
  if (name !== 'quote' || (path !== null && QUOTE_SOURCES.has(path))) return null;
  return `引用元が見つかりません${path === null ? '。引用する場所を書いてください' : `：${path}`}`;
};

/** 編集の画面の簡易表示で使う。引用元が無い引用は、その場所で知らせる */
export const renderNoteEmbedForEdit: RenderEmbed = (name, path) =>
  embedOf(name, path, <p className="text-body-sm text-danger">{noteEmbedProblemOf(name, path)}</p>);

/** 使える埋め込みの書き方。編集の画面の、書き方の一覧に並べる */
export const NOTE_EMBED_RULES: readonly SyntaxRule[] = [
  ...[...QUOTE_SOURCES].map(([path, { page, heading }]) => ({
    code: `::quote ${path}`,
    note: `${page} の「${heading}」を引用する。元を直すと、引用も変わる`,
  })),
  { code: '::hello-world', note: '部品を差し込む見本' },
];

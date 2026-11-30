import type { ComponentType, ReactNode } from 'react';
import { HelloWorld } from '@/app/notes/embeds/hello-world';

/**
 * note の本文の埋め込み（`::name`）の名前と部品の対応。ほかの機能の部品を選べるよう、app の層に置く
 * （ADR-0026 の規則 1）。`Map` にするのは、`::constructor` のような名前で、オブジェクトが元から持つ
 * 値を部品として選ばないため
 */
const NOTE_EMBEDS: ReadonlyMap<string, ComponentType> = new Map([['hello-world', HelloWorld]]);

/** 使える埋め込みの名前。編集のフォームの本文の欄に並べる */
export const NOTE_EMBED_NAMES: readonly string[] = [...NOTE_EMBEDS.keys()];

/** 名前から部品を選ぶ。知らない名前は null を返し、記法を文字列で出す */
export const renderNoteEmbed = (name: string): ReactNode => {
  const Embed = NOTE_EMBEDS.get(name);
  return Embed ? <Embed /> : null;
};

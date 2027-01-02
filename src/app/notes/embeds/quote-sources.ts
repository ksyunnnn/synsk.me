import type { ComponentType } from 'react';
import { WORKS_HEADING, WORKS_ID } from '@/app/about/_content';
import { AboutWorks } from '@/app/about/_works';
import { routes } from '@/shared/routes';

export type QuoteSource = {
  /** 引用元のページの名前。リンクの文字に使う */
  page: string;
  /** 区画の見出し。書き方の一覧に使う */
  heading: string;
  /** 区画の中身。引用元のページと同じ部品を渡す。`id` は持たせない（1 ページに重なるため） */
  Section: ComponentType;
};

/**
 * note から引用できる区画（`::quote /about#works`）。キーは、区画の `id` を付けたサイト内の場所で、
 * 引用元へのリンクにも使う。引用できる区画を増やすときは、中身を部品に分けてここに足す
 */
export const QUOTE_SOURCES: ReadonlyMap<string, QuoteSource> = new Map([
  [`${routes.about}#${WORKS_ID}`, { page: 'about', heading: WORKS_HEADING, Section: AboutWorks }],
]);

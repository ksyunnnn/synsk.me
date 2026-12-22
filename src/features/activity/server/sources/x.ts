import 'server-only';

import type { UrlFetchedItem } from '@/features/activity/domain/fetched-item';
import type { FetchLimits } from '@/features/activity/domain/limits';
import {
  createSourceHttp,
  isClientError,
  type Fetcher,
} from '@/features/activity/server/sources/fetch-with-limits';
import { decodeEntities } from '@/features/activity/server/sources/rss';
import { isRecord, isText, parseJson } from '@/features/activity/server/sources/shape';

/** 本文の中の、URL か画像（`pic.twitter.com/…`）を字に持つリンク。ハッシュタグなどのリンクは含まない */
const URL_LINK = /<a\b[^>]*>(?:https?:\/\/|pic\.(?:twitter|x)\.com\/)[^<]*<\/a>/g;

/** oEmbed の `html` から投稿の本文を読み、URL を除いて 1 行にする。本文が無ければ空 */
const postTextOf = (html: string): string => {
  const paragraph = /<p\b[^>]*>([\s\S]*?)<\/p>/.exec(html)?.[1] ?? '';
  const text = paragraph
    .replace(URL_LINK, '')
    .replace(/<br\s*\/?>/g, ' ')
    .replace(/<[^>]+>/g, '');
  return decodeEntities(text).replace(/\s+/g, ' ').trim();
};

/**
 * X（#176「X を取り込む」）。オーナーが指名した投稿の URL を、公式の oEmbed
 * （`publish.x.com/oembed`）で確かめる。oEmbed は題の項目を返さない（research.md の R7）ので、
 * 題の代わりに投稿の本文を返す（#502）。画像と公開日は返さない。同じ投稿を二重に登録しないよう、URL は
 * 応答の持つ正規の形（`https://x.com/<user>/status/<ID>`）に揃える（R10）。
 *
 * 項目が無い（4xx）か、応答が oEmbed の形でない（`html` が無い）ときは null、取得元の不調
 * （5xx・待ち時間・大きさ）は投げる。URL のホストは登録のユースケースが
 * `src/features/activity/domain/sources.ts` の表で確かめる（R10）
 */
export const fetchByUrl = async (
  fetcher: Fetcher,
  url: string,
  limits: FetchLimits,
): Promise<UrlFetchedItem | null> => {
  let text;
  try {
    ({ text } = await createSourceHttp(fetcher, limits).get(
      `https://publish.x.com/oembed?url=${encodeURIComponent(url)}&omit_script=true`,
    ));
  } catch (error) {
    if (isClientError(error)) return null;
    throw error;
  }
  const body = parseJson('X', text);
  if (!isRecord(body) || !isText(body.html)) return null;
  const postText = postTextOf(body.html);
  const canonical = isText(body.url) && body.url.startsWith('https://x.com/') ? body.url : url;
  return postText === '' ? { url: canonical } : { url: canonical, text: postText };
};

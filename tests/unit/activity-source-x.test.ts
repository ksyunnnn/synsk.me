import { describe, expect, it } from 'vitest';
import { fetchByUrl } from '@/features/activity/server/sources/x';
import type { FetchLimits } from '@/features/activity/domain/limits';
import { createFakeFetcher, jsonResponse } from '../support/activity-fakes';

/**
 * X の oEmbed の応答を詰め替える（#176「X を取り込む」、FR-009、research.md の R7・R10）。
 * oEmbed は題を返さないので、題の代わりに投稿の本文を返す（#502）。応答は作り物
 */

const LIMITS: FetchLimits = { maxRequests: 1, timeoutMs: 1000, maxBytes: 100_000 };
const URL_ = 'https://x.com/fake_user/status/1000000000000000000';
const OEMBED = `https://publish.x.com/oembed?url=${encodeURIComponent(URL_)}&omit_script=true`;

describe('X', () => {
  it('投稿があれば、正規の形に揃えた URL と本文を返し、題・画像・公開日を持たない', async () => {
    const shared = `${URL_.replace('x.com', 'twitter.com')}?s=20`;
    const { fetcher } = createFakeFetcher({
      [OEMBED.replace(encodeURIComponent(URL_), encodeURIComponent(shared))]: jsonResponse({
        url: URL_,
        author_name: '作り物の名前',
        author_url: 'https://twitter.com/fake_user',
        html: '<blockquote class="twitter-tweet"><p>作り物の投稿</p></blockquote>',
        type: 'rich',
      }),
    });

    expect(await fetchByUrl(fetcher, shared, LIMITS)).toEqual({ url: URL_, text: '作り物の投稿' });
  });

  it.each([
    [
      'URL と画像へのリンクを除き、ハッシュタグの字は残す',
      '作った <a href="https://t.co/a">https://t.co/a</a> <a href="https://x.com/hashtag/b">#試作</a> <a href="https://t.co/c">pic.twitter.com/c</a>',
      '作った #試作',
    ],
    ['URL のすぐ後に続く文を残す', '前<a href="https://t.co/a">https://t.co/a</a>後', '前後'],
    [
      '改行を空白にし、文字参照を戻す',
      '1 行目<br><br>2 行目 &amp; &lt;b&gt;',
      '1 行目 2 行目 & <b>',
    ],
  ])('本文は、%s', async (_, paragraph, text) => {
    const { fetcher } = createFakeFetcher({
      [OEMBED]: jsonResponse({
        html: `<blockquote><p lang="ja" dir="ltr">${paragraph}</p>&mdash; 作り物 (@fake_user)</blockquote>`,
      }),
    });

    expect(await fetchByUrl(fetcher, URL_, LIMITS)).toEqual({ url: URL_, text });
  });

  it('画像だけの投稿は、本文を持たない', async () => {
    const { fetcher } = createFakeFetcher({
      [OEMBED]: jsonResponse({
        html: '<blockquote><p><a href="https://t.co/c">pic.twitter.com/c</a></p></blockquote>',
      }),
    });

    expect(await fetchByUrl(fetcher, URL_, LIMITS)).toEqual({ url: URL_ });
  });

  it('無い投稿（404）なら取れない（null）', async () => {
    const { fetcher } = createFakeFetcher({});

    expect(await fetchByUrl(fetcher, URL_, LIMITS)).toBeNull();
  });

  it('html の無い応答なら取れない（null）', async () => {
    const { fetcher } = createFakeFetcher({ [OEMBED]: jsonResponse({ type: 'rich' }) });

    expect(await fetchByUrl(fetcher, URL_, LIMITS)).toBeNull();
  });

  it('取得元の不調（5xx）は投げる', async () => {
    const { fetcher } = createFakeFetcher({
      [OEMBED]: () => new Response('', { status: 503 }),
    });

    await expect(fetchByUrl(fetcher, URL_, LIMITS)).rejects.toThrow();
  });
});

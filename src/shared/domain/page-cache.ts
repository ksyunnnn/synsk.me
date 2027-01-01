/**
 * D1 を読む公開ページの写しの寿命（秒。`cacheLife` に渡す）。写しは書き込みの後に消す
 * （worker/purge-pages.ts）ので、これは消し損ねたときの上限になる。`revalidate` を過ぎると、次の要求に
 * 古い写しを返して裏で作り直す。`expire` を過ぎた写しは返さない。既定の `expire` は実質の期限が無い
 */
export const PAGE_CACHE_LIFE = { revalidate: 15 * 60, expire: 60 * 60 };

/** エッジのキャッシュに載せないページの寿命。vinext は応答を `no-store` にする */
export const NO_PAGE_CACHE_LIFE = { stale: 0, revalidate: 0, expire: 0 };

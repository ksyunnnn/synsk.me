/**
 * X の投稿の URL から投稿の ID を読む（specs/003-note/research.md の R13）。投稿の URL でなければ
 * null。ID は JavaScript の数で正確に表せない桁になるため、文字列のまま持つ
 */
const HOSTS: ReadonlySet<string> = new Set([
  'x.com',
  'www.x.com',
  'mobile.x.com',
  'twitter.com',
  'www.twitter.com',
  'mobile.twitter.com',
]);

/** `/<user>/status/<ID>` と `/i/web/status/<ID>`。後ろに `/photo/1` や `/video/1` が続いてもよい */
const POST_PATH = /^\/(?:\w+|i\/web)\/status\/(\d+)(?:\/|$)/;

export const xPostIdOf = (url: string): string | null => {
  // `URL.parse` は Safari 18 からで、最低限の Safari 17.6 に無い（docs/BROWSER_SUPPORT.md）
  if (!URL.canParse(url)) return null;
  const parsed = new URL(url);
  if (!HOSTS.has(parsed.hostname)) return null;
  return POST_PATH.exec(parsed.pathname)?.[1] ?? null;
};

import { expect } from 'vitest';
import type { TestServer } from './d1';
import { encodeActionCall, encodeForm, encodeNamedActionCall, readActionFields } from './form';

/**
 * オーナーとして画面を開いてフォームの操作を取り出し、ブラウザと同じ形で送る。
 * `how` が `submit` なら JavaScript なしの送信、`call` ならハイドレーションの後の呼び出し。
 * `to` を省くと、フォームのある画面へ送る。Server Action は経路に縛られないため、`/dash` の
 * 外へ送って、Server Action が自分でオーナーを確かめることを確かめられる
 */
export const sendForm = async (
  ctx: TestServer,
  {
    how,
    formPath,
    to = formPath,
    values,
    asAuthor,
  }: {
    how: 'submit' | 'call';
    formPath: string;
    to?: string;
    values: Record<string, string | number>;
    asAuthor: boolean;
  },
) => {
  const page = await ctx.server.fetch(formPath, {
    headers: { 'cf-access-jwt-assertion': await ctx.signAuthorJwt() },
  });
  expect(page.status).toBe(200);
  const fields = readActionFields(await page.text());
  const headers: Record<string, string> = asAuthor
    ? { 'cf-access-jwt-assertion': await ctx.signAuthorJwt() }
    : {};

  if (how === 'submit') {
    const { body, contentType } = await encodeForm(fields, values);
    return ctx.server.fetch(to, {
      method: 'POST',
      body,
      headers: { ...headers, 'content-type': contentType },
      redirect: 'manual',
    });
  }
  const request = await encodeActionCall(fields, values);
  return ctx.server.fetch(to, {
    method: 'POST',
    body: request.body,
    headers: { ...headers, ...request.headers },
    redirect: 'manual',
  });
};

/**
 * オーナーとして画面を開き、フォームを使わない Server Action を名前で呼ぶ。`values` は `FormData` に
 * して最後の引数で渡す。`useActionState` と同じ形の操作は、`hasState` で直前の状態（null）を先に渡す
 */
export const callAction = async (
  ctx: TestServer,
  {
    name,
    pagePath,
    to = pagePath,
    values,
    hasState = false,
    asAuthor,
  }: {
    name: string;
    pagePath: string;
    to?: string;
    values: Record<string, string | Blob>;
    hasState?: boolean;
    asAuthor: boolean;
  },
) => {
  const page = await ctx.server.fetch(pagePath, {
    headers: { 'cf-access-jwt-assertion': await ctx.signAuthorJwt() },
  });
  expect(page.status).toBe(200);
  const form = new FormData();
  for (const [field, value] of Object.entries(values)) form.append(field, value);
  const request = await encodeNamedActionCall(
    await page.text(),
    name,
    hasState ? [null, form] : [form],
  );
  return ctx.server.fetch(to, {
    method: 'POST',
    body: request.body,
    headers: {
      ...(asAuthor ? { 'cf-access-jwt-assertion': await ctx.signAuthorJwt() } : {}),
      ...request.headers,
    },
    redirect: 'manual',
  });
};

/** 表の行をすべて id の順に読む。操作の前後で行が変わらないことを確かめるのに使う */
export const readRows = async (ctx: TestServer, table: string) =>
  (await ctx.db.prepare(`SELECT * FROM ${table} ORDER BY id`).all()).results;

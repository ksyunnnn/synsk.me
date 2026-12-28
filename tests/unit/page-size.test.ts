import { describe, expect, it, vi } from 'vitest';

import {
  HTML_COMMENT_MARKER,
  JS_COMMENT_MARKER,
  NOTIFY_INCREASE_RATIO,
  buildHtmlComment,
  buildIssueBody,
  buildJsComment,
  exceedsNotifyWidth,
  formatDiff,
  notifyIssue,
  parseJsSize,
  pickMainArtifacts,
} from '../../scripts/lib/page-size.mjs';

const RUN_URL = 'https://github.com/ksyunnnn/synsk.me/actions/runs/1';
const MAIN = { size: { bytes: 200_000, chunks: 29 }, sha: 'a'.repeat(40) };
const HEAD_SHA = 'b'.repeat(40);

describe('formatDiff', () => {
  it.each([
    [200_000, 201_234, '+1,234 バイト（+0.6%）'],
    [200_000, 190_000, '-10,000 バイト（-5.0%）'],
    [200_000, 200_000, '変化なし'],
  ])('%i から %i は %s', (before, after, expected) => {
    expect(formatDiff(before, after)).toBe(expected);
  });
});

describe('exceedsNotifyWidth', () => {
  const before = 10_000;
  const width = before * NOTIFY_INCREASE_RATIO;

  it.each([
    ['幅を 1 バイト超えた増加', width + 1, true],
    ['幅ちょうどの増加', width, false],
    ['変化なし', 0, false],
    ['幅を超えた減少', -width - 1, false],
  ])('%s', (_label, diff, expected) => {
    expect(exceedsNotifyWidth({ before, after: before + diff })).toBe(expected);
  });
});

describe('parseJsSize', () => {
  it('計測の結果を読む', () => {
    expect(parseJsSize('{"bytes":200000,"chunks":29}\n')).toEqual({ bytes: 200_000, chunks: 29 });
  });

  it.each(['', '{}', 'null', '{"bytes":0,"chunks":29}', '{"bytes":"200000","chunks":29}'])(
    '形が違えば null を返す: %s',
    (text) => {
      expect(parseJsSize(text)).toBeNull();
    },
  );
});

describe('pickMainArtifacts', () => {
  const artifact = (id: number, created_at: string, run = {}, expired = false) => ({
    id,
    created_at,
    expired,
    workflow_run: { head_branch: 'main', head_repository_id: 1, repository_id: 1, ...run },
  });

  it('このリポジトリの main の回のものだけを、新しい順に返す', () => {
    const picked = pickMainArtifacts([
      artifact(1, '2026-12-01T00:00:00Z'),
      artifact(2, '2026-12-03T00:00:00Z'),
      artifact(3, '2026-12-04T00:00:00Z', { head_branch: 'feature/x' }),
      artifact(4, '2026-12-05T00:00:00Z', { head_repository_id: 2 }),
      artifact(5, '2026-12-06T00:00:00Z', {}, true),
      { ...artifact(6, '2026-12-07T00:00:00Z'), workflow_run: null },
    ]);
    expect(picked.map(({ id }) => id)).toEqual([2, 1]);
  });
});

describe('buildJsComment', () => {
  const current = { bytes: 201_234, chunks: 30 };

  it('大きさと差と、main のどのコミットの値かを書く', () => {
    const body = buildJsComment({ current, currentSha: HEAD_SHA, main: MAIN, runUrl: RUN_URL });
    expect(body.startsWith(JS_COMMENT_MARKER)).toBe(true);
    expect(body).toContain(`| main | 200,000 バイト（29 ファイル） | ${MAIN.sha} |`);
    expect(body).toContain(`| この PR | 201,234 バイト（30 ファイル） | ${HEAD_SHA} |`);
    expect(body).toContain('| 差 | +1,234 バイト（+0.6%） | |');
    expect(body).not.toContain('量れなかった');
  });

  it('main の値がなければ、差を出さない', () => {
    const body = buildJsComment({ current, currentSha: HEAD_SHA, main: null, runUrl: RUN_URL });
    expect(body).toContain('| main | 量れなかった（保存した値を取れない） | — |');
    expect(body).toContain('201,234 バイト');
    expect(body).toContain('| 差 | 出せない | |');
    expect(body).not.toContain('%');
  });

  it('PR の値を量れなければ、差を出さない', () => {
    const body = buildJsComment({
      current: null,
      currentSha: HEAD_SHA,
      main: MAIN,
      runUrl: RUN_URL,
    });
    expect(body).toContain(`| この PR | 量れなかった | ${HEAD_SHA} |`);
    expect(body).toContain('| 差 | 出せない | |');
  });
});

describe('buildHtmlComment', () => {
  const measured = { ok: true as const, sizes: { before: 30_000, after: 36_000 } };
  const base = { sha: HEAD_SHA, runUrl: RUN_URL };

  it('直前と直後の大きさと差を書く', () => {
    const body = buildHtmlComment({ ...base, result: measured, issue: { kind: 'none' } });
    expect(body.startsWith(HTML_COMMENT_MARKER)).toBe(true);
    expect(body).toContain('| デプロイの直前 | 30,000 バイト |');
    expect(body).toContain('| デプロイの直後 | 36,000 バイト |');
    expect(body).toContain('| 差 | +6,000 バイト（+20.0%） |');
    expect(body).not.toContain('issue');
  });

  it('issue に残したら、リンクを書く', () => {
    const url = 'https://github.com/ksyunnnn/synsk.me/issues/600';
    const body = buildHtmlComment({ ...base, result: measured, issue: { kind: 'notified', url } });
    expect(body).toContain(`issue に残した: ${url}`);
  });

  it('issue に残せなかったら、そう書く', () => {
    const body = buildHtmlComment({ ...base, result: measured, issue: { kind: 'failed' } });
    expect(body).toContain('issue に残せなかった');
  });

  it('量れなければ、値も差も出さずに理由を書く', () => {
    const body = buildHtmlComment({
      ...base,
      result: { ok: false, reason: '本番から取れなかった' },
      issue: { kind: 'none' },
    });
    expect(body).toContain('| デプロイの直前 | 量れなかった |');
    expect(body).toContain('| デプロイの直後 | 量れなかった |');
    expect(body).toContain('| 差 | 出せない |');
    expect(body).toContain('量れなかった理由: 本番から取れなかった');
    expect(body).not.toMatch(/\d バイト|%/);
  });
});

describe('buildIssueBody', () => {
  const input = { sizes: { before: 30_000, after: 36_000 }, sha: HEAD_SHA, runUrl: RUN_URL };

  it('マージした PR を書く', () => {
    expect(buildIssueBody({ ...input, pullNumber: 551 })).toContain('- マージした PR: #551');
  });

  it('PR のない push では、PR の行を書かない', () => {
    expect(buildIssueBody({ ...input, pullNumber: null })).not.toContain('PR');
  });
});

describe('notifyIssue', () => {
  const exceeded = { ok: true as const, sizes: { before: 10_000, after: 20_000 } };
  const fakeGithub = (open: { number: number }[]) => ({
    listOpenIssues: vi.fn(() => open),
    createIssue: vi.fn(() => 'created-url'),
    commentOnIssue: vi.fn(() => 'comment-url'),
  });

  it('幅を超え、開いた issue がなければ作る', () => {
    const github = fakeGithub([]);
    expect(notifyIssue(github, exceeded, '本文')).toEqual({ kind: 'notified', url: 'created-url' });
    expect(github.createIssue).toHaveBeenCalledExactlyOnceWith('本文');
    expect(github.commentOnIssue).not.toHaveBeenCalled();
  });

  it('幅を超え、開いた issue があればコメントを足す', () => {
    const github = fakeGithub([{ number: 600 }]);
    expect(notifyIssue(github, exceeded, '本文')).toEqual({ kind: 'notified', url: 'comment-url' });
    expect(github.commentOnIssue).toHaveBeenCalledExactlyOnceWith(600, '本文');
    expect(github.createIssue).not.toHaveBeenCalled();
  });

  it.each([
    ['幅を超えない', { ok: true as const, sizes: { before: 10_000, after: 10_001 } }],
    ['量れなかった', { ok: false as const, reason: '取れなかった' }],
  ])('%sときは、何もしない', (_label, result) => {
    const github = fakeGithub([]);
    expect(notifyIssue(github, result, '')).toEqual({ kind: 'none' });
    expect(github.listOpenIssues).not.toHaveBeenCalled();
    expect(github.createIssue).not.toHaveBeenCalled();
  });

  it('開いた issue を調べられなければ、作らない', () => {
    const github = fakeGithub([]);
    github.listOpenIssues.mockImplementation(() => {
      throw new Error('503');
    });
    expect(notifyIssue(github, exceeded, '本文')).toEqual({ kind: 'failed' });
    expect(github.createIssue).not.toHaveBeenCalled();
  });
});

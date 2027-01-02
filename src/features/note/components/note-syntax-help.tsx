'use client';

import { Popover } from '@base-ui/react/popover';
import { CheckIcon } from '@phosphor-icons/react/dist/csr/Check';
import { CopySimpleIcon } from '@phosphor-icons/react/dist/csr/CopySimple';
import { useState } from 'react';
import { FOCUS_VISIBLE } from '@/shared/components/field';

/**
 * 本文の書き方の一覧（#575）。コピーのボタンまで指を移せるように、指すと出るツールチップ
 * でなく、押すと開く小窓にする。
 *
 * 書き方の決まりは src/shared/domain/markdown.ts が持つ。標準の Markdown の書式は、よく使うものだけを載せる
 */
type Rule = { code: string; note: string };

const IMAGE = '![説明](画像のURL)';

const GROUPS: { title: string; lead?: string; rules: Rule[] }[] = [
  {
    title: '画像',
    lead: '「画像を入れる」で入った行も、説明の終わりに書き足せば大きさが変わります',
    rules: [
      { code: IMAGE, note: '本文の幅まで' },
      { code: '![説明|small](画像のURL)', note: '小さく。本文の半分の幅' },
      { code: '![説明|medium](画像のURL)', note: '少し小さく。本文の 4 分の 3 の幅' },
      { code: '![説明|large](画像のURL)', note: '大きく。広い画面で本文の幅からはみ出す' },
      { code: `${IMAGE}\n*キャプション*`, note: '画像のすぐ下の行に書くと、画像の下に出る' },
    ],
  },
  {
    title: 'URL',
    lead: '前後に空行を入れ、URL だけを書きます',
    rules: [
      { code: 'https://x.com/ユーザー名/status/番号', note: 'X の投稿がそのまま出る' },
      { code: 'https://example.com/', note: '題と画像のカードになる。取れなければリンク' },
    ],
  },
  {
    title: '文字',
    rules: [
      { code: '## 見出し', note: '見出し。小さい見出しは ###' },
      { code: '**強調**', note: '太字' },
      { code: '*傍点*', note: '傍点' },
      { code: '[文字](https://example.com/)', note: 'リンク' },
      { code: '- 項目', note: '箇条書き。番号付きは 1.' },
      { code: '> 引用', note: '引用' },
      { code: '---', note: '区切り。前に空行を入れる' },
      { code: '```\nコード\n```', note: 'コード' },
    ],
  },
];

export const NoteSyntaxHelp = ({ embedNames = [] }: { embedNames?: readonly string[] }) => {
  const [copied, setCopied] = useState<{ code: string; isDone: boolean } | null>(null);
  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied({ code, isDone: true });
    } catch {
      setCopied({ code, isDone: false });
    }
  };
  const groups =
    embedNames.length === 0
      ? GROUPS
      : [
          ...GROUPS,
          {
            title: '部品',
            lead: '前後に空行を入れ、この記法だけを書きます',
            rules: embedNames.map((name) => ({ code: `::${name}`, note: '部品を差し込む' })),
          },
        ];

  return (
    <Popover.Root onOpenChange={(isOpen) => isOpen && setCopied(null)}>
      <Popover.Trigger
        className={`rounded-full px-3 py-1 text-dash-small font-medium text-dash-text ring-1 ring-dash-separator hover:bg-dash-text/5 ${FOCUS_VISIBLE}`}
      >
        書き方
      </Popover.Trigger>
      <Popover.Portal className="palette-dash">
        <Popover.Positioner sideOffset={6} align="start" collisionPadding={12} className="z-50">
          <Popover.Popup className="flex max-h-[min(70dvh,var(--available-height))] w-[min(26rem,calc(100vw-24px))] flex-col gap-4 overflow-y-auto rounded-2xl bg-dash-surface p-4 text-dash-small text-dash-text shadow-lg ring-1 ring-dash-separator outline-none">
            <Popover.Title className="font-medium">本文の書き方</Popover.Title>
            {groups.map(({ title, lead, rules }) => (
              <section key={title} className="flex flex-col gap-1">
                <h3 className="text-dash-caption font-medium text-dash-text-secondary">{title}</h3>
                {lead && <p className="text-dash-caption text-dash-text-secondary">{lead}</p>}
                <ul className="flex flex-col">
                  {rules.map(({ code, note }) => {
                    const result = copied?.code === code ? copied : null;
                    return (
                      <li key={code} className="flex items-start gap-2 py-1.5">
                        <div className="min-w-0 flex-1">
                          <code className="font-mono text-dash-caption break-all whitespace-pre-wrap">
                            {code}
                          </code>
                          <p className="text-dash-caption text-dash-text-secondary">{note}</p>
                        </div>
                        <button
                          type="button"
                          aria-label={`${code} をコピー`}
                          onClick={() => void copy(code)}
                          className={`flex min-h-8 shrink-0 items-center gap-1 rounded-full px-2 text-dash-caption text-dash-text-secondary hover:bg-dash-text/5 hover:text-dash-text ${FOCUS_VISIBLE}`}
                        >
                          {result?.isDone ? (
                            <CheckIcon size={14} aria-hidden />
                          ) : (
                            <CopySimpleIcon size={14} aria-hidden />
                          )}
                          {result === null ? 'コピー' : result.isDone ? 'コピー済み' : '失敗'}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
            <p role="status" className="sr-only">
              {copied && (copied.isDone ? 'コピーしました' : 'コピーできませんでした')}
            </p>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
};

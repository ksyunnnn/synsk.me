'use client';

import { useState } from 'react';
import { TextLink } from '@/shared/components/text-link';

export type LinkedProject = { uid: string; title: string; href: string };

/** 押せる範囲は 44pt にし、見た目の輪は文字に合わせて小さく保つ（HIG Accessibility） */
const BUTTON =
  'group -my-2 inline-flex min-h-11 shrink-0 items-center rounded-full px-1 outline-none';
/** 「外す」と「元に戻す」を同じ幅にし、入れ替わっても題の折り返しを変えない */
const PILL =
  'min-w-[5.5em] rounded-full px-3 py-1 text-center ring-1 ring-dash-separator group-hover:bg-dash-text/5 group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-dash-focus';

/**
 * スキルのフォームの、つながる実績の欄。ほかの項目と同じく「保存する」で書き込む（#403 の明文化）。
 * 外した行はその場に残して取り消し線を引き、同じボタンを「元に戻す」に変える。押したボタンは
 * 同じ要素のままなので、フォーカスも画面の位置も動かない（HIG Undo and redo）。外す実績の uid は
 * `,` でつないで隠れた値で送り、直しかけとしても残る
 */
export const LinkedProjectsField = ({
  name,
  projects,
  defaultValue,
  timeline,
}: {
  name: string;
  projects: LinkedProject[];
  /** 外す実績の uid を `,` でつないだ値。直しかけから開き直したときに使う */
  defaultValue: string;
  /** 実績の画面で時系列に見るリンク */
  timeline: string;
}) => {
  const [removed, setRemoved] = useState<ReadonlySet<string>>(
    () => new Set(defaultValue.split(',').filter((uid) => projects.some((p) => p.uid === uid))),
  );
  const toggle = (uid: string) =>
    setRemoved((prev) => {
      const next = new Set(prev);
      if (next.has(uid)) next.delete(uid);
      else next.add(uid);
      return next;
    });

  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="mb-4 font-bold">つながる実績 {projects.length - removed.size} 件</legend>
      <input type="hidden" name={name} value={[...removed].join(',')} />
      {projects.length === 0 ? (
        <p className="text-dash-small text-dash-text-secondary">なし</p>
      ) : (
        <ul className="flex flex-col text-dash-small">
          {projects.map((project) => {
            const isRemoved = removed.has(project.uid);
            return (
              <li
                key={project.uid}
                className="flex items-center justify-between gap-3 border-t border-dash-separator/60 py-2 first:border-t-0"
              >
                {isRemoved ? (
                  <span className="min-w-0 text-dash-text-secondary">
                    <s>{project.title}</s>
                    <span className="sr-only">（保存すると外れます）</span>
                  </span>
                ) : (
                  <TextLink href={project.href} className="min-w-0">
                    {project.title}
                  </TextLink>
                )}
                <button
                  type="button"
                  className={BUTTON}
                  aria-label={`「${project.title}」${isRemoved ? 'を元に戻す' : 'を外す'}`}
                  onClick={() => toggle(project.uid)}
                >
                  <span className={PILL}>{isRemoved ? '元に戻す' : '外す'}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <p className="text-dash-small">
        <TextLink href={timeline}>実績の画面で時系列に見る</TextLink>
      </p>
    </fieldset>
  );
};

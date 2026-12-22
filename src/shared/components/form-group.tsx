import type { ReactNode } from 'react';

/**
 * フォームの項目のまとまり。見出しで区切り、まとまりの中の項目を縦に並べる。階層は配置と
 * まとまりで表す（WWDC25 Get to know the new design system）。
 *
 * 見出しは項目の名前（`text-dash-small font-medium`）より一段強くし、まとまりの上に余白を取る。
 * 線や面では区切らない。入力欄が地を持ち、面で囲むと地の上に地が重なる。PRINCIPLES の
 * 「余白 over 密度」「息づき over 装飾」に沿い、余白と文字の強さで区切る
 */
export const FormGroup = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="flex flex-col gap-4 pt-8">
    <h3 className="text-dash-body font-semibold">{title}</h3>
    {children}
  </section>
);

/** オンとオフの設定を 1 つの面に並べる。行の間に線を引く */
export const SettingsGroup = ({ children }: { children: ReactNode }) => (
  <div className="divide-y divide-dash-separator rounded-2xl bg-dash-surface-secondary/50 px-4">
    {children}
  </div>
);

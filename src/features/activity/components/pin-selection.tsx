'use client';

import { Switch } from '@base-ui/react/switch';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { SubmitButton } from '@/shared/components/submit-button';

/**
 * ピン留めの選択（#418 の明文化の「3. アクションとインタラクション」）。Switch を切り替えても保存せず、
 * 選んだだけの状態を持つ。「反映する」で、選んだ変更をまとめて送る。意図しない公開を防ぐため、
 * 選ぶことと反映することを分ける
 */

type Selection = {
  /** 行の鍵ごとの、反映していない選択。保存した値と同じなら持たない */
  pending: Map<string, boolean>;
  toggle: (key: string, saved: boolean, next: boolean) => void;
  clear: () => void;
};

const SelectionContext = createContext<Selection | null>(null);

const useSelection = () => {
  const selection = useContext(SelectionContext);
  if (!selection) throw new Error('PinSelection の中で使う');
  return selection;
};

export const PinSelection = ({ children }: { children: ReactNode }) => {
  const [pending, setPending] = useState(() => new Map<string, boolean>());
  const toggle = (key: string, saved: boolean, next: boolean) =>
    setPending((current) => {
      const updated = new Map(current);
      if (next === saved) updated.delete(key);
      else updated.set(key, next);
      return updated;
    });
  return (
    <SelectionContext.Provider value={{ pending, toggle, clear: () => setPending(new Map()) }}>
      {children}
    </SelectionContext.Provider>
  );
};

/** 1 行のピン留めの Switch。反映していない選択には印を出す */
export const PinSwitch = ({
  pinKey,
  saved,
  label,
}: {
  pinKey: string;
  saved: boolean;
  /** 読み上げの名前。行の題 */
  label: string;
}) => {
  const { pending, toggle } = useSelection();
  const checked = pending.get(pinKey) ?? saved;
  const changed = pending.has(pinKey);
  return (
    // 行全体を覆うリンクより上に置き、Switch を押しても行を選ばない
    <span className="relative z-10 inline-flex items-center gap-2">
      <Switch.Root
        checked={checked}
        onCheckedChange={(next) => toggle(pinKey, saved, next)}
        aria-label={`${label}をピン留めする`}
        className="relative inline-flex h-6 w-10 shrink-0 rounded-full bg-foreground/15 p-0.5 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[checked]:bg-tint motion-reduce:transition-none"
      >
        <Switch.Thumb className="size-5 rounded-full bg-background shadow-sm transition-transform duration-200 data-[checked]:translate-x-4 motion-reduce:transition-none" />
      </Switch.Root>
      <span className={changed ? 'text-caption text-tint' : 'sr-only'}>
        {changed ? '未反映' : ''}
      </span>
    </span>
  );
};

/**
 * ツールバーの主な操作。反映していない選択の件数を出し、無ければ押せない。`back` は送った時点の
 * 一覧の検索の値で、反映した後に同じ一覧へ戻る
 */
export const PinReflectForm = ({
  action,
  back,
}: {
  action: (formData: FormData) => Promise<void>;
  back: string;
}) => {
  const { pending, clear } = useSelection();
  return (
    // 反映すると同じ一覧へ戻る。保存した値が変わると、画面が `PinSelection` を作り直し、選択を消す
    <form action={action} className="flex items-center gap-2">
      <input type="hidden" name="return" value={back} />
      {[...pending].map(([key, value]) => (
        <input key={key} type="hidden" name={`pin:${key}`} value={value ? '1' : '0'} />
      ))}
      {pending.size > 0 && (
        <button
          type="button"
          onClick={clear}
          className="rounded-full px-3 py-1.5 text-small text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          選び直す
        </button>
      )}
      {pending.size === 0 ? (
        <button
          type="button"
          disabled
          className="rounded-full bg-foreground/10 px-4 py-1.5 text-small font-medium text-muted-foreground"
        >
          反映する
        </button>
      ) : (
        <SubmitButton className="rounded-full bg-tint px-4 py-1.5 text-small font-medium text-tint-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          反映する（{pending.size} 件）
        </SubmitButton>
      )}
    </form>
  );
};

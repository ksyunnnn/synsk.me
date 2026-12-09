'use client';

import { Dialog } from '@base-ui/react/dialog';
import { Switch } from '@base-ui/react/switch';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { SubmitButton } from '@/shared/components/submit-button';

/**
 * トップに表示する行の切り替え（#418 の要件 R1〜R4）。Switch を切り替えても保存せず、今回の変更として
 * 持つ。変更は一覧の下のバーに件数を出し（R3）、確認のダイアログで今回の変更だけを並べてから反映する
 * （R4）。意図しない公開を防ぐため、切り替えることと反映することを分ける
 */

/** 確認のダイアログに並べる、行の見分けに要る値 */
export type FeaturedRowSummary = { key: string; title: string; meta: string; saved: boolean };

type Selection = {
  /** 行の鍵ごとの、反映していない値。反映済みの値と同じなら持たない */
  pending: Map<string, boolean>;
  toggle: (key: string, saved: boolean, next: boolean) => void;
  clear: () => void;
  rows: Map<string, FeaturedRowSummary>;
  featuredCount: number;
};

const SelectionContext = createContext<Selection | null>(null);

const useSelection = () => {
  const selection = useContext(SelectionContext);
  if (!selection) throw new Error('FeaturedSelection の中で使う');
  return selection;
};

export const FeaturedSelection = ({
  rows,
  featuredCount,
  children,
}: {
  rows: FeaturedRowSummary[];
  /** 反映済みで、トップに表示している行の件数 */
  featuredCount: number;
  children: ReactNode;
}) => {
  const [pending, setPending] = useState(() => new Map<string, boolean>());
  const toggle = (key: string, saved: boolean, next: boolean) =>
    setPending((current) => {
      const updated = new Map(current);
      if (next === saved) updated.delete(key);
      else updated.set(key, next);
      return updated;
    });
  return (
    <SelectionContext.Provider
      value={{
        pending,
        toggle,
        clear: () => setPending(new Map()),
        rows: new Map(rows.map((row) => [row.key, row])),
        featuredCount,
      }}
    >
      {children}
    </SelectionContext.Provider>
  );
};

/**
 * 1 行の Switch。反映していない値には、直しかけの印（`DraftMark`）と同じ見た目の印を出す
 */
export const FeaturedSwitch = ({
  rowKey,
  saved,
  label,
}: {
  rowKey: string;
  saved: boolean;
  /** 読み上げの名前。行の題 */
  label: string;
}) => {
  const { pending, toggle } = useSelection();
  const checked = pending.get(rowKey) ?? saved;
  // 反映済みの値と同じになった行（別のタブで先に反映したときなど）には、印を出さない
  const changed = checked !== saved;
  return (
    <span className="inline-flex items-center gap-2">
      <Switch.Root
        checked={checked}
        onCheckedChange={(next) => toggle(rowKey, saved, next)}
        aria-label={`${label}をトップに表示する`}
        className="relative inline-flex h-6 w-10 shrink-0 rounded-full bg-foreground/15 p-0.5 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[checked]:bg-tint motion-reduce:transition-none"
      >
        <Switch.Thumb className="size-5 rounded-full bg-background shadow-sm transition-transform duration-200 data-[checked]:translate-x-4 motion-reduce:transition-none" />
      </Switch.Root>
      {/* 印の幅は常に取り、切り替えても列の幅を動かさない */}
      <span
        aria-hidden={!changed}
        className={`inline-flex items-center gap-1 text-caption font-medium text-tint ${changed ? '' : 'invisible'}`}
      >
        <span aria-hidden className="size-1.5 rounded-full bg-tint" />
        未反映
      </span>
    </span>
  );
};

const BUTTON =
  'rounded-full px-4 py-1.5 text-small font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

const ChangeList = ({ label, rows }: { label: string; rows: FeaturedRowSummary[] }) =>
  rows.length === 0 ? null : (
    <section className="flex flex-col">
      <h3 className="pb-1 text-caption font-medium text-muted-foreground">
        {label} {rows.length} 件
      </h3>
      <ul>
        {rows.map((row) => (
          <li key={row.key} className="border-t border-border/60 py-2">
            <span className="block text-small font-medium">{row.title}</span>
            <span className="block text-caption text-muted-foreground">{row.meta}</span>
          </li>
        ))}
      </ul>
    </section>
  );

/**
 * 今回の変更のバー（R3）と、確認のダイアログ（R4、HIG Modality）。変更が無いときは出さない。
 * バーは操作の層なのでガラスにする。`back` は送った時点の一覧の検索の値で、反映した後に同じ一覧へ戻る
 */
export const FeaturedChangeBar = ({
  action,
  back,
}: {
  action: (formData: FormData) => Promise<void>;
  back: string;
}) => {
  const { pending, clear, rows, featuredCount } = useSelection();
  // 件数・ダイアログ・送る値を、同じ一覧から作る。一覧から消えた行と、反映済みの値と同じになった行
  // （別のタブで先に反映したときなど）は、今回の変更に数えず、送らない
  const changed = [...pending].flatMap(([key, next]) => {
    const row = rows.get(key);
    return row && row.saved !== next ? [{ row, next }] : [];
  });
  if (changed.length === 0) return null;
  const added = changed.filter((change) => change.next).map((change) => change.row);
  const removed = changed.filter((change) => !change.next).map((change) => change.row);
  const after = featuredCount + added.length - removed.length;
  return (
    <div className="glass sticky bottom-4 z-10 mx-2 mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[28px] py-1.5 pr-1.5 pl-5">
      <p aria-live="polite" className="text-small">
        <span className="font-medium">変更 {changed.length} 件</span>
        <span className="ml-2 text-muted-foreground">
          足す {added.length}・外す {removed.length}
        </span>
      </p>
      <div className="ml-auto flex items-center gap-2">
        <button type="button" onClick={clear} className={`${BUTTON} text-muted-foreground`}>
          変更を取り消す
        </button>
        <Dialog.Root>
          <Dialog.Trigger className={`${BUTTON} bg-tint text-tint-foreground`}>
            確認する
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Backdrop className="fixed inset-0 z-50 bg-foreground/20" />
            <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[32rem] max-w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-y-auto rounded-2xl bg-background p-6 shadow-lg ring-1 ring-border outline-none">
              <Dialog.Title className="font-semibold">変更を確認する</Dialog.Title>
              <ChangeList label="トップに足す" rows={added} />
              <ChangeList label="トップから外す" rows={removed} />
              <Dialog.Description className="text-small text-muted-foreground">
                {after === featuredCount
                  ? `反映すると、トップに表示する行は ${after} 件のままです。`
                  : `反映すると、トップに表示する行は ${featuredCount} 件から ${after} 件になります。`}
              </Dialog.Description>
              {/* 反映すると同じ一覧へ戻る。画面が反映の印で `FeaturedSelection` を作り直し、変更を消す */}
              <form action={action} className="flex justify-end gap-2">
                <input type="hidden" name="return" value={back} />
                {changed.map(({ row, next }) => (
                  <input
                    key={row.key}
                    type="hidden"
                    name={`featured:${row.key}`}
                    value={next ? '1' : '0'}
                  />
                ))}
                <Dialog.Close className={`${BUTTON} bg-foreground/6`}>戻る</Dialog.Close>
                <SubmitButton className={`${BUTTON} bg-tint text-tint-foreground`}>
                  反映する
                </SubmitButton>
              </form>
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
      </div>
    </div>
  );
};

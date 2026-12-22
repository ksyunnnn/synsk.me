'use client';

import { Combobox } from '@base-ui/react/combobox';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * 選んだ値だけをトークンで出し、文字を打つと候補が出る欄（HIG Token fields、Entering data の
 * 「When possible, offer choices instead of requiring text entry」）。操作とキーボードは Base UI の
 * Combobox（`multiple`）に任せる（https://base-ui.com/react/components/combobox）。
 *
 * 送る値は、Combobox の `name` を使わず、隠れた入力をこの部品が描く。サーバーが描いた HTML にも
 * 初めの値が入り、送る値の形（値ごとに 1 つ・改行でつなぐ）を呼び手が選べるようにするため。
 * 隠れた入力の値を書き換えても input のイベントは出ないので、選んだ値が変わったら input のイベントを
 * 出し、フォームの直しかけの読み取り（`useDraft` の `bind`）に知らせる。
 *
 * 候補が `group` を持てば、まとまりごとに見出しを付けて出す。打った文字での絞り込みは、まとまりの
 * 中で働く（https://base-ui.com/react/components/combobox#grouped ）。まとまりは、候補に初めて出た順に
 * 並べる。`allowCustom` で打った名前を足す候補は、まとまりの後に「候補にない名前」として出す。候補に合う名前があれば、そちらを先に選ぶ
 *
 * 使い手は実績と写した実績の「使ったスキル」（元と写しで形をそろえる、#366 の明文化）
 */

type Option = { value: string; label: string; group?: string };
/** 候補にない名前を足すための、打った文字そのものの候補 */
type Item = Option & { created?: boolean };

type OptionGroup = { value: string; items: Item[] };

/** 打った名前を足す候補のまとまりの見出し */
const CREATED_GROUP = '候補にない名前';

/** 候補を、`group` ごとのまとまりにする。どの候補も `group` を持たなければ null */
const groupsOf = (options: Option[]): OptionGroup[] | null => {
  if (!options.some((option) => option.group !== undefined)) return null;
  const byLabel = new Map<string, Option[]>();
  for (const option of options) {
    const label = option.group ?? '';
    byLabel.set(label, [...(byLabel.get(label) ?? []), option]);
  }
  return [...byLabel].map(([value, items]) => ({ value, items }));
};

const renderItem = (item: Item) => (
  <Combobox.Item
    key={item.created ? `created:${item.value}` : item.value}
    value={item}
    className="flex cursor-default items-center gap-2 rounded-xl px-3 py-1.5 outline-none data-[highlighted]:bg-dash-accent data-[highlighted]:text-dash-on-accent"
  >
    <span aria-hidden className="w-3">
      <Combobox.ItemIndicator>✓</Combobox.ItemIndicator>
    </span>
    {item.created ? `「${item.label}」を足す` : item.label}
  </Combobox.Item>
);

export const TokenField = ({
  name,
  label,
  hint,
  error,
  options,
  defaultValue,
  serialize,
  allowCustom = false,
  empty,
  disabled = false,
  onValuesChange,
}: {
  name: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  /** 候補 */
  options: Option[];
  /** 初めに選んでいる値 */
  defaultValue: string[];
  /** `each` は値ごとに同じ名前の入力を 1 つ、`lines` は改行でつないだ 1 つの入力で送る */
  serialize: 'each' | 'lines';
  /** 候補にない値も足せるか。足した値は、打った文字がそのまま値と名前になる */
  allowCustom?: boolean;
  /** 打った文字に合う候補が無いときの文 */
  empty: string;
  /**
   * 選べなくする。その間はトークンを出さず、値も送らない。選んだ値は覚えておき、選べるように
   * 戻ったら出す
   */
  disabled?: boolean;
  /** 選んだ値が変わったときに、選んでいる値のすべてを受け取る */
  onValuesChange?: (values: string[]) => void;
}) => {
  const id = useId();
  const anchorRef = useRef<HTMLDivElement>(null);
  const hiddenRef = useRef<HTMLSpanElement>(null);
  const [selected, setSelected] = useState<Option[]>(() =>
    defaultValue.map(
      (value) => options.find((option) => option.value === value) ?? { value, label: value },
    ),
  );
  const [query, setQuery] = useState('');

  const changed = useRef(false);
  useEffect(() => {
    if (!changed.current) return;
    changed.current = false;
    hiddenRef.current?.dispatchEvent(new Event('input', { bubbles: true }));
  }, [selected]);

  const shown = disabled ? [] : selected;

  const typed = query.trim();
  const canCreate =
    allowCustom &&
    typed !== '' &&
    !options.some((option) => option.label === typed) &&
    !selected.some((option) => option.value === typed);
  const items: Item[] = canCreate
    ? [...options, { value: typed, label: typed, created: true }]
    : options;
  const optionGroups = groupsOf(options);
  const groups =
    optionGroups && canCreate
      ? [...optionGroups, { value: CREATED_GROUP, items: [items.at(-1) as Item] }]
      : optionGroups;

  const describedBy =
    [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(' ') ||
    undefined;

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={`${id}-input`} className="text-dash-small font-medium">
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-dash-text-secondary">
          {hint}
        </p>
      )}
      <Combobox.Root
        items={groups ?? items}
        multiple
        disabled={disabled}
        value={shown}
        onValueChange={(next: Item[]) => {
          changed.current = true;
          setSelected(next.map(({ value, label }) => ({ value, label })));
          onValuesChange?.(next.map(({ value }) => value));
          setQuery('');
        }}
        inputValue={query}
        onInputValueChange={setQuery}
        isItemEqualToValue={(item: Option, value: Option) => item.value === value.value}
        itemToStringLabel={(item: Option) => item.label}
        autoHighlight
      >
        <Combobox.Chips
          ref={anchorRef}
          className={cn(
            'flex flex-wrap items-center gap-1.5 rounded-xl border border-transparent bg-dash-surface-secondary px-2 py-1.5 transition-colors focus-within:border-dash-separator focus-within:bg-dash-surface motion-reduce:transition-none',
            error && 'border-dash-danger',
            disabled && 'opacity-50',
          )}
        >
          <Combobox.Value>
            {(value: Option[]) => (
              <>
                {value.map((item) => (
                  <Combobox.Chip
                    key={item.value}
                    aria-label={item.label}
                    className="flex items-center gap-1 rounded-full bg-dash-surface py-0.5 pr-1 pl-3 text-dash-small shadow-sm outline-none data-[highlighted]:outline-2 data-[highlighted]:outline-dash-focus"
                  >
                    {item.label}
                    <Combobox.ChipRemove
                      aria-label={`${item.label}を外す`}
                      className="flex size-5 items-center justify-center rounded-full text-dash-text-secondary hover:bg-dash-text/5"
                    >
                      <span aria-hidden>×</span>
                    </Combobox.ChipRemove>
                  </Combobox.Chip>
                ))}
                <Combobox.Input
                  id={`${id}-input`}
                  aria-describedby={describedBy}
                  aria-invalid={error ? true : undefined}
                  placeholder={
                    value.length === 0 && !disabled ? '名前を打つと候補が出ます' : undefined
                  }
                  className="min-w-24 flex-1 bg-transparent px-1 py-0.5 outline-none"
                />
              </>
            )}
          </Combobox.Value>
        </Combobox.Chips>
        <Combobox.Portal className="palette-dash">
          <Combobox.Positioner anchor={anchorRef} sideOffset={6} align="start" className="z-50">
            {/* 半分の高さのガラスのシートの上にも出るので、ガラスにせず塗りにする（glass on glass を避ける） */}
            <Combobox.Popup className="max-h-[min(60dvh,var(--available-height))] w-[var(--anchor-width)] overflow-y-auto rounded-2xl border border-dash-separator bg-dash-surface p-1.5 text-dash-small outline-none">
              <Combobox.Empty className="px-3 py-1.5 text-dash-text-secondary empty:hidden">
                {empty}
              </Combobox.Empty>
              <Combobox.List>
                {groups
                  ? (group: OptionGroup) => (
                      <Combobox.Group key={group.value} items={group.items}>
                        <Combobox.GroupLabel className="sticky -top-1.5 z-10 bg-dash-surface px-3 pt-2 pb-1 text-dash-caption font-medium text-dash-text-secondary">
                          {group.value}
                        </Combobox.GroupLabel>
                        <Combobox.Collection>{renderItem}</Combobox.Collection>
                      </Combobox.Group>
                    )
                  : renderItem}
              </Combobox.List>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
      {/* 送る値。サーバーが描いた HTML にも入り、JavaScript が動く前に送っても初めの値が届く */}
      <span ref={hiddenRef} hidden>
        {serialize === 'each' ? (
          shown.map((option) => (
            <input key={option.value} type="hidden" name={name} value={option.value} />
          ))
        ) : (
          <input type="hidden" name={name} value={shown.map((o) => o.value).join('\n')} />
        )}
      </span>
      {error && (
        <p id={`${id}-error`} className="text-sm text-dash-danger">
          {error}
        </p>
      )}
    </div>
  );
};

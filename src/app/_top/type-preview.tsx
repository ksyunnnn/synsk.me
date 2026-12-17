'use client';

// 書体の案を比べるための一時的な切り替え（#410、あとで消す）。?type=<id> で、トップの書体を差し替える。
// 案は public/_type/types.json。部品のコードには触れず、書体のクラスと属性を狙う CSS を足すだけにする
import { useEffect, useState } from 'react';
import { notoSansJp, sourceSans } from '@/lib/fonts';

type Slot = {
  family: string;
  weight?: number;
  titleWeight?: number;
  phraseWeight?: number;
  stretch?: string;
  generic: string;
};
type TypeSet = { id: string; name: string; kind: string; slots: Record<string, Slot> };

const stack = (slot: Slot, ja?: Slot) =>
  [`"${slot.family}"`, ...(ja && ja.family !== slot.family ? [`"${ja.family}"`] : []), slot.generic].join(', ');

const decl = (slot: Slot, ja?: Slot, weight = slot.weight) =>
  `font-family: ${stack(slot, ja)} !important; font-weight: ${weight} !important;${slot.stretch ? ` font-stretch: ${slot.stretch} !important;` : ''}`;

const cssUrl = (t: TypeSet) => {
  const specs = new Map<string, Set<number> | 'stretch'>();
  Object.values(t.slots).forEach((v) => {
    if (v.stretch) return specs.set(v.family, 'stretch');
    const set = specs.get(v.family);
    const weights = set instanceof Set ? set : new Set<number>();
    [v.weight, v.titleWeight, v.phraseWeight].forEach((w) => w && weights.add(w));
    specs.set(v.family, weights);
  });
  const families = [...specs].map(([family, w]) => {
    const name = family.replaceAll(' ', '+');
    return w === 'stretch'
      ? `family=${name}:wdth,wght@62..125,100..900`
      : `family=${name}:wght@${[...w].sort((a, b) => a - b).join(';')}`;
  });
  return `https://fonts.googleapis.com/css2?${families.join('&')}&display=swap`;
};

const rulesOf = (t: TypeSet, now: TypeSet) => {
  const { ja, en, accent, site, nav, name, year } = t.slots;
  const baseJa = ja ?? now.slots.ja;
  const ja0 = `.${notoSansJp.className}`;
  const en0 = `.${sourceSans.className}`;
  const recent = 'section[aria-label="直近のアクティビティ"]';
  return [
    ja && `${ja0} { ${decl(ja)} }`,
    en && `${en0} { font-family: ${stack(en, baseJa)} !important;${en.stretch ? ` font-stretch: ${en.stretch} !important;` : ''} }`,
    en && `${en0}:not(.font-bold) { font-weight: ${en.weight} !important; }`,
    site && `p[class*="top-nav-left"] { ${decl(site, baseJa)} }`,
    nav && `nav[aria-label="ページ"] { ${decl(nav, baseJa)} }`,
    name && `[aria-label="小橋俊介"] ${en0} { ${decl(name, baseJa)} }`,
    year && `${en0}[class*="text-[112px]"] { ${decl(year, baseJa)} }`,
    accent && `${recent} { font-family: ${stack(accent)} !important; }`,
    accent && `${recent} .font-semibold { font-weight: ${accent.titleWeight} !important; }`,
    accent && `${recent} .font-normal { font-weight: ${accent.phraseWeight} !important; }`,
  ]
    .filter(Boolean)
    .join('\n');
};

export const TypePreview = () => {
  const [list, setList] = useState<TypeSet[]>([]);
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    // 選んだ案は、タブの間だけ覚える
    const id = new URLSearchParams(location.search).get('type') ?? sessionStorage.getItem('type');
    if (id) sessionStorage.setItem('type', id);
    fetch('/_type/types.json')
      .then((response) => response.json() as Promise<TypeSet[]>)
      .then((types) => {
        setCurrent(id);
        setList(types);
        const t = types.find((x) => x.id === id);
        const now = types.find((x) => x.id === 'now');
        if (!t || !now || t.id === 'now') return;
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = cssUrl(t);
        document.head.appendChild(link);
        const style = document.createElement('style');
        style.textContent = rulesOf(t, now);
        document.head.appendChild(style);
      });
  }, []);

  if (list.length === 0) return null;
  return (
    <div className="fixed bottom-[16px] left-[16px] z-50 flex items-center gap-[8px] rounded-[6px] bg-black/75 px-[10px] py-[6px] font-sans text-[12px] text-white">
      <a href="/_type/index.html" className="underline">
        一覧
      </a>
      <select
        value={current ?? 'now'}
        onChange={(event) => {
          location.search = `?type=${event.target.value}`;
        }}
        className="bg-transparent"
      >
        {list.map((t) => (
          <option key={t.id} value={t.id} className="text-black">
            {t.name}
          </option>
        ))}
      </select>
    </div>
  );
};

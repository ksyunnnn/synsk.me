'use client';

// 色の案を比べるための一時的な切り替え（#410、コミットしない）。?palette=<id> で、トップの色の変数を差し替える
import { useEffect, useState } from 'react';

type Palette = { id: string; name: string; colors: Record<string, string> };

const VARS: Record<string, string> = {
  ground: '--mineral-dust',
  'ground-deep': '--pressed-dust',
  ink: '--carbon-ink',
  'ink-soft': '--soft-carbon',
  line: '--tool-grey',
  accent: '--deep-petrol',
  error: '--oxide-red',
};

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const f = (v: number) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};

export const PalettePreview = () => {
  const [list, setList] = useState<Palette[]>([]);
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    // 選んだ組み合わせは、タブの間だけ覚え、カードを押した先の詳細ページにも当てる
    const id = new URLSearchParams(location.search).get('palette') ?? sessionStorage.getItem('palette');
    if (id) sessionStorage.setItem('palette', id);
    setCurrent(id);
    fetch('/_palettes/palettes.json')
      .then((response) => response.json() as Promise<Palette[]>)
      .then((palettes: Palette[]) => {
        setList(palettes);
        const palette = palettes.find((p) => p.id === id);
        if (!palette) return;
        const root = document.querySelector<HTMLElement>('[style*="--mineral-dust"]');
        Object.entries(VARS).forEach(([role, name]) => root?.style.setProperty(name, palette.colors[role]));
        // 端を越えた所の下地は、地と文字のうち暗いほう
        const { ground, ink } = palette.colors;
        const base = luminance(ground) < luminance(ink) ? ground : ink;
        document.documentElement.style.backgroundColor = base;
        document.body.style.backgroundColor = base;
        // 詳細ページへ広がる窓の地（detail-transition.css は値で書いている）
        const style = document.createElement('style');
        style.textContent = `::view-transition-image-pair(vt-window) { background-color: ${ground} !important; }`;
        document.head.appendChild(style);
      });
  }, []);

  if (list.length === 0) return null;
  return (
    <div className="fixed bottom-[16px] left-[16px] z-50 flex items-center gap-[8px] rounded-[6px] bg-black/75 px-[10px] py-[6px] text-[12px] text-white">
      <a href="/_palettes/index.html" className="underline">
        一覧
      </a>
      <select
        value={current ?? 'now'}
        onChange={(event) => {
          location.search = `?palette=${event.target.value}`;
        }}
        className="bg-transparent"
      >
        {list.map((p) => (
          <option key={p.id} value={p.id} className="text-black">
            {p.name}
          </option>
        ))}
      </select>
    </div>
  );
};

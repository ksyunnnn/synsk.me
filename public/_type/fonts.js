// 書体の案を比べるための一時的な部品（#410）。一覧のページ（index.html）とトップの切り替え（src/app/_top/type-preview.tsx）が使う

// 部分だけの案で空いている役割は、今のトップの値で埋める。サイト名は全体の書体、年号は英字の書体の 300 を受け継いでいる
function resolveSlots(t, now) {
  const s = { ...now.slots, ...t.slots };
  if (!s.site) s.site = t.slots.ja ?? now.slots.ja;
  if (!s.year) s.year = { ...(t.slots.en ?? now.slots.en), weight: 300 };
  if (!t.slots.name && t.slots.en) s.name = { ...t.slots.en, weight: 700 };
  if (!s.nav) s.nav = s.en;
  return s;
}

// 英字の書体の後ろに全体の書体を続け、和文の字は全体の書体で出す
function fontStack(slot, ja) {
  const list = [`'${slot.family}'`];
  if (ja && ja.family !== slot.family) list.push(`'${ja.family}'`);
  list.push(slot.generic);
  return list.join(', ');
}

function cssUrl(list) {
  const fams = {};
  for (const t of list) {
    for (const v of Object.values(t.slots)) {
      const set = (fams[v.family] ??= { weights: new Set(), stretch: false });
      for (const k of ['weight', 'titleWeight', 'phraseWeight']) if (v[k]) set.weights.add(v[k]);
      if (v.stretch) set.stretch = true;
    }
  }
  const specs = Object.entries(fams).map(([family, { weights, stretch }]) => {
    const name = family.replaceAll(' ', '+');
    if (stretch) return `family=${name}:wdth,wght@62..125,100..900`;
    return `family=${name}:wght@${[...weights].sort((a, b) => a - b).join(';')}`;
  });
  return `https://fonts.googleapis.com/css2?${specs.join('&')}&display=swap`;
}

function loadFonts(list) {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = cssUrl(list);
  document.head.appendChild(link);
}

/** Lighthouse の報告書から値を取り出し、土台のコミットとの差を表にする。通信をしない。 */

/**
 * @typedef {{ categories: Record<string, { score: number | null }>, audits: Record<string, any> }} Report
 * @typedef {{ sha: string, pages: Record<string, Record<string, number>> }} Measurement 画面のパスごとの値
 */

/** @param {string} id @returns {(report: Report) => number} */
const score = (id) => (report) => Math.round((report.categories[id]?.score ?? Number.NaN) * 100);

/** @param {string} id @returns {(report: Report) => number} */
const audit = (id) => (report) => report.audits[id]?.numericValue ?? Number.NaN;

/** @param {string} type @param {'resourceSize' | 'transferSize'} key @returns {(report: Report) => number} */
const kilobytes = (type, key) => (report) => {
  /** @type {any[]} */
  const items = report.audits['network-requests']?.details?.items ?? [];
  const sizes = items.filter((item) => item.resourceType === type).map((item) => item[key]);
  // 1 つも読み込んでいなければ、量れていない
  return sizes.length > 0 ? sizes.reduce((sum, size) => sum + size, 0) / 1000 : Number.NaN;
};

/**
 * 測る値。`digits` は小数の桁数。`changeFrom` は、土台の値から、変化とみなす差の下限を出す。無い値は
 * 揺れるか、ほかの値と重なるため、差を「すべての値」にだけ出す。
 *
 * HTML は圧縮前の大きさで比べる。圧縮後は、React のデータの区切り方が要求ごとに変わって揺れる。
 *
 * @type {{ label: string, unit: string, digits: number, read: (report: Report) => number, changeFrom?: (before: number) => number }[]}
 */
const ROWS = [
  {
    label: 'HTML（圧縮前）',
    unit: ' KB',
    digits: 1,
    read: kilobytes('Document', 'resourceSize'),
    changeFrom: () => 1,
  },
  {
    label: 'JS（圧縮後）',
    unit: ' KB',
    digits: 1,
    read: kilobytes('Script', 'transferSize'),
    changeFrom: () => 1,
  },
  {
    label: 'LCP',
    unit: ' ms',
    digits: 0,
    read: audit('largest-contentful-paint'),
    changeFrom: (before) => before * 0.1,
  },
  { label: 'FCP', unit: ' ms', digits: 0, read: audit('first-contentful-paint') },
  { label: 'TBT', unit: ' ms', digits: 0, read: audit('total-blocking-time') },
  { label: 'CLS', unit: '', digits: 3, read: audit('cumulative-layout-shift') },
  { label: 'Performance', unit: '', digits: 0, read: score('performance') },
  {
    label: 'Accessibility',
    unit: '',
    digits: 0,
    read: score('accessibility'),
    changeFrom: () => 1,
  },
  {
    label: 'Best Practices',
    unit: '',
    digits: 0,
    read: score('best-practices'),
    changeFrom: () => 1,
  },
  { label: 'SEO', unit: '', digits: 0, read: score('seo'), changeFrom: () => 1 },
];

/** 開かずに見える表に出す値 */
const SUMMARY_ROWS = ROWS.slice(0, 3);

/** @type {Record<string, string>} パスの先頭と、画面の名前 */
const PAGE_NAMES = { '/notes/': 'note の詳細', '/projects/': '実績の詳細' };

/** @param {string} path */
const pageName = (path) =>
  path === '/'
    ? 'トップ'
    : (Object.entries(PAGE_NAMES).find(([prefix]) => path.startsWith(prefix))?.[1] ?? path);

/**
 * 値が 1 つでも欠けた報告書は、測れなかったものとして投げる。
 *
 * @param {Report} report
 * @returns {Record<string, number>}
 */
export function readValues(report) {
  return Object.fromEntries(
    ROWS.map(({ label, digits, read }) => {
      const value = read(report);
      if (!Number.isFinite(value)) throw new Error(`${label} の値がない`);
      return [label, Number(value.toFixed(digits))];
    }),
  );
}

/**
 * 1 つの値を、土台との差と合わせて文字にする。
 *
 * @param {typeof ROWS[number]} row
 * @param {number} value
 * @param {number | undefined} before 土台の値は、値や画面を足す前に保存されたものかもしれない
 */
const compare = ({ unit, digits, changeFrom }, value, before) => {
  /** @param {number} number */
  const format = (number) => `${number.toLocaleString('en-US')}${unit}`;
  const diff = before === undefined ? 0 : Number((value - before).toFixed(digits));
  return {
    value: format(value),
    diff: diff === 0 ? '' : `${diff > 0 ? '+' : ''}${format(diff)}`,
    isChanged:
      before !== undefined &&
      diff !== 0 &&
      changeFrom !== undefined &&
      Math.abs(diff) >= changeFrom(before),
  };
};

/** @param {string[]} cells */
const line = (cells) => `| ${cells.join(' | ')} |`;

/**
 * 結論を先頭の 1 行に、主な値を画面ごとに 1 行の表に、残りを折りたたみに書く。
 *
 * @param {{ current: Measurement | null, base: Measurement | null, runUrl: string }} input
 * @returns {string}
 */
export function buildComment({ current, base, runUrl }) {
  const title = '### Lighthouse';
  if (!current) return `${title}\n\n**測れなかった** — [測った回のログ](${runUrl})`;

  const pages = Object.entries(current.pages).map(([path, values]) => {
    const before = base?.pages?.[path];
    /** @param {typeof ROWS[number]} row */
    const cell = (row) => compare(row, values[row.label], before?.[row.label]);
    return { name: pageName(path), hasBase: before !== undefined, cell };
  });
  const changes = pages.flatMap(({ name, cell }) => {
    const changed = ROWS.filter((row) => cell(row).isChanged);
    if (changed.length === 0) return [];
    return [`- **${name}**: ${changed.map((row) => `${row.label} ${cell(row).diff}`).join('、')}`];
  });
  const missing = pages.filter(({ hasBase }) => !hasBase).map(({ name }) => name);
  const verdict = changes.length > 0 ? '**変化あり**' : '**変化なし**';

  return [
    title,
    '',
    missing.length === pages.length ? '**比べられない** — 土台を測った結果がない' : verdict,
    ...(changes.length > 0 ? ['', ...changes] : []),
    ...(missing.length > 0 && missing.length < pages.length
      ? ['', `土台を測った結果がない画面: ${missing.join('、')}`]
      : []),
    '',
    line(['画面', ...SUMMARY_ROWS.map(({ label }) => label)]),
    line([':--', ...SUMMARY_ROWS.map(() => '--:')]),
    ...pages.map(({ name, cell }) =>
      line([
        name,
        ...SUMMARY_ROWS.map((row) => {
          const { value, diff, isChanged } = cell(row);
          return isChanged ? `${value} (**${diff}**)` : value;
        }),
      ]),
    ),
    '',
    '<details><summary>すべての値と、変化とみなす基準</summary>',
    '',
    line(['', ...pages.map(({ name }) => name)]),
    line([':--', ...pages.map(() => '--:')]),
    ...ROWS.map((row) =>
      line([
        row.label,
        ...pages.map(({ cell }) => {
          const { value, diff } = cell(row);
          return diff ? `${value} (${diff})` : value;
        }),
      ]),
    ),
    '',
    '- 変化とみなすのは、HTML と JS が 1 KB 以上、LCP が 10% 以上、Accessibility・Best Practices・SEO が 1 点以上動いたとき',
    '- ほかの値は、同じコードでも揺れるため判定しない',
    `- 比べたコミット: ${base ? base.sha.slice(0, 8) : '—'} → ${current.sha.slice(0, 8)}`,
    `- [測った回と報告書](${runUrl})`,
    '',
    '</details>',
  ].join('\n');
}

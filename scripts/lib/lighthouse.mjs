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
 * 表の行。`digits` は小数の桁数。
 *
 * HTML は圧縮前の大きさで比べる。圧縮後は、React のデータの区切り方が要求ごとに変わって揺れる。
 *
 * @type {{ label: string, unit: string, digits: number, read: (report: Report) => number }[]}
 */
const ROWS = [
  { label: 'Performance', unit: '', digits: 0, read: score('performance') },
  { label: 'Accessibility', unit: '', digits: 0, read: score('accessibility') },
  { label: 'Best Practices', unit: '', digits: 0, read: score('best-practices') },
  { label: 'SEO', unit: '', digits: 0, read: score('seo') },
  { label: 'LCP', unit: ' ms', digits: 0, read: audit('largest-contentful-paint') },
  { label: 'FCP', unit: ' ms', digits: 0, read: audit('first-contentful-paint') },
  { label: 'TBT', unit: ' ms', digits: 0, read: audit('total-blocking-time') },
  { label: 'CLS', unit: '', digits: 3, read: audit('cumulative-layout-shift') },
  { label: 'HTML（圧縮前）', unit: ' KB', digits: 1, read: kilobytes('Document', 'resourceSize') },
  { label: 'JS（圧縮後）', unit: ' KB', digits: 1, read: kilobytes('Script', 'transferSize') },
];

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
 * 1 つの画面の表を作る。
 *
 * @param {Record<string, number>} values
 * @param {Record<string, number> | undefined} baseValues
 * @returns {string[]}
 */
const buildRows = (values, baseValues) =>
  ROWS.map(({ label, unit, digits }) => {
    /** @param {number | undefined} value */
    const format = (value) =>
      value === undefined ? '—' : `${value.toLocaleString('en-US')}${unit}`;
    const value = values[label];
    // 土台の値は、行や画面を足す前に保存されたものかもしれない
    const before = baseValues?.[label];
    const diff = before === undefined ? undefined : Number((value - before).toFixed(digits));
    const sign = diff !== undefined && diff > 0 ? '+' : '';
    return `| ${label} | ${format(before)} | ${format(value)} | ${sign}${format(diff)} |`;
  });

/**
 * @param {{ current: Measurement | null, base: Measurement | null, runUrl: string }} input
 * @returns {string}
 */
export function buildComment({ current, base, runUrl }) {
  const title = '### Lighthouse';
  if (!current) return `${title}\n\n測れなかった。[測った回のログ](${runUrl})`;

  const baseLabel = base ? `土台（${base.sha.slice(0, 8)}）` : '土台';
  const tables = Object.entries(current.pages).flatMap(([path, values]) => [
    `#### \`${path}\``,
    '',
    `| | ${baseLabel} | この PR（${current.sha.slice(0, 8)}） | 差 |`,
    '|---|---|---|---|',
    ...buildRows(values, base?.pages?.[path]),
    '',
  ]);
  return [
    title,
    '',
    ...tables,
    `「—」は、土台のコミットを測った結果がない。Performance と時間（ms）は、同じコードでも揺れる目安。[測った回と報告書](${runUrl})`,
  ].join('\n');
}

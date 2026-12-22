/**
 * トップに表示している行（反映済み）の一覧（#418 の要件 R2）。切り替えただけでは変わらない
 */
export const FeaturedList = ({ rows }: { rows: { key: string; title: string; meta: string }[] }) =>
  rows.length === 0 ? (
    <p className="py-4 text-dash-small text-dash-text-secondary">
      トップに表示している行はありません
    </p>
  ) : (
    <ul>
      {rows.map((row) => (
        <li key={row.key} className="border-t border-dash-separator/60 py-2">
          <span className="block text-dash-small font-medium">{row.title}</span>
          <span className="block text-dash-caption text-dash-text-secondary">{row.meta}</span>
        </li>
      ))}
    </ul>
  );

/**
 * トップに表示している行（反映済み）の一覧（#418 の要件 R2）。切り替えただけでは変わらない
 */
export const FeaturedList = ({ rows }: { rows: { key: string; title: string; meta: string }[] }) =>
  rows.length === 0 ? (
    <p className="py-4 text-small text-muted-foreground">トップに表示している行はありません</p>
  ) : (
    <ul>
      {rows.map((row) => (
        <li key={row.key} className="border-t border-border/60 py-2">
          <span className="block text-small font-medium">{row.title}</span>
          <span className="block text-caption text-muted-foreground">{row.meta}</span>
        </li>
      ))}
    </ul>
  );

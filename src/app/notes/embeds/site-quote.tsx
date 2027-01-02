import { ArrowUpRightIcon } from '@phosphor-icons/react/dist/ssr/ArrowUpRight';
import type { QuoteSource } from '@/app/notes/embeds/quote-sources';
import './site-quote.css';

/**
 * サイト内の区画の引用。中身は引用元と同じ部品で描くので、引用元を直すと引用も変わる。四隅の印で、
 * note の文章・書き写した引用（`>`）・リンクカードと見分ける
 */
export const SiteQuote = ({ path, source }: { path: string; source: QuoteSource }) => (
  <figure className="site-quote">
    <blockquote cite={path}>
      <source.Section />
    </blockquote>
    <figcaption>
      <a
        href={path}
        className="inline-flex min-h-11 items-center gap-1 text-label-sm text-text-secondary hover:text-text focus-visible:outline-2 focus-visible:outline-focus"
      >
        {source.page} から引用
        <ArrowUpRightIcon aria-hidden />
      </a>
    </figcaption>
  </figure>
);

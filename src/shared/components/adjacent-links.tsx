type AdjacentLink = { href: string; title: string };

/** 詳細ページの下に置く、同じ種類の前後の 1 件へのリンク。無い側は出さない */
export const AdjacentLinks = ({
  noun,
  previous,
  next,
}: {
  /** 「前の」「次の」に続ける呼び名 */
  noun: string;
  previous: AdjacentLink | null;
  next: AdjacentLink | null;
}) => {
  const links = [
    { label: `前の${noun}`, link: previous, line: 'before:left-0' },
    { label: `次の${noun}`, link: next, line: 'before:right-0' },
  ];
  return (
    <nav
      aria-label={`前後の${noun}`}
      className="mt-stack-lg grid gap-stack-md text-body-sm md:grid-cols-2"
    >
      {links.map(
        ({ label, link, line }) =>
          link && (
            <a
              key={label}
              href={link.href}
              className={`relative block py-inset before:absolute before:top-0 before:h-px before:w-[24px] before:bg-separator before:transition-[width] before:duration-[600ms] before:ease-[cubic-bezier(0.2,0.7,0.2,1)] hover:before:w-[40px] hover:before:bg-text focus-visible:before:w-[40px] active:before:w-[40px] active:before:bg-text motion-reduce:before:transition-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus ${line}`}
            >
              <span className="block text-label-sm text-text-secondary">{label}</span>
              <span className="block">{link.title}</span>
            </a>
          ),
      )}
    </nav>
  );
};

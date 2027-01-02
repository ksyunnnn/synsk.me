import { AI_NOTE, WORKS, WORKS_HEADING, WORKS_LEAD } from '@/app/about/_content';

/**
 * 仕事の一覧の中身。About ページと、note の引用（`::quote /about#works`）が同じものを描く。引用の中でも
 * 同じ見た目になるよう、`about.css` に頼らない
 */
export const AboutWorks = () => (
  <>
    <h2 className="text-headline-sm leading-headline-sm">{WORKS_HEADING}</h2>
    <p className="mt-stack-sm text-body-sm leading-body-sm text-text-secondary">{WORKS_LEAD}</p>
    <ul className="mt-stack-md grid gap-stack-md">
      {WORKS.map(({ name, scope }) => (
        <li key={name}>
          <h3 className="text-body-md leading-body-md [line-break:strict] [word-break:auto-phrase]">
            {name}
          </h3>
          <p className="text-body-sm leading-body-sm text-text-secondary [line-break:strict] [text-wrap:balance] [word-break:auto-phrase]">
            {scope}
          </p>
        </li>
      ))}
    </ul>
    <p className="mt-stack-md text-body-sm leading-body-sm text-text-secondary [line-break:strict] [word-break:auto-phrase]">
      {AI_NOTE}
    </p>
  </>
);

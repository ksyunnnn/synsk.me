import '@/features/project/components/project-showcase.css';
import type { ReactNode } from 'react';
import { CodeIcon } from '@phosphor-icons/react/dist/ssr/Code';
import { LinkIcon } from '@phosphor-icons/react/dist/ssr/Link';
import { ProjectImageSheet, type ProjectImage } from '@/features/project/components/project-images';
import type { AdjacentProjects, UnmaskedVisitorProject } from '@/features/project/domain/project';
import { MarkdownBody } from '@/shared/components/markdown-body';
import { PeriodText } from '@/shared/components/period-text';
import { imageSourceOf } from '@/shared/domain/markdown';
import { PROJECT_KIND_LABELS } from '@/shared/domain/project-kind';
import { PROJECT_RESPONSIBILITY_LABELS } from '@/shared/domain/project-responsibility';
import { linkTargetOf } from '@/shared/domain/site';
import { routes } from '@/shared/routes';

/**
 * 公開の実績の詳細（#519 のデザイン提案の仮実装）。広い画面では、題と本文が画像の傍らに留まる。
 * 本文に書いた画像は書いた場所に出し、右には代表画像と、オーナーが選んだ画像を並べる
 */

/**
 * 本文に残す画像の番号（書いた順で 0 から）。残りを、右に並べる画像とみなす。選んだ画像を登録する
 * 入れ物が無いので、見た目を確かめるために仮に決める。無い実績は、最初の 1 枚を本文に残す
 */
const IN_TEXT_IMAGES: Record<string, number[]> = {
  'check-open-full': [1, 2],
};

type Segment = { kind: 'text'; body: string } | { kind: 'images'; images: ProjectImage[] };

/** 画像だけの段落。仮実装なので正規表現で読む。合意の後は shared/domain/markdown.ts の構文木で読む */
const IMAGE_BLOCK = /^!\[([^\]]*)\]\((\S+?)(?:\s+"[^"]*")?\)(?:\n\*(.+)\*)?$/;

const toSegments = (body: string, mediaSrc: (key: string) => string | null): Segment[] => {
  const segments: Segment[] = [];
  for (const block of body.split(/\n{2,}/)) {
    const match = IMAGE_BLOCK.exec(block.trim());
    const source = match && imageSourceOf(match[2]);
    const last = segments.at(-1);
    if (match && source) {
      const src = source.kind === 'media' ? mediaSrc(source.key) : source.url;
      if (src === null) continue;
      const image = { src, alt: match[1], caption: match[3] ?? null };
      if (last?.kind === 'images') last.images.push(image);
      else segments.push({ kind: 'images', images: [image] });
    } else if (
      last?.kind === 'images' &&
      last.images.at(-1)?.caption === null &&
      block.length <= 30 &&
      !/[。\n]|^[#\->]|^https?:/.test(block)
    ) {
      // 手元の D1 の実績には、説明をふつうの段落で書いた画像がある。比べるために、短い段落をキャプションとして読む
      last.images[last.images.length - 1].caption = block.trim();
    } else if (last?.kind === 'text') last.body += `\n\n${block}`;
    else segments.push({ kind: 'text', body: block });
  }
  return segments;
};

const LINK =
  'underline decoration-separator decoration-1 underline-offset-4 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

const Text = ({ body }: { body: string }) => (
  <div className="note-body">
    <MarkdownBody
      body={body}
      mediaSrc={() => null}
      linkTarget={linkTargetOf}
      renderUrlLine={(url) => (
        <p>
          <a href={url} {...linkTargetOf(url)}>
            {url}
          </a>
        </p>
      )}
    />
  </div>
);

const Title = ({ project }: { project: UnmaskedVisitorProject }) => (
  <>
    <h1
      style={{ viewTransitionName: 'vt-title' }}
      className="text-sm-headline-lg leading-sm-headline-lg tracking-sm-headline-lg [text-wrap:balance] [word-break:auto-phrase] md:text-headline-lg md:leading-headline-lg md:tracking-headline-lg"
    >
      {project.title}
    </h1>
    <p className="mt-stack-sm text-label-sm text-text-secondary">
      {project.organizationName} · {project.kinds.map((k) => PROJECT_KIND_LABELS[k]).join('・')}
    </p>
  </>
);

const Cover = ({ src }: { src: string }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src={src} alt="" style={{ viewTransitionName: 'vt-image' }} className="pj-cover" />
);

/** 実物とコードへの行き先。読んだ直後に置く */
const Destinations = ({ project }: { project: UnmaskedVisitorProject }) =>
  (project.url || project.repositoryUrl) && (
    <p className="mt-stack-md flex flex-wrap items-center gap-x-stack-md gap-y-stack-sm text-body-sm">
      {project.url && (
        <a
          href={project.url}
          {...linkTargetOf(project.url)}
          className="inline-flex min-h-[44px] items-center gap-[6px] rounded-paper bg-surface-secondary px-inset hover:bg-[#cdcac6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <LinkIcon aria-hidden className="shrink-0" />
          <span className="sr-only">関連するページ </span>
          {new URL(project.url).host}
        </a>
      )}
      {project.repositoryUrl && (
        <a
          href={project.repositoryUrl}
          {...linkTargetOf(project.repositoryUrl)}
          className={`inline-flex min-h-[44px] items-center gap-[6px] ${LINK}`}
        >
          <CodeIcon aria-hidden className="shrink-0" />
          リポジトリ
        </a>
      )}
    </p>
  );

const Afterword = ({
  project,
  adjacent,
  call,
  others,
}: {
  project: UnmaskedVisitorProject;
  adjacent: AdjacentProjects;
  call: ReactNode;
  others: ReactNode;
}) => {
  const facts: [string, ReactNode][] = [
    ...(project.responsibilities.length > 0
      ? [
          [
            '担当',
            project.responsibilities.map((r) => PROJECT_RESPONSIBILITY_LABELS[r]).join('、'),
          ] as [string, ReactNode],
        ]
      : []),
    ...(project.skills.length > 0
      ? [['スキル', project.skills.join('、')] as [string, ReactNode]]
      : []),
    ['期間', <PeriodText key="period" period={project.period} />],
  ];
  const neighbors = [
    { label: '前の実績', item: adjacent.previous },
    { label: '次の実績', item: adjacent.next },
  ];
  return (
    <div className="pj-measure">
      <dl className="mt-stack-lg grid grid-cols-[auto_1fr] gap-x-stack-md gap-y-[6px] text-label-sm leading-body-sm text-text-secondary">
        {facts.map(([label, value]) => (
          <div key={label} className="contents">
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-stack-lg">{call}</div>
      <nav
        aria-label="前後の実績"
        className="mt-stack-lg grid gap-stack-md text-body-sm md:grid-cols-2"
      >
        {neighbors.map(
          ({ label, item }) =>
            item && (
              <a
                key={label}
                href={routes.project(item.slug)}
                className="group block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
              >
                <span className="block text-label-sm text-text-secondary">{label}</span>
                <span className="decoration-separator decoration-1 underline-offset-4 group-hover:underline">
                  {item.title}
                </span>
              </a>
            ),
        )}
      </nav>
      <div className="mt-[64px]">{others}</div>
    </div>
  );
};

export const ProjectShowcase = ({
  project,
  ...rest
}: {
  project: UnmaskedVisitorProject;
  adjacent: AdjacentProjects;
  /** 声をかける所。問い合わせの機能の部品なので、app の層が渡す */
  call: ReactNode;
  /** サイトのほかの中身の一覧。app の層が渡す */
  others: ReactNode;
}) => {
  const mediaSrc = (key: string) =>
    project.media.includes(key) ? routes.projectMedia(project.slug, key) : null;
  const cover = project.cardImageKey && routes.projectMedia(project.slug, project.cardImageKey);
  const segments = toSegments(project.body ?? '', mediaSrc);

  const all = segments.flatMap((s) => (s.kind === 'images' ? s.images : []));
  const inText = new Set((IN_TEXT_IMAGES[project.slug] ?? [0]).map((i) => all[i]));
  const images = all.filter((image) => !inText.has(image));
  return (
    <article>
      <div className="pj-beside" data-has-images={cover || images.length > 0 ? true : undefined}>
        <div className="pj-beside-words">
          <Title project={project} />
          <div className="pj-words mt-stack-md">
            {segments.map((segment, i) => {
              if (segment.kind === 'text') return <Text key={i} body={segment.body} />;
              const kept = segment.images.filter((image) => inText.has(image));
              return kept.length > 0 && <ProjectImageSheet key={i} images={kept} />;
            })}
          </div>
          <Destinations project={project} />
        </div>
        <div className="pj-beside-images">
          {cover && <Cover src={cover} />}
          {images.length > 0 && <ProjectImageSheet images={images} />}
        </div>
      </div>
      <Afterword project={project} {...rest} />
    </article>
  );
};

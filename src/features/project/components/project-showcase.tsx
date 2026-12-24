import '@/features/project/components/project-showcase.css';
import type { ReactNode } from 'react';
import { CodeIcon } from '@phosphor-icons/react/dist/ssr/Code';
import { LinkIcon } from '@phosphor-icons/react/dist/ssr/Link';
import { ProjectImageSheet } from '@/features/project/components/project-images';
import { ProjectWords } from '@/features/project/components/project-words';
import type { AdjacentProjects, UnmaskedVisitorProject } from '@/features/project/domain/project';
import { MarkdownBody } from '@/shared/components/markdown-body';
import type { MediaStorageKey } from '@/shared/domain/media';
import type { MediaDimensions } from '@/shared/domain/media-dimensions';
import { PeriodText } from '@/shared/components/period-text';
import { splitMarkdownImages } from '@/shared/domain/markdown';
import { showcaseLayoutOf } from '@/features/project/domain/showcase-layout';
import { PROJECT_KIND_LABELS } from '@/shared/domain/project-kind';
import { PROJECT_RESPONSIBILITY_LABELS } from '@/shared/domain/project-responsibility';
import { linkTargetOf } from '@/shared/domain/site';
import { routes } from '@/shared/routes';

/**
 * 公開の実績の詳細（issue #519）。広い画面では、題と本文が画像の傍らに留まる。本文に書いた画像は
 * 書いた場所に出し、右には代表画像と、オーナーが選んだ画像を決めた順に並べる。言葉が画像より
 * ずっと長い実績と、狭い画面では、題・代表画像・言葉・並べる画像の順に 1 列に積む
 */

/** 大きさの分からない画像の縦横比 */
const DEFAULT_RATIO = 16 / 9;

const LINK =
  'underline decoration-separator decoration-1 underline-offset-4 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

const Text = ({
  body,
  mediaSrc,
}: {
  body: string;
  /** リスト・引用・文の途中に書いた画像の `src` */
  mediaSrc: (key: MediaStorageKey) => string | null;
}) => (
  <div className="note-body">
    <MarkdownBody
      body={body}
      mediaSrc={mediaSrc}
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

const Cover = ({ src, size }: { src: string; size?: MediaDimensions }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img
    src={src}
    alt=""
    width={size?.width}
    height={size?.height}
    style={{ viewTransitionName: 'vt-image' }}
    className="pj-cover"
  />
);

/** 実物とコードへの行き先。読んだ直後に置く */
const Destinations = ({ project }: { project: UnmaskedVisitorProject }) =>
  (project.url || project.repositoryUrl) && (
    <p className="mt-stack-md flex flex-wrap items-center gap-x-stack-md gap-y-stack-sm text-body-sm">
      {project.url && (
        <a
          href={project.url}
          {...linkTargetOf(project.url)}
          className={`inline-flex min-h-[44px] items-center gap-[6px] ${LINK}`}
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
    { label: '前の実績', item: adjacent.previous, line: 'before:left-0' },
    { label: '次の実績', item: adjacent.next, line: 'before:right-0' },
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
          ({ label, item, line }) =>
            item && (
              <a
                key={label}
                href={routes.project(item.slug)}
                className={`pj-neighbor relative block py-inset before:absolute before:top-0 before:h-px before:w-[24px] before:bg-separator hover:before:bg-text focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus ${line}`}
              >
                <span className="block text-label-sm text-text-secondary">{label}</span>
                <span className="block">{item.title}</span>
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
  const srcOf = (key: MediaStorageKey) => routes.projectMedia(project.slug, key);
  // この実績の画像でない印は出さない
  const bodySrcOf = (key: MediaStorageKey) => (project.media.includes(key) ? srcOf(key) : null);
  const ratioOf = (key: MediaStorageKey) => {
    const size = project.dimensions[key];
    return size && size.width / size.height;
  };
  const cover = project.cardImageKey;
  const segments = splitMarkdownImages(project.body ?? '')
    .map((segment) =>
      segment.kind === 'text'
        ? segment
        : {
            ...segment,
            images: segment.images.filter(
              ({ source }) => source.kind === 'external' || bodySrcOf(source.key) !== null,
            ),
          },
    )
    .filter((segment) => segment.kind === 'text' || segment.images.length > 0);
  const layout = showcaseLayoutOf({
    title: project.title,
    segments,
    ratioOf: ({ source }) =>
      (source.kind === 'media' ? ratioOf(source.key) : undefined) ?? DEFAULT_RATIO,
    coverRatio: cover ? (ratioOf(cover) ?? DEFAULT_RATIO) : null,
    imageRatios: project.images.map(({ storageKey }) => ratioOf(storageKey) ?? DEFAULT_RATIO),
  });

  return (
    <article className="flex grow flex-col">
      <div
        className="pj-beside grow"
        data-layout={layout}
        data-has-images={cover || project.images.length > 0 ? true : undefined}
      >
        <ProjectWords>
          <div className="pj-title">
            <Title project={project} />
          </div>
          <div className="pj-words">
            {segments.map((segment, i) =>
              segment.kind === 'text' ? (
                <Text key={i} body={segment.body} mediaSrc={bodySrcOf} />
              ) : (
                <ProjectImageSheet
                  key={i}
                  images={segment.images.map(({ source, caption, ...image }) => ({
                    ...image,
                    caption: caption && (
                      <MarkdownBody
                        body={caption.body}
                        mediaSrc={bodySrcOf}
                        linkTarget={linkTargetOf}
                      />
                    ),
                    captionText: caption && caption.text,
                    src: source.kind === 'media' ? srcOf(source.key) : source.url,
                    ratio: source.kind === 'media' ? ratioOf(source.key) : undefined,
                    isExternal: source.kind === 'external',
                  }))}
                />
              ),
            )}
            <Destinations project={project} />
          </div>
        </ProjectWords>
        <div className="pj-beside-images">
          {cover && <Cover src={srcOf(cover)} size={project.dimensions[cover]} />}
          {project.images.length > 0 && (
            <ProjectImageSheet
              images={project.images.map(({ storageKey, alt, caption }) => ({
                src: srcOf(storageKey),
                alt,
                caption,
                captionText: caption,
                ratio: ratioOf(storageKey),
              }))}
            />
          )}
        </div>
      </div>
      <Afterword project={project} {...rest} />
    </article>
  );
};

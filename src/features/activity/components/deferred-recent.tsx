'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ActivitySentence,
  SentenceSeparator,
} from '@/features/activity/components/activity-sentence';
import { fadeDelay } from '@/features/activity/components/fade-delay';
import { RECENT_SECTION, RECENT_TEXT } from '@/features/activity/components/recent-section';
import type { ActivitySentenceView } from '@/features/activity/domain/activity-sentence';
import { routes } from '@/shared/routes';
import './deferred-recent.css';

const Unavailable = () => (
  <p className="text-body-sm text-text-secondary">
    直近のアクティビティを読み込めませんでした。
    <a
      href={routes.activities}
      className="underline decoration-separator decoration-1 underline-offset-4 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      アクティビティの一覧
    </a>
    からも見られます。
  </p>
);

/**
 * 決めた高さに丸ごと入る文だけを残す。先頭の文だけは、入らなくても残して、はみ出す行を切る。画面の幅と書体が
 * 変わるたびに選び直す
 */
const Sentences = ({ sentences }: { sentences: ActivitySentenceView[] }) => {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const fit = () => {
      const items = [...box.children] as HTMLElement[];
      items.forEach((item) => (item.hidden = false));
      const { bottom } = box.getBoundingClientRect();
      // 囲みの罫は行から少しはみ出すので、行の高さの半分まで許す
      const slack = parseFloat(getComputedStyle(box).lineHeight) / 2;
      const end = items.findIndex((item) => item.getBoundingClientRect().bottom > bottom + slack);
      if (end >= 0) items.slice(Math.max(end, 1)).forEach((item) => (item.hidden = true));
      box.style.overflow = end === 0 ? 'hidden' : '';
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    document.fonts.addEventListener('loadingdone', fit);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener('loadingdone', fit);
    };
  }, [sentences]);
  return (
    <div ref={ref} className={`h-full ${RECENT_TEXT}`}>
      {sentences.map((sentence, index) => (
        <span key={index} className="deferred-recent-sentence" style={fadeDelay(index)}>
          {index > 0 && <SentenceSeparator />}
          <ActivitySentence sentence={sentence} />
        </span>
      ))}
    </div>
  );
};

/**
 * 詳細ページの直近のアクティビティ。ページを開いた後、区画が 1 画面分まで近づいたら読む。詳細ページはキャッシュから
 * 返るため、ほかの項目の題をページに入れると、その項目を秘匿化した後も元の題が残りうる（#569）
 */
export const DeferredRecent = ({
  selfHref,
}: {
  /** 開いている詳細ページの経路。一覧から除く */
  selfHref: string;
}) => {
  const [sentences, setSentences] = useState<
    ActivitySentenceView[] | 'not-hydrated' | 'loading' | 'failed'
  >('not-hydrated');
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const section = ref.current;
    if (!section) return;
    setSentences('loading');
    const controller = new AbortController();
    const load = () =>
      fetch(routes.recentActivitiesJson, { signal: controller.signal })
        .then((response) => {
          if (!response.ok) throw new Error(String(response.status));
          return response.json() as Promise<{ sentences: ActivitySentenceView[] }>;
        })
        .then((body) => setSentences(body.sentences.filter(({ link }) => link?.href !== selfHref)))
        .catch(() => {
          if (!controller.signal.aborted) setSentences('failed');
        });
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        void load();
      },
      { rootMargin: '100% 0px' },
    );
    observer.observe(section);
    return () => {
      observer.disconnect();
      controller.abort();
    };
  }, [selfHref]);

  return (
    <section
      {...RECENT_SECTION}
      ref={ref}
      className={`${RECENT_SECTION.className} deferred-recent`}
      aria-busy={sentences === 'loading'}
    >
      {sentences === 'not-hydrated' ? (
        <div className="deferred-recent-fallback">
          <Unavailable />
        </div>
      ) : sentences === 'loading' ? null : sentences === 'failed' ? (
        <Unavailable />
      ) : (
        <Sentences sentences={sentences} />
      )}
    </section>
  );
};

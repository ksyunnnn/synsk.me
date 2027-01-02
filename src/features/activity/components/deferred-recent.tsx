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

const hideOverflowingSentences = (box: HTMLElement) => {
  const sentences = [...box.children] as HTMLElement[];
  sentences.forEach((sentence) => (sentence.hidden = false));

  // 囲みの罫は行から少しはみ出すので、行の高さの半分まで許す
  const allowedOverflow = parseFloat(getComputedStyle(box).lineHeight) / 2;
  const limit = box.getBoundingClientRect().bottom + allowedOverflow;
  const firstOverflowing = sentences.findIndex(
    (sentence) => sentence.getBoundingClientRect().bottom > limit,
  );
  if (firstOverflowing === -1) {
    box.style.overflow = '';
    return;
  }
  // 先頭の文まで隠すと区画が空になるので、残して、はみ出す行を切る
  box.style.overflow = firstOverflowing === 0 ? 'hidden' : '';
  sentences.slice(Math.max(firstOverflowing, 1)).forEach((sentence) => (sentence.hidden = true));
};

const Sentences = ({ sentences }: { sentences: ActivitySentenceView[] }) => {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const fit = () => hideOverflowingSentences(box);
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

const fetchRecentActivities = async (signal: AbortSignal): Promise<ActivitySentenceView[]> => {
  const response = await fetch(routes.recentActivitiesJson, { signal });
  if (!response.ok) throw new Error(String(response.status));
  const body = (await response.json()) as { sentences: ActivitySentenceView[] };
  return body.sentences;
};

const ONE_SCREEN_AHEAD = '100% 0px';

/**
 * 詳細ページはキャッシュから返るため、ほかの項目の題をページに入れると、その項目を秘匿化した後も元の題が残りうる。
 * そのため、ページを開いた後に読む（#569）
 */
export const DeferredRecent = ({ excludedHref }: { excludedHref: string }) => {
  const [sentences, setSentences] = useState<
    ActivitySentenceView[] | 'not-hydrated' | 'loading' | 'failed'
  >('not-hydrated');
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const section = ref.current;
    if (!section) return;
    setSentences('loading');
    const controller = new AbortController();
    const load = async () => {
      try {
        const recent = await fetchRecentActivities(controller.signal);
        setSentences(recent.filter(({ link }) => link?.href !== excludedHref));
      } catch {
        if (!controller.signal.aborted) setSentences('failed');
      }
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        void load();
      },
      { rootMargin: ONE_SCREEN_AHEAD },
    );
    observer.observe(section);
    return () => {
      observer.disconnect();
      controller.abort();
    };
  }, [excludedHref]);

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

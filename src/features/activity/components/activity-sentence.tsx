import { withMonoEmoji } from '@/features/activity/components/mono-emoji';
import type { ActivitySentenceView } from '@/features/activity/domain/activity-sentence';

const TITLE =
  'text-recent-title tracking-normal text-text underline decoration-separator decoration-1 underline-offset-4';
/** 実績の題を囲む罫。行をまたぐときは行ごとに囲む */
const BOX =
  'border border-text px-[5px] py-[1px] [box-decoration-break:clone] [-webkit-box-decoration-break:clone]';
const PHRASE = 'mx-[2px] text-recent-phrase text-text-secondary';

/** 1 件の activity を「note に 〜 を書きました」の文にする。段落の中に続けて流し込める */
export const ActivitySentence = ({ sentence }: { sentence: ActivitySentenceView }) => {
  const { before, after, link, isProject } = sentence;
  const title = withMonoEmoji(sentence.title);
  const titleClass = `${TITLE} ${isProject ? BOX : ''}`;
  return (
    <span>
      {before !== '' && <span className={PHRASE}>{before}</span>}
      {link === null ? (
        <span className={titleClass}>{title}</span>
      ) : (
        <a
          href={link.href}
          {...(link.isExternal && { target: '_blank', rel: 'noopener noreferrer' })}
          className={`${titleClass} hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus`}
        >
          {title}
        </a>
      )}
      <span className={PHRASE}>{after}</span>
    </span>
  );
};

/** 文と文の間の区切り */
export const SentenceSeparator = () => (
  <span aria-hidden className="mx-[4px] text-separator">
    ／
  </span>
);

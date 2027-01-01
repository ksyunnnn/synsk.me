import { Fragment, type ReactNode } from 'react';

/** 絵文字だけを白黒にする（刷り込み v15 の `.emo`） */
export const withMonoEmoji = (text: string): ReactNode =>
  text.split(/(\p{Extended_Pictographic}️?)/u).map((part, index) =>
    /\p{Extended_Pictographic}/u.test(part) ? (
      <span key={index} className="grayscale-100 contrast-[1.2]">
        {part}
      </span>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    ),
  );

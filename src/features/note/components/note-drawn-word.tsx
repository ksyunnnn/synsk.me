import type { AnimationEventHandler } from 'react';

/** 1 字ずつの線 */
const WORDS = {
  'CLAP!': {
    viewBox: '0 0 220 110',
    letters: [
      'M43 66C37 55 19 59 18 76C17 93 35 98 45 87',
      'M60 48C59 62 60 76 62 88C69 88 76 87 83 84',
      'M92 86C98 69 104 53 113 38C121 51 128 64 135 79M101 69C109 67 118 65 127 64',
      'M150 80C148 62 146 44 144 25C164 15 183 24 180 38C178 51 163 55 148 54',
      'M205 10C204 26 203 38 201 51M200 71L200 72',
    ],
  },
  'Thank you': {
    viewBox: '0 0 396 110',
    letters: [
      'M10 24C26 19 42 19 58 22M34 22C35 42 33 62 35 82',
      'M72 18C70 40 71 62 71 80M71 60C77 42 98 42 97 60C97 68 97 74 98 80',
      'M138 50C126 40 111 48 112 63C113 80 130 84 138 70M139 47C138 60 138 71 142 80',
      'M158 47C158 58 158 70 158 80M158 60C164 43 185 43 185 60C185 68 185 74 186 80',
      'M204 17C202 38 203 60 203 80M227 47C219 54 212 60 205 64C213 69 221 75 229 81',
      'M258 48C260 58 266 68 274 71M294 47C288 68 280 90 262 100',
      'M322 46C307 46 304 58 306 66C309 82 336 81 338 64C339 53 332 46 322 46',
      'M354 47C352 66 355 80 366 80C378 80 383 66 383 47M383 47C382 60 383 71 387 80',
    ],
  },
};

/** 1920〜30 年代のアニメーションのような描き文字。太い線に細い紙の色を重ね、縁だけを残す */
export const NoteDrawnWord = ({
  word,
  className,
  tilt,
  onAnimationEnd,
}: {
  word: keyof typeof WORDS;
  className: string;
  tilt: number;
  onAnimationEnd?: AnimationEventHandler<SVGSVGElement>;
}) => (
  <svg
    viewBox={WORDS[word].viewBox}
    aria-hidden
    className={`note-drawn-word ${className}`}
    style={{ rotate: `${tilt}deg` }}
    onAnimationEnd={onAnimationEnd}
  >
    {WORDS[word].letters.map((d) => (
      <g key={d} className="note-drawn-letter">
        <path d={d} transform="translate(1.5 2.5)" className="stroke-text" strokeWidth={19} />
        <path d={d} className="stroke-text" strokeWidth={19} />
        <path d={d} className="stroke-surface" strokeWidth={12} />
      </g>
    ))}
  </svg>
);

'use client';

import { type ReactNode, useCallback, useEffect, useId, useReducer, useRef, useState } from 'react';
import { NoteDrawnWord } from '@/features/note/components/note-drawn-word';
import {
  INITIAL_CLAP_COUNT,
  nextClapCount,
  shownClapCount,
} from '@/features/note/domain/clap-count';
import { routes } from '@/shared/routes';

/** 開ききるまで・打つまで・合わせたまま・元の構えへ、の長さ（ms） */
const WIND_UP = 110;
const STRIKE = 70;
const HOLD = 90;
const SETTLE = 320;
/** 打つ直前に開く大きさ。押している間の開き（1）より大きく振りかぶる */
const WIDE = 1.6;
/** 拍手が止んでから、返事が出るまでの長さ（ms） */
const THANKS_DELAY = 600;

/** 片手の線。Phosphor の HandsClapping（thin）は、この同じ手を指 1 本ぶんずらして 2 つ重ねた絵である */
const HAND =
  'M-49 216.5V146a18 18 0 0 1 36 0V116a18 18 0 0 1 36 0V127.5a18 18 0 0 1 36 0V176a18 18 0 0 1 36 0V216.5a72 72 0 0 1-144 0Z' +
  'M-13 146V186.4M23 127.5V179.5M59 176V200.4';

const Hand = ({ className, transform }: { className: string; transform?: string }) => (
  <g className={className}>
    <path d={HAND} transform={`${transform ?? ''} rotate(-30)`} />
  </g>
);

/**
 * 拍手のボタンと数。押した分をすぐに足し、送れなければ戻す。ページはキャッシュから返るため、数は開いた後に
 * 読み、届くまで出さない
 */
export const NoteClap = ({
  slug,
  glasses,
}: {
  slug: string;
  /** 拍手が止んだときに、1 度だけ出てきて返事をする */
  glasses: ReactNode;
}) => {
  const [thanksState, setThanksState] = useState<'waiting' | 'shown' | 'done'>('waiting');
  const thanksTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(thanksTimerRef.current), []);
  const [clapCount, dispatch] = useReducer(nextClapCount, INITIAL_CLAP_COUNT);
  const clapUrl = `${routes.note(encodeURIComponent(slug))}/clap`;
  const readCount = useCallback(
    async (signal?: AbortSignal) => {
      const body = await fetch(clapUrl, { signal })
        .then((response) =>
          response.ok ? (response.json() as Promise<{ clapCount: number }>) : null,
        )
        .catch(() => null);
      if (body) dispatch({ type: 'read', count: body.clapCount });
    },
    [clapUrl],
  );
  useEffect(() => {
    const controller = new AbortController();
    void readCount(controller.signal);
    return () => controller.abort();
  }, [readCount]);
  const behindId = useId();
  const iconRef = useRef<SVGSVGElement>(null);
  /** 返事を待っている拍手の数と、続けて送った拍手のどれかが失敗したか */
  const pendingRef = useRef(0);
  const hasFailedRef = useRef(false);
  const soundRef = useRef<SVGGElement>(null);
  const [isPressed, setIsPressed] = useState(false);
  const [message, setMessage] = useState('');
  const [words, setWords] = useState<number[]>([]);
  const nextWordRef = useRef(0);

  /** 手を開いて打つ。打った瞬間に終わる */
  const strike = async () => {
    const icon = iconRef.current;
    if (!icon || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const open = Number(getComputedStyle(icon).getPropertyValue('--clap-open'));
    const windUp = WIND_UP * (1 - open / WIDE);
    const contact = windUp + STRIKE;
    const duration = contact + HOLD + SETTLE;
    icon.getAnimations().forEach((animation) => {
      if (!(animation instanceof CSSTransition)) animation.cancel();
    });
    icon.animate(
      [
        { '--clap-open': open, offset: 0, easing: 'ease-out' },
        { '--clap-open': WIDE, scale: 1, offset: windUp / duration, easing: 'ease-in' },
        { '--clap-open': 0, scale: 1.18, offset: contact / duration },
        {
          '--clap-open': 0,
          scale: 1.18,
          offset: (contact + HOLD) / duration,
          easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
        },
      ],
      duration,
    );
    soundRef.current?.animate(
      [
        { opacity: 1, scale: 0.9 },
        { opacity: 1, offset: 0.4 },
        { opacity: 0, scale: 1.35 },
      ],
      { delay: contact, duration: 420, easing: 'ease-out' },
    );
    await new Promise((resolve) => setTimeout(resolve, contact));
    const word = nextWordRef.current++;
    setWords((shown) => [...shown, word]);
  };

  const clap = async () => {
    setMessage('');
    clearTimeout(thanksTimerRef.current);
    if (pendingRef.current === 0) hasFailedRef.current = false;
    pendingRef.current += 1;
    dispatch({ type: 'sent' });
    const struck = strike().then(() => dispatch({ type: 'struck' }));

    const response = await fetch(clapUrl, { method: 'POST' }).catch(() => null);
    await struck;
    pendingRef.current -= 1;
    if (response?.ok) {
      const body = (await response.json()) as { clapCount: number };
      dispatch({ type: 'accepted', count: body.clapCount });
      // 失敗の知らせと並ばないように、すべての返事が届き、どれも失敗していないときだけお礼をする
      if (pendingRef.current > 0 || hasFailedRef.current) return;
      clearTimeout(thanksTimerRef.current);
      thanksTimerRef.current = setTimeout(
        () => setThanksState((state) => (state === 'waiting' ? 'shown' : state)),
        THANKS_DELAY,
      );
      return;
    }
    hasFailedRef.current = true;
    clearTimeout(thanksTimerRef.current);
    setThanksState((state) => (state === 'shown' ? 'waiting' : state));
    dispatch({ type: 'rejected' });
    // 待つ間に読んだ数は使っていないので、読み直す
    if (pendingRef.current === 0) void readCount();
    setMessage(
      response?.status === 429
        ? '拍手が続いたので、少し間を空けてください'
        : '拍手を送れませんでした',
    );
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={clap}
        onKeyDown={(event) => {
          // Enter は押している間ずっと click を起こすので、最初の 1 回だけを拍手にする
          if (event.key === 'Enter' && event.repeat) event.preventDefault();
        }}
        onPointerDown={() => setIsPressed(true)}
        onPointerUp={() => setIsPressed(false)}
        onPointerCancel={() => setIsPressed(false)}
        onPointerLeave={() => setIsPressed(false)}
        data-pressed={isPressed ? '' : undefined}
        className="note-clap relative flex touch-manipulation select-none min-h-12 cursor-pointer items-center gap-[12px] pr-[12px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
      >
        <svg
          ref={iconRef}
          width={36}
          height={36}
          viewBox="0 0 256 256"
          strokeWidth={8}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
          className="note-clap-icon overflow-visible fill-none stroke-current"
        >
          {/* 手前の手に隠れる所は、奥の手の線を描かない。塗って隠すと、地のざらつきも消える */}
          <mask id={behindId} maskUnits="userSpaceOnUse" x={-128} y={-128} width={512} height={512}>
            <rect x={-128} y={-128} width={512} height={512} fill="white" stroke="none" />
            <g fill="black" stroke="none">
              <Hand className="note-clap-front" />
            </g>
          </mask>
          <g mask={`url(#${behindId})`}>
            <Hand className="note-clap-back" transform="translate(18.5 -40)" />
          </g>
          <Hand className="note-clap-front" />
          <g ref={soundRef} className="note-clap-sound">
            <path d="M168.22 8V24M208 20.3l-8 13.1M236 56l-15 4.850" />
          </g>
        </svg>
        {words.map((word) => (
          <NoteDrawnWord
            key={word}
            word="CLAP!"
            className="note-clap-word"
            tilt={[-9, 3, -3][word % 3]}
            onAnimationEnd={(event) => {
              if (event.target === event.currentTarget)
                setWords((shown) => shown.filter((other) => other !== word));
            }}
          />
        ))}
        <span className="text-body-sm text-text-secondary">拍手</span>
        <span className="text-label-lg tabular-nums">{shownClapCount(clapCount)}</span>
      </button>
      <div role="status">
        {thanksState === 'shown' && (
          <div
            className="note-clap-thanks"
            onAnimationEnd={(event) => {
              if (event.target === event.currentTarget) setThanksState('done');
            }}
          >
            <span className="note-clap-glasses">{glasses}</span>
            <NoteDrawnWord word="Thank you" className="note-thanks-word" tilt={-4} />
            <span className="sr-only">Thank you</span>
          </div>
        )}
      </div>
      <p role="status" className="text-body-sm text-text-secondary">
        {message}
      </p>
    </div>
  );
};

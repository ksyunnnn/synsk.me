import { TopGrain } from '@/app/_top/grain';
import { TouchGlass } from '@/app/_touch-glass';
import { SiteFooter } from '@/app/_site-footer';
import { SiteNav } from '@/app/_site-nav';
import { TopUnfocus } from '@/app/_top/unfocus';
import { NotFoundFace } from '@/app/not-found-face';
import { notoSansJp, sourceSans } from '@/lib/fonts';
import { TopCard, type TopCardShape } from '@/features/activity/components/top-card';
import { fits, fitsStacked } from '@/features/activity/components/top-layout';
import { toTopCardView, type TopCardView } from '@/features/activity/domain/top-card-view';
import { pickFeedNote } from '@/features/activity/server/queries';
import Link from 'next/link';
import { routes } from '@/shared/routes';
import '@/app/_top/layout.css';
import '@/app/_top/motion.css';
import '@/app/_top/detail-transition.css';
import '@/app/not-found.css';

// 訪問者のページで `notFound()` が呼ばれたときと、URL に当たるページが無いときの表示。無い識別子の要求は、
// `src/proxy.ts` が `/{種類}/{slug}/missing` へ rewrite し、そこで呼ぶ。何も読まない。
// 地・ぼけ・サイト名・ナビはトップと同じものを使う。見出しはときどき方言にし、公開中の note をランダムに 1 つ、
// トップのカードの形をランダムに選んで置く。一覧を読めないときは、カードを置かない

/** 見出し。5 回に 1 回、2 つの方言のどちらかにする */
const headingOf = () => {
  if (Math.random() >= 0.2) return 'サイトが見つかりません';
  return Math.random() < 0.5 ? 'サイトが見つからんのじゃ' : 'サイト見つかれへん';
};

const pick = <T,>(items: readonly T[]): T | undefined =>
  items[Math.floor(Math.random() * items.length)];

/**
 * note を置ける、1 列（225px）に収まるカードの形と、題が収まるかの判定。画像のある note は、画像を出す形だけから
 * 選ぶ。判定はトップの配置の決まり（top-layout.ts）と同じ。Text の Plain は高さが中身で決まるので、判定が要らない
 */
const IMAGE_SHAPES: readonly [TopCardShape, (view: TopCardView) => boolean][] = [
  ['stacked', fitsStacked],
  ['tallStrip', fits(35)],
  ['dark', fits(60)],
  ['columnPortrait', fits(16)],
];
const TEXT_SHAPES: readonly [TopCardShape, (view: TopCardView) => boolean][] = [
  ['textPlain', () => true],
  ['year', fits(30)],
];

const shapesFor = (view: TopCardView): TopCardShape[] =>
  (view.image === null ? TEXT_SHAPES : IMAGE_SHAPES)
    .filter(([, accepts]) => accepts(view))
    .map(([shape]) => shape);

const CARD_WIDTH = 225;

const pickNote = async (): Promise<{ view: TopCardView; shape: TopCardShape } | null> => {
  try {
    const note = await pickFeedNote();
    if (!note) return null;
    const view = toTopCardView(note);
    const shape = pick(shapesFor(view));
    return shape ? { view, shape } : null;
  } catch {
    return null;
  }
};

const NotFound = async () => {
  // 本番の 404 は要求のたびに描くので、開くたびに見出しと note を選び直す。connection() は呼ばない。404 の部品は
  // どのページにも組み込まれるので、呼ぶとほかのページまでビルドのときに描き置けなくなる
  const note = await pickNote();
  return (
    <div
      className={`${notoSansJp.className} relative min-h-dvh overflow-x-clip bg-surface font-light text-text`}
    >
      <TopGrain />
      <TouchGlass />
      <div className="top-view relative flex min-h-dvh items-center">
        {/* 狭い画面は、左上のサイト名に重ならないよう上を、ぼけに埋もれないよう下を、問い合わせ画面と同じく大きく空ける。広い画面は真ん中に置き、下だけぼけの外まで空ける */}
        <main className="relative mx-auto w-[min(var(--spacing-sm-sheet),100%-2*var(--top-gutter))] pt-[124px] pb-[170px] lg:pt-stack-md lg:pb-stack-lg">
          {/* 地に押した形。名前（_top/name.tsx）の空押しと同じ影。顔は、0 と 4 の足元の空きに転がす。押すと蹴れる（not-found-face.tsx）。字の枠は下の見出しに
            重なるので、見出しを選べるように、クリックを受けない */}
          <p
            aria-hidden
            className={`${sourceSans.className} pointer-events-none relative -ml-[0.01em] w-fit text-[min(240px,50vw,36dvh)] leading-none font-bold tracking-[0.02em] text-surface-secondary select-none [text-shadow:1px_1px_0_rgba(250,246,236,.7),-1px_-1px_0_color-mix(in_srgb,var(--color-text)_38%,transparent)]`}
          >
            404
            <NotFoundFace className="not-found-face absolute bottom-[0.175em] left-[1.06em] size-[0.17em] text-separator" />
          </p>
          <h1 className="mt-stack-md text-headline-sm font-light leading-headline-sm">
            {headingOf()}
          </h1>
          <p className="mt-stack-sm text-body-sm leading-body-sm text-text-secondary">
            URL が違うか、公開をやめたページなのかも。気になったら連絡よろしゅう🙇‍♂️
          </p>
          {/* 「気になったら…」から「まあこれでも…」は同じ声の続きなので、組と組の間（stack-md）で続ける */}
          {note && (
            <section className="mt-stack-md">
              <p className="mb-stack-sm text-body-sm leading-body-sm text-text-secondary">
                まあこれでも読んでって☕️
              </p>
              <div style={{ width: CARD_WIDTH }}>
                <TopCard shape={note.shape} view={note.view} width={CARD_WIDTH} />
              </div>
            </section>
          )}
          {/*
            リンクボタン。行き止まりから次へ進んでもらう所なので、地のままのリンクより目立たせ、声をかける所（朱）ほどは
            強くしない。HIG の Buttons の目立たせ方の段で、灰色の段（gray）に当たる。押しやすい高さは HIG の最小の 44pt
            （https://developer.apple.com/design/human-interface-guidelines/buttons ）。カードとは 1 つのまとまり
          */}
          <p className={note ? 'mt-stack-md' : 'mt-stack-lg'}>
            <Link
              href={routes.top}
              className="inline-flex min-h-11 items-center rounded-paper bg-surface-secondary px-inset text-body-sm leading-body-sm text-text transition-colors hover:bg-[color-mix(in_srgb,var(--color-surface-secondary),var(--color-text)_8%)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              トップへ戻る
            </Link>
          </p>
        </main>
      </div>
      <TopUnfocus touch="everywhere" />
      <SiteNav section="404" />
      <SiteFooter section="404" />
    </div>
  );
};

export default NotFound;

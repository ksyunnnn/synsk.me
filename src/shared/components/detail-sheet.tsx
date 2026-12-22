'use client';

import { Drawer } from '@base-ui/react/drawer';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  CoverContext,
  ExpandDetailButton,
  PaneToggle,
  useDetailPeek,
} from '@/shared/components/dash-panes';
import { SubmitButton, useReportPending } from '@/shared/components/submit-button';
import { cn } from '@/lib/utils';

/**
 * Split view の右のペイン（シングル）。広い画面では一覧の右に並べる。狭い画面では、選んだ 1 件が
 * あるときだけ、一覧の上に半分の高さで止まるシートとして出し、後ろの一覧を見せる（#366 の
 * 「モバイルでは、詳細を半分の高さで止まるシートで出す」、HIG Sheets、Adopting Liquid Glass）。
 *
 * 狭い画面のシートの操作は Base UI の Drawer に任せる（docs/SOFTWARE_DESIGN.md の「見た目と操作を
 * 分ける」、https://base-ui.com/react/components/drawer）。後ろの一覧で別の行を選び続けられるよう、
 * モーダルにしない（HIG Sheets の nonmodal view）。開いたらシートの見出しへ、閉じたら開いた行へ
 * フォーカスを移す（WCAG 2.2 SC 2.4.3）。直しかけは閉じても `DraftProvider` に残るため、閉じる前に
 * 確かめない。
 *
 * `?selected=` の URL を直接開いたときは、サーバーが描いた全体の高さの CSS だけのシートを、閉じる
 * まで使い続ける。Drawer に替えると詳細のフォームを描き直し、JavaScript が動く前に打った入力が
 * 消えるため。閉じた後に一覧で行を選ぶと、Drawer で半分の高さから開く。
 *
 * 主な操作（保存する）は、ペインの上端の末尾に置き、スクロールしても見えるようにする（HIG Layout の
 * 「Avoid placing controls or critical information at the bottom of a window」、HIG Toolbars の
 * 主な操作は 1 つで末尾）。広い画面ではペインの上の行、狭い画面ではシートの上の行に置く。
 * ペインが詳細のフォームの id を決め、`useDetailForm` でフォームに渡す。画面ごとに id を配線しない
 *
 * 広い画面で詳細の列を隠しているときは、選んだ 1 件を、一覧の右に重なるドロワー（peek）で出す。
 * 一覧の幅を変えず、一覧を操作し続けられるよう、モーダルにしない（Notion の Side peek、
 * https://www.notion.com/help/views-filters-and-sorts ）。ドロワーは一覧の上に浮く層なので、狭い画面の
 * 半分の高さのシートと同じくガラスにする（#388）。閉じるボタンと Esc で閉じる。上の行の「全体に
 * 広げる」で、一覧を隠して詳細を全体の幅で出す（Notion の「Click ⤡ at the top left to view in full
 * page mode.」https://www.notion.com/help/intro-to-databases ）。「詳細を隠す」を外すと、詳細の列に戻る
 */

/** ペインが決めた、詳細のフォームの id。ペインの外では無い */
const DetailFormContext = createContext<string | undefined>(undefined);

/** 詳細のフォームに付ける印。ペインの上の行の保存のボタンは、この印のフォームがあるときだけ出る */
const DETAIL_FORM_ATTRIBUTE = 'data-detail-form';

/**
 * 詳細のペインに置かれたフォームが、`<form>` に広げる属性。ペインの外では undefined を返し、
 * フォームは自分の下端に保存のボタンを置く。ペインの中では、上の行のボタンが `form` 属性で
 * この id を指して送る（JavaScript なしでも送れる）。送っているかは、引数の値で上の行のボタンに
 * 知らせる。値は `useActionState` の 3 つめの値を渡す
 */
export const useDetailForm = (pending: boolean) => {
  const id = useContext(DetailFormContext);
  useReportPending(id, pending);
  return id === undefined ? undefined : { id, [DETAIL_FORM_ATTRIBUTE]: '' };
};

/**
 * ペインの上の行の保存のボタン。フォームの外にあるので、`form` 属性でフォームの id を指して送る。
 * 詳細のフォームはどれも編集のフォームなので、文言は「保存する」に固定する。
 * 見た目は一覧のツールバーの主な操作と同じにする。詳細が無い（「この実績はありません」など）ときは
 * 出さない。判定は CSS の `:has()` で行い、JavaScript が動く前から合わせる
 */
const DetailSubmit = ({ form }: { form: string }) => (
  <SubmitButton
    form={form}
    className="hidden rounded-full bg-dash-accent px-4 py-1.5 text-dash-small font-medium text-dash-on-accent group-has-[[data-detail-form]]/detail:block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dash-focus"
  >
    保存する
  </SubmitButton>
);

/**
 * ⌘S（macOS 以外は Ctrl+S）で詳細のフォームを保存する（HIG Keyboards の標準のショートカット
 * 「Command-S: Save a new document or save a version of a document」）。保存のボタンは見た目の
 * 並びのとおりフォームより前にあり、最後の欄から Tab で進んでも届かない。本文のように Enter で送れない
 * 欄からも、戻らずに保存できるようにする。フォーカスが詳細のフォームの中にあるときだけ働き、
 * 送っている間は何もしない
 */
const useSaveShortcut = (formId: string, active: boolean) => {
  useEffect(() => {
    if (!active) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 's' || event.shiftKey || event.altKey) return;
      if (!(event.metaKey || event.ctrlKey) || event.isComposing) return;
      const form = document.getElementById(formId);
      if (!(form instanceof HTMLFormElement) || !form.contains(event.target as Node)) return;
      event.preventDefault();
      const button = document.querySelector<HTMLButtonElement>(
        `button[form="${CSS.escape(formId)}"]`,
      );
      if (button?.disabled) return;
      form.requestSubmit();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [formId, active]);
};

/**
 * 狭い画面の上の行で、保存のボタンが出るときの形。ボタンと同じく、詳細のフォームがあるかを CSS の
 * `:has()` で見る。フォームが無い（「この実績はありません」など）ときは、閉じるを末尾に置き、高さを取らない
 */
const SUBMIT_ROW_HEIGHT = 'group-has-[[data-detail-form]]/detail:min-h-12';
const CLOSE_BESIDE_SUBMIT =
  'right-3 group-has-[[data-detail-form]]/detail:right-auto group-has-[[data-detail-form]]/detail:left-3';

/** `globals.css` の `--breakpoint-lg`（976px）より狭い画面 */
const NARROW_QUERY = '(max-width: 975.98px)';

const subscribeNarrow = (onChange: () => void) => {
  const query = window.matchMedia(NARROW_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

/** 狭い画面か。サーバーと、描画を引き継ぐ前は広い画面として描く */
const useNarrow = () =>
  useSyncExternalStore(
    subscribeNarrow,
    () => window.matchMedia(NARROW_QUERY).matches,
    () => false,
  );

/**
 * 広い画面のドロワーが出入りする時間。狭い画面のシート（`NarrowSheet`）と同じ時間と曲線にし、
 * 画面の幅が変わっても動きの感じを揃える
 */
const PEEK_MS = 300;

/** 止まる高さ。半分（HIG Sheets の medium detent）と全体（large detent） */
const HALF = 0.55;
const FULL = 1;
const SNAP_POINTS = [HALF, FULL];

const subscribeNothing = () => () => {};

/** サーバーが描いた HTML を引き継いでいる描画か。引き継いだ後に置いた部品では false */
const useHydrating = () =>
  useSyncExternalStore(
    subscribeNothing,
    () => false,
    () => true,
  );

/**
 * 広い画面で、ペインの上端から画面の下端までの高さに収める。ペインより上に見出しやタブがある画面
 * （職務経歴書の中身）で、ペインの下端が画面の外に出て、末尾が隠れないようにする。上端の位置は
 * スクロールで変わる（一覧が長いとペインは留まる）ので、スクロールのたびに測り直す。列を隠すと
 * 上に戻すボタンの行が足され、スクロールしなくても上端が下がるので、ページの大きさが変わったときも
 * 測り直す
 */
const useFitToViewport = (ref: RefObject<HTMLElement | null>, active: boolean) => {
  useEffect(() => {
    const element = ref.current;
    if (!active || !element) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const top = Math.max(element.getBoundingClientRect().top, 0);
      element.style.setProperty('--pane-top', `${top}px`);
    };
    const schedule = () => {
      if (frame === 0) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    const resized = new ResizeObserver(schedule);
    resized.observe(document.body);
    const main = element.closest('main');
    if (main) resized.observe(main);
    return () => {
      resized.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      element.style.removeProperty('--pane-top');
    };
  }, [ref, active]);
};

/**
 * このタブのまま、この画面の別の URL へ移るクリックか。別のタブで開く（修飾キー・`target`・
 * `download`）、別のオリジン、同じ URL の中の移動（ハッシュだけ）は、移らないものとして扱う
 */
const navigatesHere = (event: MouseEvent) => {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
    return false;
  const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
  if (!(link instanceof HTMLAnchorElement)) return false;
  if ((link.target !== '' && link.target !== '_self') || link.hasAttribute('download'))
    return false;
  const to = new URL(link.href);
  return (
    to.origin === window.location.origin &&
    to.pathname + to.search !== window.location.pathname + window.location.search
  );
};

/** 閉じた後にフォーカスを戻す行。閉じると決めた時点で選んでいた行 */
const selectedRow = () => document.querySelector<HTMLElement>('main a[aria-current="true"]');

/**
 * 広い画面のドロワーを Esc で閉じる。メニューやダイアログが Esc を受けたとき（既定の動作を止めた
 * とき）と、変換の確定中は閉じない
 */
const useCloseOnEscape = (active: boolean, close: () => void) => {
  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  });
  useEffect(() => {
    if (!active) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return;
      closeRef.current();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [active]);
};

export const DetailSheet = ({
  open,
  closeHref,
  label,
  children,
}: {
  /** 選んだ 1 件があるか */
  open: boolean;
  /** 閉じたときの行き先。選んだ 1 件を外した一覧 */
  closeHref: string;
  label: string;
  children: ReactNode;
}) => {
  const formId = useId();
  const actions = open ? <DetailSubmit form={formId} /> : undefined;
  const narrow = useNarrow();
  const hydrating = useHydrating();
  const router = useRouter();
  // 広い画面で詳細の列を隠しているか。選んだ 1 件があるときだけ、ドロワーで出す
  const hiddenPane = useDetailPeek();
  const peek = hiddenPane && open && !narrow;
  const { setCovered } = useContext(CoverContext);
  const sectionRef = useRef<HTMLElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  // URL を直接開いて、選んだ 1 件があったか。閉じるまで CSS だけのシートを使い続ける
  const [direct, setDirect] = useState(open && hydrating);
  if (direct && !open) setDirect(false);
  // 狭い画面で全体の高さのシートが Sidebar と一覧を覆う間は、覆われた行へフォーカスが移らないようにする
  // （WCAG 2.2 SC 2.4.11）
  const covering = narrow && direct;
  useEffect(() => {
    setCovered(covering);
  }, [covering, setCovered]);
  // 直接開いたときは、描画を引き継いだ後に見出しへフォーカスを移す（WCAG 2.2 SC 2.4.3）
  const focused = useRef(false);
  useEffect(() => {
    if (!covering || focused.current) return;
    focused.current = true;
    const heading = sectionRef.current?.querySelector<HTMLElement>('h2');
    if (!heading) return;
    heading.tabIndex = -1;
    heading.focus();
  }, [covering]);
  // 閉じたら、選んでいた行へフォーカスを戻す
  useEffect(() => {
    if (open || !openerRef.current) return;
    openerRef.current.focus();
    openerRef.current = null;
  }, [open]);
  useFitToViewport(sectionRef, open && !narrow && !peek);
  useSaveShortcut(formId, open);
  // ドロワーを閉じ始めた URL。右へ出ていく動きを見せてから、選んだ 1 件を外した一覧へ移る。動きの
  // 間に、戻る・進む・リンクでこの画面の別の所へ移り始めたら、閉じるのをやめ、移った先を保つ。
  // 移り終える前に一覧へ移ると、移った先を上書きし、進む履歴も消すため。URL が変わったときもやめる
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const location = `${pathname}?${searchParams}`;
  const [leavingAt, setLeavingAt] = useState<string | null>(null);
  if (leavingAt !== null && leavingAt !== location) setLeavingAt(null);
  const leaving = leavingAt === location;
  useEffect(() => {
    if (!leaving) return;
    const stay = () => setLeavingAt(null);
    const onClick = (event: MouseEvent) => {
      if (navigatesHere(event)) stay();
    };
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // フォーカスを戻す行は、一覧へ移ると決まったここで持つ。やめたときに古い行を持ち越さない
    const timer = window.setTimeout(
      () => {
        openerRef.current = selectedRow();
        router.push(closeHref, { scroll: false });
      },
      reduced ? 0 : PEEK_MS,
    );
    window.addEventListener('popstate', stay);
    document.addEventListener('click', onClick, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('popstate', stay);
      document.removeEventListener('click', onClick, true);
    };
  }, [leaving, closeHref, router]);
  const closePeek = () => setLeavingAt(location);
  useCloseOnEscape(peek && !leaving, closePeek);
  if (narrow && !direct)
    return (
      <NarrowSheet open={open} closeHref={closeHref} label={label} actions={actions}>
        <DetailFormContext value={formId}>{children}</DetailFormContext>
      </NarrowSheet>
    );
  return (
    <section
      ref={sectionRef}
      aria-label={label}
      // 出ていく間のドロワーは操作を受けない。閉じると決めた後に、中の「全体に広げる」や
      // 「詳細を隠す」で見せ方を変えても、予約した移動で一覧へ移ってしまうため
      inert={peek && leaving}
      className={cn(
        // 留めたツールバーの下に、フォーカスを移した入力が隠れないようにする（WCAG 2.2 SC 2.4.11）
        'group/detail min-w-0 dash-lg:sticky dash-lg:top-4 dash-lg:block dash-lg:max-h-[calc(100dvh-var(--pane-top,1rem)-1rem)] dash-lg:scroll-pt-20 dash-lg:overflow-y-auto dash-lg:rounded-3xl dash-lg:p-0',
        peek
          ? 'glass'
          : 'dash-lg:border-0 dash-lg:bg-dash-surface dash-lg:shadow-none dash-lg:backdrop-filter-none',
        // 狭い画面でこの形が出るのは、URL を直接開いたときだけ。全体の高さで一覧を覆う。広い画面では
        // fixed を外して sticky に戻し、ページをスクロールしてもペインの上端のツールバーを見せる
        open
          ? 'fixed inset-x-0 bottom-0 z-30 flex h-[calc(100dvh-1rem)] flex-col overflow-hidden rounded-t-3xl max-dash-lg:bg-dash-surface dash-lg:sticky dash-lg:inset-x-auto dash-lg:bottom-auto dash-lg:h-auto dash-lg:flex-none dash-lg:overflow-y-auto'
          : 'hidden',
        // 詳細の列を隠しているときは、選んだ 1 件が無ければ出さない
        hiddenPane && !open && 'dash-lg:hidden',
        // 一覧の右に重なるドロワー。幅は詳細の列の上限と同じにし、画面からはみ出さない。上の行を
        // 留め、本文だけをスクロールする（ガラスの上の行に本文が透けて重ならないようにする）
        peek &&
          'dash-lg:fixed dash-lg:top-4 dash-lg:right-4 dash-lg:bottom-4 dash-lg:left-auto dash-lg:z-30 dash-lg:flex dash-lg:h-auto dash-lg:max-h-none dash-lg:w-[clamp(600px,50vw,960px)] dash-lg:max-w-[calc(100vw-2rem)] dash-lg:flex-col dash-lg:overflow-hidden',
        // 右から入り、右へ出ていく。入りは表示になった瞬間の位置（@starting-style）から動かす
        peek &&
          'dash-lg:transition-[translate] dash-lg:duration-300 dash-lg:ease-[cubic-bezier(0.32,0.72,0,1)] dash-lg:starting:translate-x-[calc(100%+1rem)] motion-reduce:transition-none',
        peek && leaving && 'dash-lg:translate-x-[calc(100%+1rem)]',
      )}
    >
      {open && (
        <div
          className={cn(
            'relative flex shrink-0 items-center justify-center px-4 pt-2 pb-1 dash-lg:hidden',
            // 主な操作のボタンが、下の見出しに重ならない高さを取る。ボタンは詳細のフォームが
            // あるときだけ出る（DetailSubmit）ので、高さも同じ条件で取る
            actions && SUBMIT_ROW_HEIGHT,
          )}
        >
          <span aria-hidden className="h-6 w-16" />
          <Link
            href={closeHref}
            scroll={false}
            onClick={() => {
              openerRef.current = selectedRow();
              // 戻す先の行にフォーカスを移せるよう、移る前に一覧の inert を外す
              setCovered(false);
            }}
            className={cn(
              'absolute top-2 rounded-full px-3 py-1 text-dash-small text-dash-text-secondary hover:bg-dash-text/5 focus-visible:outline-2 focus-visible:outline-dash-focus',
              actions ? CLOSE_BESIDE_SUBMIT : 'right-3',
            )}
          >
            閉じる
          </Link>
          {actions && <div className="absolute top-1.5 right-3 flex">{actions}</div>}
        </div>
      )}
      {/* 広い画面のペインの上の行。詳細の列を隠すボタンと、末尾に主な操作を置く。ガラスのバーに
          しない。一覧の列を隠すボタンは、一覧のツールバーが持つ */}
      <div
        className={cn(
          'z-10 hidden shrink-0 items-center justify-end gap-2 px-4 pt-3 pb-2 dash-lg:flex',
          peek ? 'relative' : 'sticky top-0 bg-dash-surface',
        )}
      >
        {/* ドロワーでは、見せ方の操作を先頭にまとめ、末尾には主な操作だけを置く（HIG Toolbars の
            「Elements that let people return to the previous document and show or hide a sidebar
            appear at the far leading edge」「put it on the trailing side of the toolbar」） */}
        {peek ? (
          <div className="mr-auto flex items-center gap-1">
            {/* 閉じるは文字でなく印にする（HIG Toolbars の「Prefer the standard symbols for each, and
                don't use a text label that says Back or Close.」） */}
            <Link
              href={closeHref}
              scroll={false}
              onClick={(event) => {
                event.preventDefault();
                closePeek();
              }}
              aria-label="閉じる"
              title="閉じる"
              className="flex size-8 shrink-0 items-center justify-center rounded-lg text-dash-text-secondary hover:bg-dash-text/5 focus-visible:outline-2 focus-visible:outline-dash-focus"
            >
              <svg
                aria-hidden
                viewBox="0 0 24 24"
                className="size-[18px]"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </Link>
            <ExpandDetailButton />
            <PaneToggle pane="detail" className="flex" />
          </div>
        ) : (
          <PaneToggle pane="detail" className="flex" />
        )}
        {actions}
      </div>
      {/* 一覧を隠して幅が広がっても、入力の行を読める長さに留める */}
      <div
        className={cn(
          'mx-auto min-h-0 w-full flex-1 overflow-y-auto px-4 pb-6 dash-lg:px-6 dash-lg:pt-2 dash-lg:pb-6',
          peek
            ? 'dash-lg:scroll-pt-4 dash-lg:overflow-y-auto'
            : 'max-w-3xl dash-lg:overflow-visible',
        )}
      >
        <DetailFormContext value={formId}>{children}</DetailFormContext>
      </div>
    </section>
  );
};

/** 狭い画面のシート。開閉は URL の選んだ 1 件に従い、閉じたら選んだ 1 件を外した一覧へ移る */
const NarrowSheet = ({
  open,
  closeHref,
  label,
  actions,
  children,
}: {
  open: boolean;
  closeHref: string;
  label: string;
  actions?: ReactNode;
  children: ReactNode;
}) => {
  const router = useRouter();
  const popupRef = useRef<HTMLDivElement>(null);
  /** 閉じたときにフォーカスを戻す行。閉じると決めた時点で選んでいた行 */
  const openerRef = useRef<HTMLElement | null>(null);
  // URL が変わる前に閉じ始められるよう、開いているかを手元にも持つ
  const [shown, setShown] = useState(open);
  const [snapPoint, setSnapPoint] = useState<Drawer.Root.SnapPoint | null>(HALF);
  // URL の選んだ 1 件が変わったら、それに合わせる。開くときは半分の高さから始める
  // （https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes）
  const [previousOpen, setPreviousOpen] = useState(open);
  if (open !== previousOpen) {
    setPreviousOpen(open);
    setShown(open);
    if (open) setSnapPoint(HALF);
  }
  const expanded = snapPoint === FULL;
  // 全体の高さの間は、覆われた Sidebar と一覧を inert にする（WCAG 2.2 SC 2.4.11）。半分の高さでは
  // モーダルにしないため、後ろも操作できる
  const { setCovered } = useContext(CoverContext);
  const covering = shown && expanded;
  useEffect(() => {
    setCovered(covering);
    return () => setCovered(false);
  }, [covering, setCovered]);

  return (
    <Drawer.Root
      open={shown}
      onOpenChange={(next) => {
        if (next) return;
        openerRef.current = selectedRow();
        // 戻す先の行にフォーカスを移せるよう、閉じ始める前に inert を外す
        setCovered(false);
        setShown(false);
        router.push(closeHref, { scroll: false });
      }}
      modal={false}
      disablePointerDismissal
      snapPoints={SNAP_POINTS}
      snapPoint={snapPoint}
      onSnapPointChange={setSnapPoint}
    >
      <Drawer.Portal className="palette-dash">
        <Drawer.Viewport className="pointer-events-none fixed inset-0 z-30 flex items-end">
          <Drawer.Popup
            ref={popupRef}
            aria-label={label}
            initialFocus={() => {
              // 見出しを読み上げの起点にする。見出しが無ければ既定（最初の操作できる要素）
              const heading = popupRef.current?.querySelector<HTMLElement>('h2');
              if (!heading) return true;
              heading.tabIndex = -1;
              return heading;
            }}
            finalFocus={() => openerRef.current ?? true}
            className={cn(
              'group/detail pointer-events-auto flex h-[calc(100dvh-1rem)] w-full flex-col overflow-hidden rounded-t-3xl outline-none',
              '[transform:translateY(calc(var(--drawer-snap-point-offset)+var(--drawer-swipe-movement-y)))]',
              // 半分の高さでも本文の下端までスクロールできるよう、画面の外に出た分を下に空ける
              '[padding-bottom:max(0px,calc(var(--drawer-snap-point-offset)+var(--drawer-swipe-movement-y)))]',
              'data-starting-style:[padding-bottom:0] data-ending-style:[padding-bottom:0]',
              'transition-[transform,background-color] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none data-swiping:select-none',
              'data-ending-style:[transform:translateY(100%)] data-starting-style:[transform:translateY(100%)]',
              // 広げると不透明にし、本文を読みやすくする（Adopting Liquid Glass）
              expanded ? 'bg-dash-surface' : 'glass',
            )}
          >
            <div
              className={cn(
                'relative flex shrink-0 items-center justify-center px-4 pt-2 pb-1',
                actions && SUBMIT_ROW_HEIGHT,
              )}
            >
              {/* つまみ。引いて高さを変え、押すと高さを切り替える（HIG Sheets の grabber） */}
              <button
                type="button"
                onClick={() => setSnapPoint(expanded ? HALF : FULL)}
                aria-expanded={expanded}
                className="flex h-6 w-16 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-dash-focus"
              >
                <span aria-hidden className="h-1.5 w-10 rounded-full bg-dash-text/25" />
                <span className="sr-only">
                  {expanded ? '半分の高さにする' : '全体の高さにする'}
                </span>
              </button>
              {/* 主な操作が出るときは、閉じるを先頭に、主な操作を末尾に置く */}
              <Drawer.Close
                className={cn(
                  'absolute top-2 rounded-full px-3 py-1 text-dash-small text-dash-text-secondary hover:bg-dash-text/5 focus-visible:outline-2 focus-visible:outline-dash-focus',
                  actions ? CLOSE_BESIDE_SUBMIT : 'right-3',
                )}
              >
                閉じる
              </Drawer.Close>
              {actions && <div className="absolute top-1.5 right-3 flex">{actions}</div>}
            </div>
            <Drawer.Content className="min-h-0 flex-1 touch-auto overflow-y-auto overscroll-contain px-4 pb-6">
              {children}
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
};

/**
 * 画面に出す拍手の数。サーバーの数と、返事を待つ間に打った分を分けて持つ。
 *
 * 返事を待つ間に読んだサーバーの数には、待っている拍手が入っているかを見分けられない。そのため、
 * サーバーの数を変えるのは、待っている拍手が無くなったときだけにする
 */
export type ClapCount = {
  /** サーバーの数。まだ分からなければ null */
  confirmed: number | null;
  /** 返事を待っている拍手の数 */
  pending: number;
  /** 待っている拍手が無くなるまでに打ち、失敗していない数 */
  struck: number;
  /** 待っている拍手が無くなるまでに届いた返事の、最も大きい数 */
  answered: number | null;
};

export type ClapCountEvent =
  /** サーバーの数を読んだ */
  | { type: 'read'; count: number }
  /** 拍手を送った */
  | { type: 'sent' }
  /** 手が打ち合わさった */
  | { type: 'struck' }
  /** 拍手が届いた。数は足した後のサーバーの数。打った後に渡す */
  | { type: 'accepted'; count: number }
  /** 拍手が届かなかった。打った後に渡す */
  | { type: 'rejected' };

export const INITIAL_CLAP_COUNT: ClapCount = {
  confirmed: null,
  pending: 0,
  struck: 0,
  answered: null,
};

/** サーバーの数は減らないので、大きい方が新しい */
const newer = (a: number | null, b: number | null) =>
  a === null || b === null ? (a ?? b) : Math.max(a, b);

/** 待っている拍手が無くなったら、打った分を手放し、サーバーの数にする */
const settle = (state: ClapCount): ClapCount =>
  state.pending > 0
    ? state
    : { ...INITIAL_CLAP_COUNT, confirmed: newer(state.confirmed, state.answered) };

export const nextClapCount = (state: ClapCount, event: ClapCountEvent): ClapCount => {
  switch (event.type) {
    case 'read':
      return state.pending > 0
        ? state
        : { ...state, confirmed: newer(state.confirmed, event.count) };
    case 'sent':
      return { ...state, pending: state.pending + 1 };
    case 'struck':
      return { ...state, struck: state.struck + 1 };
    case 'accepted':
      return settle({
        ...state,
        pending: state.pending - 1,
        answered: newer(state.answered, event.count),
      });
    case 'rejected':
      return settle({ ...state, pending: state.pending - 1, struck: state.struck - 1 });
  }
};

/** 画面に出す数。サーバーの数が分からなければ null */
export const shownClapCount = ({ confirmed, struck }: ClapCount) =>
  confirmed === null ? null : confirmed + struck;

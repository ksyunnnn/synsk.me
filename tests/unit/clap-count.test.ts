import { describe, expect, it } from 'vitest';
import {
  INITIAL_CLAP_COUNT,
  nextClapCount,
  shownClapCount,
  type ClapCountEvent,
} from '@/features/note/domain/clap-count';

/** 出来事を順に渡し、出来事ごとに画面に出る数を並べる */
const shownAfter = (...events: ClapCountEvent[]) => {
  let state = INITIAL_CLAP_COUNT;
  return events.map((event) => {
    state = nextClapCount(state, event);
    return shownClapCount(state);
  });
};

const read = (count: number) => ({ type: 'read', count }) as const;
const accepted = (count: number) => ({ type: 'accepted', count }) as const;
const SENT = { type: 'sent' } as const;
const STRUCK = { type: 'struck' } as const;
const REJECTED = { type: 'rejected' } as const;

describe('画面に出す拍手の数（specs/003-note の FR-035）', () => {
  it('打ったときに 1 増え、返事が届いても変わらない', () => {
    expect(shownAfter(read(5), SENT, STRUCK, accepted(6))).toEqual([5, 5, 6, 6]);
  });

  it('送れなければ元の数に戻す', () => {
    expect(shownAfter(read(5), SENT, STRUCK, REJECTED)).toEqual([5, 5, 6, 5]);
  });

  it('数が届く前に打った拍手が失敗しても、サーバーの数より減らない', () => {
    expect(shownAfter(SENT, STRUCK, read(0), REJECTED, read(0))).toEqual([
      null,
      null,
      null,
      null,
      0,
    ]);
  });

  it('送った拍手をすでに含む数が先に届いても、二重に数えない', () => {
    expect(shownAfter(SENT, read(6), STRUCK, accepted(6))).toEqual([null, null, null, 6]);
  });

  it('続けて送った拍手は、返事の順が入れ替わっても増えるだけで、最後にサーバーの数になる', () => {
    expect(shownAfter(read(5), SENT, STRUCK, SENT, STRUCK, accepted(7), accepted(6))).toEqual([
      5, 5, 6, 6, 7, 7, 7,
    ]);
  });

  it('続けて送った中の 1 つが失敗したら、その分だけ戻す', () => {
    expect(shownAfter(read(5), SENT, STRUCK, SENT, STRUCK, REJECTED, accepted(6))).toEqual([
      5, 5, 6, 6, 7, 6, 6,
    ]);
  });

  it('ほかの人の拍手は、待っている拍手が無くなったときに入る', () => {
    expect(shownAfter(read(5), SENT, STRUCK, accepted(9))).toEqual([5, 5, 6, 9]);
  });
});

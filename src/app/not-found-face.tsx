'use client';

import { SmileyXEyes } from '@phosphor-icons/react/dist/ssr/SmileyXEyes';
import { useEffect, useRef } from 'react';

/*
 * 404 の顔。最初は not-found.css の動きで落ちてきて止まる。画面のどこかを押すと、押した所から顔へ向かう向きに、
 * 足で蹴ったように飛ぶ。重さは最初の動きと同じ（画面の高さの 0.7 倍を 0.7 秒で落ちる）。地面（0 と 4 の足元の
 * 高さ）で跳ねて弱まり、転がって止まる。左右の壁は画面の端。止まったら、最初の動きと同じく、止まる・空回り・
 * 転がるで 0 と 4 の足元へ戻る。足元に近い所で止まったときほど、止まる・空回りを短く小さくし、ゆっくり戻る。
 * 動きを減らす設定では蹴らない（design/DESIGN.md の Motion）
 */

/** 見えている輪の外側の半径（字の大きさに対する比）。転がる長さと回る角度を結ぶ */
const RADIUS = 0.072;
/** 顔の大きさと、0 と 4 の足元での位置（字の大きさに対する比。not-found.tsx の size・left と同じ） */
const SIZE = 0.17;
const LEFT = 1.06;
/** 足元に戻ったときの向き */
const HOME_DEG = 24;
/** 真上へ蹴ったときに上がる高さ（画面の高さに対する比） */
const KICK_HEIGHT = 0.3;
/** 地面と壁で跳ね返る強さ（当たる前の速さに対する比） */
const GROUND_BOUNCE = 0.45;
const WALL_BOUNCE = 0.6;
/** 跳ね返りがこの高さ（px）より低くなったら、跳ねずに転がる */
const MIN_HOP = 2;
/** 転がる間の減り方（重さに対する比） */
const ROLL_DRAG = 0.35;
/** この速さ（px/s）より遅くなったら止まる */
const STOP_SPEED = 8;
/**
 * 戻るときの、止まる・空回りの長さ（ms）。足元から NEAR（字の大きさに対する比）より遠いときは長いほう、
 * 近いほど短いほうへ寄せる。転がるのは、距離によらず design/DESIGN.md の motion.breathe
 */
const NEAR = 1.2;
const HOLD = [300, 700] as const;
const SPIN = [250, 600] as const;
const ROLL = 1800;

type Pose = { x: number; y: number; deg: number };
type Motion = Pose & { vx: number; vy: number; spin: number };
type Return = { from: Pose; spin: number; hold: number; spinFor: number; start: number };

const easeIn = (t: number) => t * t * t;
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const toDeg = (rad: number) => (rad * 180) / Math.PI;
const between = ([short, long]: readonly [number, number], k: number) => short + (long - short) * k;

export const NotFoundFace = ({ className }: { className: string }) => {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const face = ref.current;
    const sheet = face?.parentElement;
    if (!face || !sheet) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let pose: Pose | null = null;
    let motion: Motion | null = null;
    let back: Return | null = null;
    let frame = 0;
    let last = 0;

    const em = () => parseFloat(getComputedStyle(sheet).fontSize);
    const gravity = () => (2 * 0.7 * window.innerHeight) / 0.7 ** 2;
    const radius = () => RADIUS * em();
    // 0 と 4 の足元にいるときの、顔の中心の横の位置（画面の座標）
    const homeX = () => sheet.getBoundingClientRect().left + (LEFT + SIZE / 2) * em();

    const draw = ({ x, y, deg }: Pose) => {
      face.style.transform = `translateX(${x}px) rotate(${deg}deg)`;
      face.style.translate = `0 ${y}px`;
    };

    // 最初の動き（CSS）の途中でも、今の位置と向きを読み、そこから JavaScript で動かす
    const takeOver = (): Pose => {
      if (pose) return pose;
      const style = getComputedStyle(face);
      const m = new DOMMatrix(style.transform);
      const y = style.translate === 'none' ? 0 : parseFloat(style.translate.split(' ')[1] ?? '0');
      const current = { x: m.e, y, deg: toDeg(Math.atan2(m.b, m.a)) };
      face.style.animation = 'none';
      draw(current);
      return current;
    };

    // 戻る：止まる・空回り・転がる。着いたときの向きが HOME_DEG になるよう、空回りで向きを合わせる。
    // 遠いときは、合わせる分に 1 回転を足して、ためを大きくする
    const startReturn = (now: number, from: Pose) => {
      const k = Math.min(1, Math.abs(from.x) / (NEAR * em()));
      const turn = toDeg(-from.x / radius());
      const sign = from.x > 0 ? -1 : 1;
      const rest = (((HOME_DEG - from.deg - turn) % 360) + 360) % 360;
      const extra = k > 0.5 ? 360 : 0;
      const spin = sign > 0 ? rest + extra : rest - 360 - extra;
      back = { from, spin, hold: between(HOLD, k), spinFor: between(SPIN, k), start: now };
    };

    const stepReturn = (now: number): boolean => {
      if (!back) return false;
      const { from, spin, hold, spinFor, start } = back;
      const t = now - start;
      if (t < hold) return true;
      if (t < hold + spinFor) {
        pose = { ...from, deg: from.deg + spin * easeIn((t - hold) / spinFor) };
      } else {
        const p = Math.min(1, (t - hold - spinFor) / ROLL);
        const x = from.x * (1 - easeOut(p));
        pose = { x, y: 0, deg: from.deg + spin + toDeg((x - from.x) / radius()) };
        if (p === 1) {
          pose = { x: 0, y: 0, deg: HOME_DEG };
          back = null;
        }
      }
      draw(pose);
      return back !== null;
    };

    const stepMotion = (dt: number, now: number): boolean => {
      if (!motion) return false;
      const g = gravity();
      const r = radius();
      const m = motion;
      m.vy += g * dt;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      // 地面。下へ動いて当たったときだけ。速く当たれば跳ね、遅ければ転がる
      if (m.y >= 0 && m.vy >= 0) {
        m.y = 0;
        m.vy = m.vy * GROUND_BOUNCE > Math.sqrt(2 * g * MIN_HOP) ? -m.vy * GROUND_BOUNCE : 0;
      }
      const onGround = m.y === 0 && m.vy === 0;
      if (onGround) {
        const drag = ROLL_DRAG * g * dt;
        m.vx = Math.abs(m.vx) <= drag ? 0 : m.vx - Math.sign(m.vx) * drag;
        m.spin = toDeg(m.vx / r);
      }
      // 壁は画面の端
      const center = homeX() + m.x;
      if (center - r < 0 || center + r > window.innerWidth) {
        m.x = center - r < 0 ? r - homeX() : window.innerWidth - r - homeX();
        m.vx = -m.vx * WALL_BOUNCE;
        if (onGround) m.spin = toDeg(m.vx / r);
      }
      m.deg += m.spin * dt;
      pose = { x: m.x, y: m.y, deg: m.deg };
      draw(pose);
      if (onGround && Math.abs(m.vx) < STOP_SPEED) {
        motion = null;
        startReturn(now, pose);
      }
      return true;
    };

    const tick = (now: number) => {
      // 押した時刻より前の時刻でコマが来ることがあるので、0 より小さくしない
      const dt = Math.min(Math.max(0, (now - last) / 1000), 1 / 30);
      last = now;
      const moving = stepMotion(dt, now) || stepReturn(now);
      frame = moving ? requestAnimationFrame(tick) : 0;
    };

    // 押した所から顔の中心へ向かう向きに蹴る。速さは、真上へ蹴ったときに KICK_HEIGHT まで上がる速さ
    const kick = (event: PointerEvent) => {
      const from = takeOver();
      const box = face.getBoundingClientRect();
      const dx = box.left + box.width / 2 - event.clientX;
      const dy = box.top + box.height / 2 - event.clientY;
      const length = Math.hypot(dx, dy);
      const [ux, uy] = length < 1 ? [0, -1] : [dx / length, dy / length];
      const speed = Math.sqrt(2 * gravity() * KICK_HEIGHT * window.innerHeight);
      const vx = ux * speed;
      back = null;
      motion = { ...from, vx, vy: uy * speed, spin: toDeg(vx / radius()) };
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };

    window.addEventListener('pointerdown', kick);
    return () => {
      window.removeEventListener('pointerdown', kick);
      cancelAnimationFrame(frame);
    };
  }, []);

  return <SmileyXEyes ref={ref} weight="bold" className={className} />;
};

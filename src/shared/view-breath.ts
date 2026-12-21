/** 視界の端を一度だけ浅く深めるよう知らせる。受けるのは詳細ページの視界（src/app/_top/reading-view.tsx） */
export const VIEW_BREATH = 'view:breath';
export const breatheView = () => window.dispatchEvent(new Event(VIEW_BREATH));

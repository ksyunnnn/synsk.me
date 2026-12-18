'use client';

import { useEffect } from 'react';

/**
 * 受け取った値を、ブラウザのコンソールに JSON で出す。画面には何も描かない。表示をまだ作っていない
 * データが、ページまで届いているかを確かめるために置く（#460）
 */
export const ConsoleJson = ({ label, value }: { label: string; value: unknown }) => {
  const json = JSON.stringify(value, null, 2);
  useEffect(() => {
    // コンソールに出すことがこの部品の役目
    // eslint-disable-next-line no-console
    console.info(label, json);
  }, [label, json]);
  return null;
};

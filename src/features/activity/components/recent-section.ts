/** 上下の印：中央に、24px の短い罫を文字から 18px 離して置く */
const MARKS =
  'before:absolute before:-top-[18px] before:left-[calc(50%-12px)] before:h-px before:w-[24px] before:bg-separator after:absolute after:-bottom-[18px] after:left-[calc(50%-12px)] after:h-px after:w-[24px] after:bg-separator';

/** 直近のアクティビティの区画の呼び名と印 */
export const RECENT_SECTION = {
  'aria-label': '直近のアクティビティ',
  className: `relative ${MARKS}`,
};
/** 文を流し込む段落の組み */
export const RECENT_TEXT = 'text-justify font-recent text-recent';

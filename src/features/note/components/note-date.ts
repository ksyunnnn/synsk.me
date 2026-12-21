/** 日時を、日本の時刻の `2026-12-19 13:58` の形で出す。トップのカードの日付と同じ並び */
export const formatNoteDateTime = (dateTime: string) =>
  new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Tokyo',
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(dateTime));
export const formatNoteDate = (dateTime: string) => formatNoteDateTime(dateTime).slice(0, 10);

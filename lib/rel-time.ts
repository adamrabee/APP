/** "الآن" / "قبل 5 د" / "قبل 3 س" / "قبل 2 يوم". */
export function relTime(ts: number | string) {
  const s = (Date.now() - new Date(ts).getTime()) / 1000;
  if (s < 60) return 'الآن';
  if (s < 3600) return `قبل ${Math.floor(s / 60)} د`;
  if (s < 86400) return `قبل ${Math.floor(s / 3600)} س`;
  return `قبل ${Math.floor(s / 86400)} يوم`;
}

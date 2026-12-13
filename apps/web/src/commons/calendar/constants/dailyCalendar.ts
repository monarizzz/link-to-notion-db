/* DailyCalendar の寸法・時間の定数 */

/** 0:00 の線より上の余白（px） */
export const PADDING_TOP = 24;
/** これより低い予定は、時刻とタイトルを横に並べる */
export const STACK_MIN_HEIGHT = 40;
export const MIN_EVENT_HEIGHT = 16;
/** text-xs の時刻ラベル 1 行の高さ（px） */
export const LABEL_HEIGHT = 16;
export const MINUTE_MS = 60 * 1000;

export const TZ = "Asia/Tokyo";

/** カレンダーに表示する時間数 */
export const HOURS_PER_DAY = 24;
/** ドラッグで選ぶ時間帯の刻み（分）。クリック・タップだけならこの長さで選ぶ */
export const SNAP_MINUTES = 15;
/** タップとみなす指の移動量の上限（px）。これより動いたらスクロールとみなす */
export const TAP_TOLERANCE = 8;

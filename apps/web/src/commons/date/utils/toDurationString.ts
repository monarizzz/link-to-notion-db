/** 経過時間（ミリ秒）を、time タグの datetime に書ける期間の形式（例: PT1H30M0S）にする */
export const toDurationString = (ms: number) => {
  const totalSeconds = Math.floor(Math.max(ms, 0) / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `PT${hours}H${minutes}M${seconds}S`;
};

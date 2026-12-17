import { formatTime } from "@/commons/calendar/utils/formatTime";
import { toY } from "@/commons/calendar/utils/toY";

type Props = {
  now: number;
  from: number;
  hourHeight: number;
};

/** 現在時刻のテキスト */
const NowLabel = ({ now, from, hourHeight }: Props) => (
  <time
    dateTime={new Date(now).toISOString()}
    className="absolute left-2 -translate-y-1/2 bg-(--background-2) text-xs text-accent-lime"
    style={{ top: toY(now, from, hourHeight) }}
  >
    {formatTime(now)}
  </time>
);

export default NowLabel;

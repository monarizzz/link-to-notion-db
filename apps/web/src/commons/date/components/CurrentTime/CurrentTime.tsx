"use client";

import dayjs from "dayjs";
import { useEffect, useState } from "react";

import "@/libs/dayjs/config";
import { getCurrent } from "../../utils/getCurrent";
import { toDurationString } from "../../utils/toDurationString";

type Props = {
  /** 計測の開始時刻。渡すと、現在時刻の代わりに経過時間を出す */
  start?: string;
  /** 計測を止めた時刻。start と一緒に渡すと、経過時間をこの時刻で止める */
  end?: string;
};

const CurrentTime = ({ start, end }: Props) => {
  const [time, setTime] = useState(getCurrent("HH:mm"));
  const [, setTick] = useState(1);

  const isStopped = Boolean(start && end);

  useEffect(() => {
    if (isStopped) return;

    const interval = setInterval(() => {
      setTime(getCurrent("HH:mm"));
      setTick((t) => t + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [isStopped]);

  /** 開始からの経過時間（ミリ秒）。end が無ければ今まで */
  const elapsed = dayjs(end).diff(dayjs(start));

  return (
    <span
      className="font-bold -tracking-[4px] text-foreground"
      style={{ fontSize: "clamp(6rem, 15vw, 8rem)" }}
    >
      {start ? (
        <time dateTime={toDurationString(elapsed)}>
          {dayjs.duration(elapsed).format("HH:mm:ss")}
        </time>
      ) : (
        <time dateTime={time}>{time}</time>
      )}
    </span>
  );
};

export default CurrentTime;

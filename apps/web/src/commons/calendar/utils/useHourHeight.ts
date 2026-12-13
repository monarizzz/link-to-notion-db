import { useEffect, useRef, useState } from "react";

import {
  HOURS_PER_DAY,
  PADDING_TOP,
} from "@/commons/calendar/constants/dailyCalendar";

/** 24:00 の線より下の余白（px） */
const PADDING_BOTTOM = 8;

/** 返す ref を付けた要素の高さに 24 時間分が収まるよう、1 時間あたりの高さ（px）を求める */
export const useHourHeight = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [hourHeight, setHourHeight] = useState<number | null>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) =>
      setHourHeight(
        (entry.contentRect.height - PADDING_TOP - PADDING_BOTTOM) /
          HOURS_PER_DAY,
      ),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return { ref, hourHeight };
};

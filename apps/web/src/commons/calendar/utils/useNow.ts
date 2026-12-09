import { useEffect, useState } from "react";

import { MINUTE_MS } from "@/commons/calendar/constants/dailyCalendar";

/** 1 分ごとに更新する */
export const useNow = () => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), MINUTE_MS);
    return () => clearInterval(interval);
  }, []);

  return now;
};

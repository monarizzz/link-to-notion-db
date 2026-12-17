"use client";

import dayjs from "dayjs";
import { useEffect, useState } from "react";

import "@/libs/dayjs/config";
import { getCurrent } from "../../utils/getCurrent";

type Props = {
  color: string;
  fontSizeProps: string;
  letterSpacingProps: string;
  format: "YYYY.MM.DD" | "M月 D日";
  bold?: boolean;
};

const CurrentDate = ({
  color,
  fontSizeProps,
  letterSpacingProps,
  format,
  bold,
}: Props) => {
  /** 今日の日付（YYYY-MM-DD）。time タグの datetime にそのまま使う */
  const [date, setDate] = useState(getCurrent("YYYY-MM-DD"));

  useEffect(() => {
    const interval = setInterval(() => {
      setDate(getCurrent("YYYY-MM-DD"));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div
      className="font-dm-sans text-sm tracking-[2px]"
      style={{
        color: color,
        fontSize: fontSizeProps,
        letterSpacing: letterSpacingProps,
        fontWeight: bold ? "bold" : undefined,
      }}
    >
      <time dateTime={date}>{dayjs(date).format(format)}</time>
    </div>
  );
};

export default CurrentDate;

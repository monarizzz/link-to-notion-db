"use client";

import { useEffect, useState } from "react";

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
  const [date, setDate] = useState(getCurrent(format));
  /** time タグの datetime に書く、今日の日付（YYYY-MM-DD） */
  const [dateTime, setDateTime] = useState(getCurrent("YYYY-MM-DD"));

  useEffect(() => {
    const interval = setInterval(() => {
      setDate(getCurrent(format));
      setDateTime(getCurrent("YYYY-MM-DD"));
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
      <time dateTime={dateTime}>{date}</time>
    </div>
  );
};

export default CurrentDate;

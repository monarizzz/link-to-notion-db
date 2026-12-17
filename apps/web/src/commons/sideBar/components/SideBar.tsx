import { useId } from "react";

import CurrentDate from "@/commons/date/components/CurrentDate/CurrentDate";
import CommonSeparator from "@/commons/layout/components/CommonSeparator/CommonSeparator";
import type { WorkRecord } from "@/infra/client";

type Props = {
  today: WorkRecord[];
  /** 集計する範囲（エポックミリ秒、to は含まない）。範囲の外にはみ出した分は数えない */
  range: { from: number; to: number };
};

const SideBar = ({ today, range }: Props) => {
  const headingId = useId();
  const eventsWithTotal = today.map((record) => {
    const start = Math.max(Date.parse(record.started_at), range.from);
    const end = Math.min(Date.parse(record.ended_at), range.to);

    const total =
      Math.round((Math.max(end - start, 0) / (60 * 60 * 1000)) * 100) / 100;
    return { ...record, total };
  });

  const dayWorkTimeTotalHours = eventsWithTotal.reduce(
    (acc, event) => acc + event.total,
    0,
  );
  const dayWorkHours = Math.floor(dayWorkTimeTotalHours);
  const dayWorkMinutes = Math.round(
    (dayWorkTimeTotalHours - dayWorkHours) * 60,
  );
  return (
    <aside
      aria-labelledby={headingId}
      className="min-w-[15vw] gap-5 rounded-r-3xl border-t border-r border-b border-[#ffffff25] bg-[#ffffff0a] px-7 py-5 text-[34px] md:min-h-[70vh]"
    >
      {/* 元の span と同じく、行の高さを SideBar の文字の大きさに合わせるため inline にする */}
      <h2
        id={headingId}
        className="inline text-2xs leading-0.5 font-semibold text-primary-foreground"
      >
        TODAY
      </h2>
      <CurrentDate
        color={"var(--foreground)"}
        fontSizeProps={"18px"}
        letterSpacingProps={"0px"}
        bold
        format="M月 D日"
      />
      <div className="py-2.5">
        <CommonSeparator />
      </div>
      <div>
        <dl>
          {/* 元の span と同じく、行の高さを SideBar の文字の大きさに合わせるため inline にする */}
          <dt className="inline text-2xs font-bold text-primary-foreground">
            作業時間
          </dt>
          <dd className="text-[34px] font-bold tracking-[-1px] text-foreground">
            {dayWorkHours !== 0 ? <span>{dayWorkHours}h </span> : null}
            <span> {dayWorkMinutes}m</span>
          </dd>
        </dl>
        <div className="py-2.5">
          <CommonSeparator />
        </div>
      </div>
      <div>
        <span className="text-2xs leading-0.5 font-semibold text-primary-foreground"></span>
        <div className="py-2.5">
          <CommonSeparator />
        </div>
      </div>
    </aside>
  );
};

export default SideBar;

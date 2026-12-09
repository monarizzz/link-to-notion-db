"use client";

import {
  MINUTE_MS,
  PADDING_TOP,
  SNAP_MINUTES,
} from "@/commons/calendar/constants/dailyCalendar";
import { toY } from "@/commons/calendar/utils/toY";
import { useHourHeight } from "@/commons/calendar/utils/useHourHeight";
import { useNow } from "@/commons/calendar/utils/useNow";
import {
  type SlotRange,
  useSlotSelection,
} from "@/commons/calendar/utils/useSlotSelection";
import type { WorkRecord } from "@/infra/client";

import NowLabel from "../NowLabel/NowLabel";
import RecordBlock from "../RecordBlock/RecordBlock";
import SelectionBlock from "../SelectionBlock/SelectionBlock";
import TimeGrid from "../TimeGrid/TimeGrid";

type Props = {
  records: WorkRecord[];
  range: { from: number; to: number };
  /** 示す時間帯（エポックミリ秒）。null なら示さない */
  selected?: { start: number; end: number } | null;
  /** ホバー・ドラッグで選んでいる時間帯。選んでいなければ null */
  onSelectChange?: (selected: { start: number; end: number } | null) => void;
  /** ドラッグ（タッチはタップ）で選び終わった時間帯 */
  onSelectEnd?: (selected: { start: number; end: number }) => void;
  /** 渡すと、作業記録のクリックでその記録を受け取れる */
  onRecordClick?: (record: WorkRecord) => void;
};

const DailyCalendar = ({
  records,
  range,
  selected,
  onSelectChange,
  onSelectEnd,
  onRecordClick,
}: Props) => {
  const now = useNow();
  const hours = Math.round((range.to - range.from) / (60 * MINUTE_MS));
  const showNow = range.from <= now && now < range.to;
  const { ref, hourHeight } = useHourHeight();

  const slotToTime = (slot: number) =>
    range.from + slot * SNAP_MINUTES * MINUTE_MS;
  const toTime = ({ start, end }: SlotRange) => ({
    start: slotToTime(start),
    end: slotToTime(end),
  });
  const handlers = useSlotSelection((hours * 60) / SNAP_MINUTES, {
    onSelectChange: (slots) => onSelectChange?.(slots && toTime(slots)),
    onSelectEnd: (slots) => onSelectEnd?.(toTime(slots)),
  });

  /* 表示する日の中に切る。重ならなければ示さない */
  const shown = selected && {
    start: Math.max(selected.start, range.from),
    end: Math.min(selected.end, range.to),
  };

  return (
    <div ref={ref} className="relative h-[80dvh] w-full bg-(--background-2)">
      {hourHeight !== null && (
        <>
          <TimeGrid
            hours={hours}
            hourHeight={hourHeight}
            hiddenNearY={showNow ? toY(now, range.from, hourHeight) : undefined}
          />
          {onSelectEnd && (
            <div
              className="absolute right-0 left-17.5 cursor-pointer select-none"
              style={{ top: PADDING_TOP, height: hours * hourHeight }}
              {...handlers}
            />
          )}
          {records.map((record) => (
            <RecordBlock
              key={record.id}
              record={record}
              range={range}
              hourHeight={hourHeight}
              onClick={onRecordClick}
            />
          ))}
          {shown && shown.start < shown.end && (
            <SelectionBlock
              start={shown.start}
              end={shown.end}
              from={range.from}
              hourHeight={hourHeight}
            />
          )}
          {showNow && (
            <NowLabel now={now} from={range.from} hourHeight={hourHeight} />
          )}
        </>
      )}
    </div>
  );
};

export default DailyCalendar;

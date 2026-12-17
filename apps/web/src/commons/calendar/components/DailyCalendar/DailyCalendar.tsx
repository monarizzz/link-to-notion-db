"use client";

import {
  HOURS_PER_DAY,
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
  highlight?: { start: number; end: number } | null;
  /** ドラッグで選んでいる時間帯 */
  onSelectChange?: (selected: { start: number; end: number } | null) => void;
  /** ドラッグで選び終わった時間帯 */
  onSelectEnd?: (selected: { start: number; end: number }) => void;
  /** 渡すと、作業記録のクリックでその記録を受け取れる */
  onRecordClick?: (record: WorkRecord) => void;
};

const DailyCalendar = ({
  records,
  range,
  highlight,
  onSelectChange,
  onSelectEnd,
  onRecordClick,
}: Props) => {
  const now = useNow();
  const { ref, hourHeight } = useHourHeight();

  /**
   * スロット番号を時刻に直す
   * スロットは縦軸を 0:00 から SNAP_MINUTES ごとに区切った 1 マス（0:00〜0:15 が 0）
   */
  const slotToTime = (slot: number) =>
    range.from + slot * SNAP_MINUTES * MINUTE_MS;
  const toTime = (slots: SlotRange) => ({
    start: slotToTime(slots.start),
    end: slotToTime(slots.end),
  });
  const handlers = useSlotSelection((HOURS_PER_DAY * 60) / SNAP_MINUTES, {
    onSelectChange: (slots) => onSelectChange?.(slots && toTime(slots)),
    onSelectEnd: (slots) => onSelectEnd?.(toTime(slots)),
  });

  /* 表示する日の中に切る。重ならなければ示さない */
  const shown = highlight && {
    start: Math.max(highlight.start, range.from),
    end: Math.min(highlight.end, range.to),
  };

  return (
    <div ref={ref} className="relative h-[80dvh] w-full bg-(--background-2)">
      {hourHeight !== null && (
        <>
          <TimeGrid
            hours={HOURS_PER_DAY}
            hourHeight={hourHeight}
            hiddenNearY={toY(now, range.from, hourHeight)}
          />
          {onSelectEnd && (
            <div
              className="absolute right-0 left-17.5 cursor-pointer select-none"
              style={{ top: PADDING_TOP, height: HOURS_PER_DAY * hourHeight }}
              {...handlers}
            />
          )}
          {/* 記録は絶対配置で描くので、ol と li は場所を取らない */}
          <ol>
            {records.map((record) => (
              <RecordBlock
                key={record.id}
                record={record}
                range={range}
                hourHeight={hourHeight}
                onClick={onRecordClick}
              />
            ))}
          </ol>
          {shown && shown.start < shown.end && (
            <SelectionBlock
              start={shown.start}
              end={shown.end}
              from={range.from}
              hourHeight={hourHeight}
            />
          )}
          <NowLabel now={now} from={range.from} hourHeight={hourHeight} />
        </>
      )}
    </div>
  );
};

export default DailyCalendar;

import { useState } from "react";

import { TAP_TOLERANCE } from "@/commons/calendar/constants/dailyCalendar";

type PointerEvent = React.PointerEvent<HTMLElement>;

/** 選んだ範囲。SNAP_MINUTES 刻みの番号で、end は含まない */
export type SlotRange = { start: number; end: number };

type Callbacks = {
  /** ホバー・ドラッグで選んでいる範囲が変わるたびに呼ぶ。選んでいなければ null */
  onSelectChange?: (selected: SlotRange | null) => void;
  /** ドラッグ（タッチはタップ）で選び終わったときに呼ぶ */
  onSelectEnd?: (selected: SlotRange) => void;
};

/**
 * 時間帯の選択。返す handlers を、0:00 から始まる要素に付ける。
 * マウスはドラッグで選び、タッチはスクロールと区別するため指を離したときに 1 枠選ぶ
 */
export const useSlotSelection = (
  slots: number,
  { onSelectChange, onSelectEnd }: Callbacks,
) => {
  const [hover, setHover] = useState<number | null>(null);
  const [anchor, setAnchor] = useState<number | null>(null);
  const [tapY, setTapY] = useState<number | null>(null);

  /** 要素の高さを slots 等分した枠のうち、ポインタのある枠 */
  const toSlot = (e: PointerEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const slot = Math.floor(((e.clientY - rect.top) / rect.height) * slots);
    return Math.min(Math.max(slot, 0), slots - 1);
  };

  const between = (a: number, b: number): SlotRange => ({
    start: Math.min(a, b),
    end: Math.max(a, b) + 1,
  });

  /** ポインタの状態を変え、選んでいる範囲が変わったら知らせる */
  const update = (nextHover: number | null, nextAnchor: number | null) => {
    if (nextHover !== hover || nextAnchor !== anchor) {
      onSelectChange?.(
        nextHover === null ? null : between(nextAnchor ?? nextHover, nextHover),
      );
    }
    setHover(nextHover);
    setAnchor(nextAnchor);
  };

  const reset = () => {
    update(null, null);
    setTapY(null);
  };

  const handlers = {
    onPointerDown: (e: PointerEvent) => {
      if (e.button !== 0) return;
      if (e.pointerType !== "mouse") {
        setTapY(e.clientY);
        return;
      }
      e.currentTarget.setPointerCapture(e.pointerId);
      update(toSlot(e), toSlot(e));
    },
    onPointerMove: (e: PointerEvent) => {
      if (e.pointerType === "mouse") update(toSlot(e), anchor);
    },
    onPointerUp: (e: PointerEvent) => {
      if (e.pointerType !== "mouse") {
        if (tapY !== null && Math.abs(e.clientY - tapY) < TAP_TOLERANCE) {
          onSelectEnd?.(between(toSlot(e), toSlot(e)));
        }
        reset();
        return;
      }
      if (anchor === null) return;
      onSelectEnd?.(between(anchor, toSlot(e)));
      update(toSlot(e), null);
    },
    onPointerLeave: () => {
      if (anchor === null) update(null, null);
    },
    onPointerCancel: reset,
  };

  return handlers;
};

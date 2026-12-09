"use client";

import { useState } from "react";

import { cn } from "@/libs/shadcn/utils";

type Props = {
  /** 確認のあと、もう一度押したときに呼ぶ */
  onDelete: () => void;
};

/** 元に戻せない削除のため、1 回目で確認に切り替え、2 回目で削除する */
const DeleteButton = ({ onDelete }: Props) => {
  const [confirming, setConfirming] = useState(false);

  return (
    <button
      type="button"
      className={cn(
        "cursor-pointer rounded-xl px-3.5 py-2 text-[12px] font-semibold whitespace-nowrap",
        confirming ? "bg-[#E05252] text-white" : "bg-[#2A1515] text-[#E05252]",
      )}
      onClick={() => (confirming ? onDelete() : setConfirming(true))}
      onBlur={() => setConfirming(false)}
    >
      {confirming ? "本当に削除する" : "削除"}
    </button>
  );
};

export default DeleteButton;

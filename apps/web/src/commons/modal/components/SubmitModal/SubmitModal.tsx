"use client";

import dayjs from "dayjs";
import { useEffect, useId, useRef } from "react";
import { useFormContext, useWatch } from "react-hook-form";

import CommonSeparator from "@/commons/layout/components/CommonSeparator/CommonSeparator";
import DeleteButton from "@/commons/modal/components/DeleteButton/DeleteButton";
import ModalContents from "@/commons/modal/components/ModalContents/ModalContents";
import type { Label } from "@/infra/client";
import { Input } from "@/libs/shadcn/ui/input";
import Plain from "@public/plain.svg";
import "@/libs/dayjs/config";

type Props = {
  labels: Label[];
  isOpenModal: boolean;
  /** 「閉じる」か Esc キーを押したときに呼ぶ */
  onClose: () => void;
  /** 渡すと削除ボタンを出す。既存の記録を編集するときに使う */
  onDelete?: () => void;
};

const SubmitModal = ({ labels, isOpenModal, onClose, onDelete }: Props) => {
  const [start, end] = useWatch({
    name: ["start", "end"],
  });
  const {
    register,
    formState: { errors, isSubmitting },
  } = useFormContext();
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const { ref: registerTitleRef, ...titleField } = register("title");

  /* 開いているかは isOpenModal に合わせる。showModal() で開くと、Esc キーで閉じられ、
     モーダルの外にはフォーカスが移らず、読み上げもされなくなる */
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpenModal && !dialog.open) {
      dialog.showModal();
      /* 開くと最初のボタンにフォーカスが移り、編集のときは削除ボタンになるので、作業内容の入力欄に移す */
      titleInputRef.current?.focus();
    }
    if (!isOpenModal && dialog.open) dialog.close();
  }, [isOpenModal]);

  const dur = dayjs.duration(dayjs(end).diff(dayjs(start)));
  const total = `${Math.floor(dur.asHours())}時間${dur.minutes()}分`;

  return (
    <dialog
      ref={dialogRef}
      aria-label="作業の記録"
      /* Esc キーでも、閉じるかどうかは isOpenModal で決めるので、ブラウザには閉じさせない */
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-auto w-125 overflow-y-auto rounded-4xl bg-background text-inherit backdrop:bg-black/50"
    >
      {isOpenModal && (
        <>
          {/* 削除ボタンは dl に入れられないので、dl と同じ grid の 1 行目の右に重ねる */}
          <div className="grid grid-cols-[1fr_auto] gap-y-2.5 p-6">
            <dl className="col-span-full row-span-2 row-start-1 grid grid-rows-subgrid">
              <dt className="self-center text-[11px] font-semibold text-primary-foreground">
                作業時間
              </dt>
              <dd className="text-[32px] font-bold text-foreground">{total}</dd>
            </dl>
            {onDelete && (
              <div className="col-start-2 row-start-1 self-center">
                <DeleteButton onDelete={onDelete} />
              </div>
            )}
          </div>
          <CommonSeparator />
          <div className="flex flex-col gap-4 px-6 py-5">
            <label
              htmlFor={titleId}
              className="text-[12px] text-primary-foreground"
            >
              何をしましたか？
            </label>
            <Input
              id={titleId}
              className="px-3.5 py-3 text-[14px] text-foreground"
              ref={(element) => {
                registerTitleRef(element);
                titleInputRef.current = element;
              }}
              {...titleField}
            />
            <ModalContents labels={labels} />
            {errors.end?.message && (
              <p role="alert" className="text-[12px] text-[#E05252]">
                {String(errors.end.message)}
              </p>
            )}
            {errors.root?.save?.message && (
              <p role="alert" className="text-[12px] text-[#E05252]">
                {errors.root.save.message}
              </p>
            )}
            {errors.root?.delete?.message && (
              <p role="alert" className="text-[12px] text-[#E05252]">
                {errors.root.delete.message}
              </p>
            )}
          </div>
          <CommonSeparator />
          <div className="flex justify-between gap-3 px-5 pt-4 pb-5">
            <button
              type="submit"
              className="flex w-full cursor-pointer rounded-xl bg-accent-lime py-3.5 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={isSubmitting}
            >
              <span className="m-auto flex gap-3">
                <Plain className="size-4.5 text-foreground-dark" aria-hidden />
                <span className="text-[14px] font-bold text-foreground-dark">
                  これでOK！
                </span>
              </span>
            </button>
            <button
              type="button"
              className="shrink-0 cursor-pointer rounded-xl bg-[#2A1515] px-4.5 py-3.5 text-[14px] leading-6 font-semibold whitespace-nowrap text-[#E05252]"
              onClick={onClose}
            >
              閉じる
            </button>
          </div>
        </>
      )}
    </dialog>
  );
};

export default SubmitModal;

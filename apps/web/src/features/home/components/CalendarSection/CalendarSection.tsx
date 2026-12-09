"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import dayjs from "dayjs";
import { useState } from "react";
import { FormProvider, useForm, useWatch } from "react-hook-form";

import DailyCalendar from "@/commons/calendar/components/DailyCalendar/DailyCalendar";
import SubmitModal from "@/commons/modal/components/SubmitModal/SubmitModal";
import deleteWorkRecord from "@/infra/api/deleteWorkRecord";
import type { Label, WorkRecord } from "@/infra/client";
import { DATETIME_FORMAT } from "@/libs/dayjs/config";
import { DataForm, formSchema } from "@/libs/zod/workRecordSchema";

import { saveWorkRecord } from "../../utils/saveWorkRecord";
import { updateWorkRecord } from "../../utils/updateWorkRecord";

type Props = {
  labels: Label[];
  records: WorkRecord[];
  range: { from: number; to: number };
  /** 作成・更新・削除に成功したあとに呼ぶ。一覧の再取得に使う */
  onWorkRecordsChanged: () => void;
};

/** カレンダーで選んだ時間帯を記録モーダルから登録し、既存の記録はクリックで編集・削除する */
const CalendarSection = ({
  labels,
  records,
  range,
  onWorkRecordsChanged,
}: Props) => {
  const methods = useForm<DataForm>({
    resolver: zodResolver(formSchema),
    mode: "onChange",
  });
  const [isOpenModal, setIsOpenModal] = useState(false);
  /* 編集中の作業記録の ID。新規登録のときは null */
  const [editingId, setEditingId] = useState<string | null>(null);

  /* モーダルで開始・終了を直しても追従するよう、フォームの値で範囲を表示する */
  const [start, end] = useWatch({
    control: methods.control,
    name: ["start", "end"],
  });

  /* ホバー・ドラッグで選んでいる時間帯 */
  const [dragging, setDragging] = useState<{
    start: number;
    end: number;
  } | null>(null);

  const inForm =
    Date.parse(start) < Date.parse(end)
      ? { start: Date.parse(start), end: Date.parse(end) }
      : null;
  const selected = isOpenModal ? inForm : dragging;

  const onSelectEnd = ({ start, end }: { start: number; end: number }) => {
    methods.reset({
      start: dayjs(start).format(DATETIME_FORMAT),
      end: dayjs(end).format(DATETIME_FORMAT),
    });
    setEditingId(null);
    setIsOpenModal(true);
  };

  const onRecordClick = (record: WorkRecord) => {
    methods.reset({
      start: dayjs(record.started_at).format(DATETIME_FORMAT),
      end: dayjs(record.ended_at).format(DATETIME_FORMAT),
      title: record.title ?? "",
      label: record.labels[0]?.id,
    });
    setEditingId(record.id);
    setIsOpenModal(true);
  };

  const onSubmit = async (data: DataForm) => {
    try {
      await (editingId
        ? updateWorkRecord(editingId, data)
        : saveWorkRecord(data));
    } catch (error) {
      console.error(error);
      methods.setError("root.save", {
        message: "作業記録を保存できませんでした。もう一度お試しください。",
      });
      return;
    }

    setIsOpenModal(false);
    onWorkRecordsChanged();
  };

  const onDelete = async () => {
    if (!editingId) return;
    try {
      await deleteWorkRecord(editingId);
    } catch (error) {
      console.error(error);
      methods.setError("root.delete", {
        message: "作業記録を削除できませんでした。もう一度お試しください。",
      });
      return;
    }

    setIsOpenModal(false);
    onWorkRecordsChanged();
  };

  return (
    <>
      <DailyCalendar
        records={records}
        range={range}
        selected={selected}
        onSelectChange={setDragging}
        onSelectEnd={onSelectEnd}
        onRecordClick={onRecordClick}
      />
      <FormProvider {...methods}>
        <form onSubmit={methods.handleSubmit(onSubmit)}>
          <SubmitModal
            labels={labels}
            isOpenModal={isOpenModal}
            onClose={() => setIsOpenModal(false)}
            onDelete={editingId ? onDelete : undefined}
          />
        </form>
      </FormProvider>
    </>
  );
};

export default CalendarSection;

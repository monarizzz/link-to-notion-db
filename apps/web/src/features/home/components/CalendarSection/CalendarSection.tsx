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
  /** 作業記録の作成・更新・削除に成功したら呼ぶ（再取得用） */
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
  const [start, end] = useWatch({
    control: methods.control,
    name: ["start", "end"],
  });

  /** ドラッグして選択している時間 */
  const [selecting, setSelecting] = useState<{
    start: number;
    end: number;
  } | null>(null);

  /** 編集中の作業記録の ID。新規登録のときは null */
  const [isEditingId, setIsEditingId] = useState<string | null>(null);

  /** 新規登録する作業記録の ID。保存に失敗して押し直しても 2 件できないよう、モーダルを開いたときに決める */
  const [newRecordId, setNewRecordId] = useState<string | null>(null);

  /** カレンダー上の選択範囲 */
  const highlight = isOpenModal
    ? { start: Date.parse(start), end: Date.parse(end) }
    : selecting;

  /** カレンダー上の選択範囲から新規登録のモーダルを開く */
  const openCreateModal = ({ start, end }: { start: number; end: number }) => {
    methods.reset({
      start: dayjs(start).format(DATETIME_FORMAT),
      end: dayjs(end).format(DATETIME_FORMAT),
    });
    setIsEditingId(null);
    setNewRecordId(crypto.randomUUID());
    setIsOpenModal(true);
  };

  /** 既存の記録から編集用のモーダルを開く */
  const openEditModal = (record: WorkRecord) => {
    methods.reset({
      start: dayjs(record.started_at).format(DATETIME_FORMAT),
      end: dayjs(record.ended_at).format(DATETIME_FORMAT),
      title: record.title ?? "",
      label: record.label?.id,
    });
    setIsEditingId(record.id);
    setIsOpenModal(true);
  };

  const onSubmit = async (data: DataForm) => {
    try {
      if (isEditingId) {
        await updateWorkRecord(isEditingId, data);
      } else if (newRecordId) {
        await saveWorkRecord(newRecordId, data);
      }
    } catch (error) {
      console.error(error);
      methods.setError("root.save", {
        message: "作業記録を保存できませんでした。",
      });
      return;
    }

    setIsOpenModal(false);
    onWorkRecordsChanged();
  };

  const onDelete = async () => {
    if (!isEditingId) return;
    try {
      await deleteWorkRecord(isEditingId);
    } catch (error) {
      console.error(error);
      methods.setError("root.delete", {
        message: "作業記録を削除できませんでした。",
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
        highlight={highlight}
        onSelectChange={setSelecting}
        onSelectEnd={openCreateModal}
        onRecordClick={openEditModal}
      />
      <FormProvider {...methods}>
        <form onSubmit={methods.handleSubmit(onSubmit)}>
          <SubmitModal
            labels={labels}
            isOpenModal={isOpenModal}
            onClose={() => setIsOpenModal(false)}
            onDelete={isEditingId ? onDelete : undefined}
          />
        </form>
      </FormProvider>
    </>
  );
};

export default CalendarSection;

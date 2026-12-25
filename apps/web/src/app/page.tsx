"use client";

import useSWR from "swr";

import { getJstTodayRange } from "@/commons/date/utils/getJstTodayRange";
import HomePageMain from "@/features/home/components/HomePageMain/HomePageMain";
import getActiveWorks from "@/infra/api/getActiveWorks";
import getLabels from "@/infra/api/getLabels";
import getWorkRecords from "@/infra/api/getWorkRecords";

const todayRange = getJstTodayRange();

const Home = () => {
  const {
    data: labels,
    error: labelsErr,
    mutate: mutateLabels,
  } = useSWR("labels", getLabels);
  const {
    data: workRecords,
    error: workRecordsErr,
    mutate: mutateWorkRecords,
  } = useSWR(["workRecords", todayRange], () =>
    getWorkRecords(todayRange.from, todayRange.to),
  );
  /** 計測中の記録。開始が新しい順 */
  const {
    data: activeWorks,
    error: activeWorksErr,
    mutate: mutateActiveWorks,
  } = useSWR("activeWorks", getActiveWorks);

  //TODO:スケルトンにする
  if (labelsErr || workRecordsErr || activeWorksErr)
    return <div>エラーです</div>;
  if (!labels || !workRecords || !activeWorks) return <div>読み込み中...</div>;

  return (
    <HomePageMain
      labels={labels}
      activeWorks={activeWorks}
      today={workRecords}
      todayRange={todayRange}
      onWorkRecordsChanged={() => mutateWorkRecords()}
      onActiveWorkStarted={(started) =>
        mutateActiveWorks(
          /* 前に送った開始が届いていて、取り直した一覧にもう入っていることがある */
          (current = []) => [
            started,
            ...current.filter(({ id }) => id !== started.id),
          ],
          { revalidate: false },
        )
      }
      onActiveWorkFinished={(activeWorkId) =>
        mutateActiveWorks(
          (current = []) => current.filter(({ id }) => id !== activeWorkId),
          { revalidate: false },
        )
      }
      onLabelsChanged={() => mutateLabels()}
    />
  );
};

export default Home;

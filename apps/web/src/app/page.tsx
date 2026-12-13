"use client";

import useSWR from "swr";

import { getJstTodayRange } from "@/commons/date/utils/getJstTodayRange";
import HomePageMain from "@/features/home/components/HomePageMain/HomePageMain";
import getActiveWork from "@/infra/api/getActiveWork";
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
  /** 計測中でなければnull */
  const {
    data: activeWork,
    error: activeWorkErr,
    mutate: mutateActiveWork,
  } = useSWR("activeWork", getActiveWork);

  //TODO:スケルトンにする
  if (labelsErr || workRecordsErr || activeWorkErr)
    return <div>エラーです</div>;
  if (!labels || !workRecords || activeWork === undefined)
    return <div>読み込み中...</div>;

  return (
    <HomePageMain
      labels={labels}
      activeWork={activeWork}
      today={workRecords}
      todayRange={todayRange}
      onWorkRecordsChanged={() => mutateWorkRecords()}
      onActiveWorkChanged={(activeWork) =>
        mutateActiveWork(activeWork, { revalidate: false })
      }
      onLabelsChanged={() => mutateLabels()}
    />
  );
};

export default Home;

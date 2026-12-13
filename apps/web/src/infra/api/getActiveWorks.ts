import { apiClient } from "@/infra/client";

/** 計測中の記録を、開始が新しい順に取得する。計測中でなければ空の配列を返す */
const getActiveWorks = async () => {
  const response = await apiClient().api["active-work"].$get();

  if (!response.ok) {
    throw new Error(`API の取得に失敗しました (${response.status})`);
  }

  return response.json();
};

export default getActiveWorks;

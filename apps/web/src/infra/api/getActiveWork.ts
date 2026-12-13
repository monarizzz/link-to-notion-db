import { apiClient } from "@/infra/client";

/** 計測中の記録を取得する。計測中でなければ null を返す */
const getActiveWork = async () => {
  const response = await apiClient().api["active-work"].$get();

  if (!response.ok) {
    throw new Error(`API の取得に失敗しました (${response.status})`);
  }

  return response.json();
};

export default getActiveWork;

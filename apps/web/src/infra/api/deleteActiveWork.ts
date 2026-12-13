import { apiClient } from "@/infra/client";

/** 計測中の記録を片付ける。計測中でなくても成功する */
const deleteActiveWork = async () => {
  const response = await apiClient().api["active-work"].$delete();

  if (!response.ok) {
    throw new Error(`API の削除に失敗しました (${response.status})`);
  }
};

export default deleteActiveWork;

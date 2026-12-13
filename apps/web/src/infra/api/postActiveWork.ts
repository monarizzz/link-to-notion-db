import { apiClient } from "@/infra/client";
import type { StartActiveWorkInput } from "@/infra/client";

/** 計測を開始し、作った計測中の記録を返す */
const postActiveWork = async (input: StartActiveWorkInput) => {
  const response = await apiClient().api["active-work"].$post({ json: input });

  if (response.status === 400 || response.status === 422) {
    const { error } = await response.json();
    throw new Error(
      `API の作成に失敗しました (${response.status} ${error.code}: ${error.message})`,
    );
  }

  if (!response.ok) {
    throw new Error(`API の作成に失敗しました (${response.status})`);
  }

  return response.json();
};

export default postActiveWork;

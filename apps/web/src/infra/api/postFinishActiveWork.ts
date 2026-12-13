import { apiClient } from "@/infra/client";
import type { FinishActiveWorkInput } from "@/infra/client";

/** 計測中でないときは例外にせず notFound を返す。呼び出し側で、ほかの画面で記録済みだと伝えるため */
const postFinishActiveWork = async (input: FinishActiveWorkInput) => {
  const response = await apiClient().api["active-work"].finish.$post({
    json: input,
  });

  if (response.status === 404) {
    return { status: "notFound" } as const;
  }

  if (response.status === 400 || response.status === 422) {
    const { error } = await response.json();
    throw new Error(
      `API の作成に失敗しました (${response.status} ${error.code}: ${error.message})`,
    );
  }

  if (!response.ok) {
    throw new Error(`API の作成に失敗しました (${response.status})`);
  }

  const workRecord = await response.json();
  return { status: "created", workRecord } as const;
};

export default postFinishActiveWork;

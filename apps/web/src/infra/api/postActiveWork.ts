import { apiClient } from "@/infra/client";
import type { StartActiveWorkInput } from "@/infra/client";

/**
 * 計測を開始し、計測中の記録を返す。同じ id の計測中の記録がすでにあれば（再送）、その記録を返す。
 * その計測がすでに終了しているときは、例外にせず alreadyFinished を返す。呼び出し側で、新しい計測として始め直すため
 */
const postActiveWork = async (input: StartActiveWorkInput) => {
  const response = await apiClient().api["active-work"].$post({ json: input });

  if (response.status === 409) {
    return { status: "alreadyFinished" } as const;
  }

  if (response.status === 400) {
    const { error } = await response.json();
    throw new Error(
      `API の作成に失敗しました (${response.status} ${error.code}: ${error.message})`,
    );
  }

  if (!response.ok) {
    throw new Error(`API の作成に失敗しました (${response.status})`);
  }

  return { status: "started", activeWork: await response.json() } as const;
};

export default postActiveWork;

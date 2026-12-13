import { apiClient } from "@/infra/client";
import type { StartActiveWorkInput } from "@/infra/client";

/** すでに計測中のときは例外にせず conflict を返す。呼び出し側でほかの画面での計測を案内するため */
const postActiveWork = async (input: StartActiveWorkInput) => {
  const response = await apiClient().api["active-work"].$post({ json: input });

  if (response.status === 409) {
    return { status: "conflict" } as const;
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

  const activeWork = await response.json();
  return { status: "started", activeWork } as const;
};

export default postActiveWork;

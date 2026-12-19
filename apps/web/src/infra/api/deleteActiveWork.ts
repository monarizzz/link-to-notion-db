import { apiClient } from "@/infra/client";

/**
 * 指定した計測を、作業記録を作らずに破棄する。
 * 計測中の記録が無いときは、例外にせず notFound を返す。呼び出し側で、ほかの画面で記録・破棄済みだと伝えるため
 */
const deleteActiveWork = async (activeWorkId: string) => {
  const response = await apiClient().api["active-work"][":id"].$delete({
    param: { id: activeWorkId },
  });

  if (response.status === 404) {
    return { status: "notFound" } as const;
  }

  if (!response.ok) {
    throw new Error(`API の削除に失敗しました (${response.status})`);
  }

  return { status: "deleted" } as const;
};

export default deleteActiveWork;

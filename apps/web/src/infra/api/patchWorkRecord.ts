import { apiClient } from "@/infra/client";
import type { UpdateWorkRecordInput } from "@/infra/client";

const patchWorkRecord = async (id: string, input: UpdateWorkRecordInput) => {
  const response = await apiClient().api["work-records"][":id"].$patch({
    param: { id },
    json: input,
  });

  if (
    response.status === 400 ||
    response.status === 404 ||
    response.status === 422
  ) {
    const { error } = await response.json();
    throw new Error(
      `API の更新に失敗しました (${response.status} ${error.code}: ${error.message})`,
    );
  }

  if (!response.ok) {
    throw new Error(`API の更新に失敗しました (${response.status})`);
  }

  return response.json();
};

export default patchWorkRecord;

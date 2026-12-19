/**
 * 書き込む label_id の式。指定したラベルがあればその ID、無ければ NULL になる。
 * 確かめてから書くまでの間にラベルが消されても、外部キーで書き込みが落ちないよう、1 つの文の中で引く
 */
export const EXISTING_LABEL_ID_SQL = "(SELECT id FROM labels WHERE id = ?)";

/** label_id を指定したのに、返す記録にそのラベルが付いていないか。指定したラベルが無かったときに true になる */
export const isLabelNotFound = (
  labelId: string | null | undefined,
  label: { id: string } | null,
): boolean => !!labelId && label?.id !== labelId;

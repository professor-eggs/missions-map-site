/**
 * Reports display positions used by more than one record. Columns and regions sort only by
 * `order`, so a tie would leave their order to chance.
 * @param records Records with an `id` and an `order`.
 * @param kind What the records are, for the message.
 * @returns One problem per shared position.
 */
function findDuplicateOrders(
  records: readonly { readonly id: string; readonly order: number }[],
  kind: string,
): readonly string[] {
  const holder = new Map<number, string>();
  return records.flatMap((record) => {
    const first = holder.get(record.order);
    holder.set(record.order, first ?? record.id);
    // A repeated id is reported by findDuplicateIds; do not report its position twice.
    return typeof first === "string" && first !== record.id
      ? [`${kind} order ${String(record.order)} is used by ${first} and ${record.id}`]
      : [];
  });
}

export { findDuplicateOrders };

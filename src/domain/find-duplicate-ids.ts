/**
 * Reports ids used more than once, so that one id never means two things.
 * @param records Records with an `id`.
 * @param kind What the records are, for the message.
 * @returns One problem per repeated id.
 */
function findDuplicateIds(
  records: readonly { readonly id: string }[],
  kind: string,
): readonly string[] {
  const seen = new Set<string>();
  const repeated = new Set<string>();
  for (const record of records) {
    if (seen.has(record.id)) {
      repeated.add(record.id);
    }
    seen.add(record.id);
  }
  return [...repeated].map((id) => `Duplicate ${kind} id: ${id}`);
}

export { findDuplicateIds };

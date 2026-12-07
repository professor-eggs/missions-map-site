import { ID_FORMATS } from "./id-formats.ts";

/**
 * Reports ids that are not in their expected form. City ids are also URL slugs, so an id that
 * is not a plain slug would make a broken or misleading link.
 * @param records Records with an `id`.
 * @param kind What the records are.
 * @returns One problem per malformed id.
 */
function findIdFormatProblems(
  records: readonly { readonly id: string }[],
  kind: keyof typeof ID_FORMATS,
): readonly string[] {
  return records
    .filter((record) => !ID_FORMATS[kind].test(record.id))
    .map((record) => `Malformed ${kind} id: ${JSON.stringify(record.id)}`);
}

export { findIdFormatProblems };

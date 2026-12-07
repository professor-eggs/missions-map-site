/**
 * Writes an error to the Worker log, which Cloudflare keeps for the account. This is the only
 * module in the Worker allowed to use the console, so nothing reaches a visitor by accident.
 * @param message What went wrong.
 * @param detail The problems or error behind it.
 */
function logError(message: string, detail: unknown): void {
  console.error(message, detail);
}

export { logError };

/**
 * Writes a line to stdout. This is the only module allowed to use the console.
 * @param message The line to print.
 */
function say(message: string): void {
  console.log(message);
}

/**
 * Writes a line to stderr.
 * @param message The line to print.
 */
function complain(message: string): void {
  console.error(message);
}

export { complain, say };

/* One place for process output, so it can be swapped for a structured logger later. */
export const logger = {
  info: (message: string) => {
    process.stdout.write(`${message}\n`)
  },
  error: (message: string, error?: unknown) => {
    const detail = error instanceof Error ? (error.stack ?? error.message) : error === undefined ? '' : String(error)
    process.stderr.write(`${message}${detail ? `\n${detail}` : ''}\n`)
  },
}

export type Toast = {
  title: string
  sub?: string
  badge?: string
  /** One button on the toast, e.g. Undo. Pressing it also closes the toast. */
  action?: { label: string; onClick: () => void }
}

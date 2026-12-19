export interface ApiResponseInterface<D = unknown> {
  success: boolean
  message: string
  /** Stable machine-readable code on errors, e.g. "INVITE_REQUIRED". */
  code?: string
  data?: D
}

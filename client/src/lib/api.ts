/** An answer from the API that isn't a success. `message` is safe to show. */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  constructor(message: string, status: number, code: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

export const API_ROOT = '/api/v1'

type Envelope<T> = { success: boolean; message?: string; code?: string; data?: T }

const request = async <T>(method: string, path: string, body?: unknown): Promise<T> => {
  const response = await fetch(`${API_ROOT}${path}`, {
    method,
    // The session JWT lives in an httpOnly cookie, which the browser adds itself.
    credentials: 'include',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).catch(() => {
    throw new ApiError('Can’t reach Buddy. Check your connection.', 0, 'OFFLINE')
  })
  const json = (await response.json().catch(() => null)) as Envelope<T> | null
  if (!response.ok || !json?.success) {
    throw new ApiError(json?.message ?? 'Something went wrong. Try again.', response.status, json?.code ?? 'UNKNOWN')
  }
  return json.data as T
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T = null>(path: string, body?: unknown) => request<T>('POST', path, body),
  put: <T = null>(path: string, body?: unknown) => request<T>('PUT', path, body),
  patch: <T = null>(path: string, body?: unknown) => request<T>('PATCH', path, body),
  delete: <T = null>(path: string) => request<T>('DELETE', path),
}

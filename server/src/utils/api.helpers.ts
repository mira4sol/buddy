import type { ApiResponseInterface } from '@/types'

export const apiResponse = <D = undefined>(
  success: boolean,
  message: string,
  data?: D
): ApiResponseInterface<D> => ({ success, message, data })

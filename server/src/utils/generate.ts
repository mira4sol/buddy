import { randomUUID } from 'crypto'
import { nanoid } from 'nanoid'

export const generateNanoId = (length: number = 21): string => {
  if (length <= 0) {
    throw new Error('generateNanoId: length must be a positive integer')
  }

  return nanoid(length)
}

export const generateShortId = (): string => generateNanoId(10)

export const generateUuid = (): string => randomUUID()

import { useEffect, useState } from 'react'

/** `value`, once it has stayed the same for `delayMs`. */
export const useDebounced = <T>(value: T, delayMs = 250) => {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setSettled(value), delayMs)
    return () => clearTimeout(id)
  }, [value, delayMs])
  return settled
}

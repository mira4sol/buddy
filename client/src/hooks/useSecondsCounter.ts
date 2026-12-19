import { useEffect, useState } from 'react'

/** Counts up once a second from `start`. */
export const useSecondsCounter = (start: number) => {
  const [secs, setSecs] = useState(start)
  useEffect(() => {
    const id = setInterval(() => setSecs((s) => s + 1), 1000)
    return () => clearInterval(id)
  }, [])
  return secs
}

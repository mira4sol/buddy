import { useEffect, useRef, useState } from 'react'
import type React from 'react'

const MAX_SECS = 60

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))

/**
 * Press-and-hold state for the walkie-talkie mic: pointer hold on the button,
 * or holding Space anywhere outside a text field. Calls `onRelease` with the
 * clip length in whole seconds (at least 1, at most 60).
 */
export const useHoldToTalk = (onRelease: (secs: number) => void) => {
  const [talking, setTalking] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const startedAt = useRef(0)
  const talkingRef = useRef(false)
  const onReleaseRef = useRef(onRelease)

  useEffect(() => {
    onReleaseRef.current = onRelease
  })

  const start = () => {
    if (talkingRef.current) return
    talkingRef.current = true
    startedAt.current = Date.now()
    setElapsed(0)
    setTalking(true)
  }

  const stop = () => {
    if (!talkingRef.current) return
    talkingRef.current = false
    setTalking(false)
    const secs = Math.round((Date.now() - startedAt.current) / 1000)
    onReleaseRef.current(Math.min(MAX_SECS, Math.max(1, secs)))
  }

  useEffect(() => {
    if (!talking) return
    const id = setInterval(() => {
      const secs = Math.round((Date.now() - startedAt.current) / 1000)
      setElapsed(secs)
      if (secs >= MAX_SECS) stop()
    }, 200)
    return () => clearInterval(id)
  }, [talking])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat || isTyping(e.target)) return
      e.preventDefault()
      start()
    }
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || isTyping(e.target)) return
      stop()
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [])

  const buttonProps = {
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault()
      start()
    },
    onPointerUp: stop,
    onPointerLeave: stop,
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  }

  return { talking, elapsed, buttonProps }
}

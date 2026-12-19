/** Full-screen loader while we find out who is signed in. */
export const SplashScreen = () => (
  <div role="status" aria-label="Loading Buddy" className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-paper">
    <span className="flex size-16 animate-pulse items-center justify-center rounded-[18px] bg-ink">
      <span className="size-5 rounded-full bg-hl" />
    </span>
  </div>
)

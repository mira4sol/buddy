/** App logo + working title, top of the desktop sidebar. */
export const BrandMark = () => (
  <div className="flex items-center gap-3 px-1">
    <span className="flex size-8 items-center justify-center rounded-[9px] bg-ink">
      <span className="size-2.5 rounded-full bg-hl" />
    </span>
    <span>
      <span className="block text-[15px] font-semibold leading-[18px]">
        Study app
      </span>
      <span className="block text-[11px] leading-[14px] text-ink-2">
        Working title · no name yet
      </span>
    </span>
  </div>
)

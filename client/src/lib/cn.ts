import { clsx } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'
import type { ClassValue } from 'clsx'

// Teach tailwind-merge the custom shadow tokens from styles.css so that
// `shadow-card` and `shadow-none` override each other instead of stacking.
const twMerge = extendTailwindMerge({
  extend: {
    theme: { shadow: ['card', 'hero', 'toast', 'mic', 'dark-card'] },
  },
})

export const cn = (...inputs: Array<ClassValue>) => twMerge(clsx(inputs))

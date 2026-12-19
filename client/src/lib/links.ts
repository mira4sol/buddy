/** A link field is fine when empty or an http(s) URL. */
export const isValidLink = (value: string) =>
  value === '' || (URL.canParse(value) && /^https?:$/.test(new URL(value).protocol))

/** Full sign-up URL for a token on this site. */
export const inviteUrl = (token: string) => `${window.location.origin}/join/${token}`

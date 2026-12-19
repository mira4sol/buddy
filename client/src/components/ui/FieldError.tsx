/** Red line under a form control; nothing when there is no message. */
export const FieldError = ({ message }: { message?: string | null }) =>
  message ? <span className="font-medium text-behind">{message}</span> : null

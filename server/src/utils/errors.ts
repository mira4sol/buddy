/** An error that is safe to show to the client. */
export class AppError extends Error {
  constructor(
    message: string,
    readonly status = 500,
    readonly code = 'INTERNAL',
    options?: ErrorOptions
  ) {
    super(message, options)
    this.name = new.target.name
  }
}

export class BadRequestError extends AppError {
  constructor(message = 'Bad request', code = 'BAD_REQUEST') {
    super(message, 400, code)
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Sign in to continue') {
    super(message, 401, 'UNAUTHENTICATED')
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'You can’t do that', code = 'FORBIDDEN') {
    super(message, 403, code)
  }
}

export class NotFoundError extends AppError {
  constructor(what: string) {
    super(`${what} not found`, 404, 'NOT_FOUND')
  }
}

export class ConflictError extends AppError {
  constructor(message: string, code = 'CONFLICT') {
    super(message, 409, code)
  }
}

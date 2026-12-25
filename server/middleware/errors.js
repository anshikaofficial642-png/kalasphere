export class AppError extends Error {
  constructor(status, message, code = 'ERROR', extra = {}) {
    super(message)
    this.status = status
    this.code = code
    this.extra = extra
  }
}

export function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)
}

export function notFound(req, res) {
  res.status(404).json({ error: `Not found: ${req.method} ${req.originalUrl}`, code: 'NOT_FOUND' })
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: err.message, code: err.code, ...err.extra })
  }
  console.error('[KALASPHERE API]', err)
  return res.status(500).json({ error: 'Something went wrong on our side.', code: 'INTERNAL' })
}

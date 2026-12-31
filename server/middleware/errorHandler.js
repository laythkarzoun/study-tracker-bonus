import HttpError from './HttpError.js'

export default function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err)

  let status = 500
  let message = 'Internal server error'
  let details = []

  if (err instanceof HttpError && err.status >= 400 && err.status < 500) {
    status = err.status
    message = err.message
    details = err.details
  } else if (err.name === 'ValidationError') {
    status = 400
    message = 'Validation failed'
    details = Object.values(err.errors).map(error => ({
      field: error.path,
      message: error.message
    }))
  } else if (err.name === 'CastError') {
    status = 400
    message = 'Invalid id'
  } else if (err.code === 11000) {
    status = 409
    message = 'Duplicate value'
    details = [{ field: 'code', message: 'This course code is already in use' }]
  } else if (err.type === 'entity.parse.failed') {
    status = 400
    message = 'Invalid JSON'
  } else if (err.status >= 400 && err.status < 500) {
    status = err.status
    message = 'Invalid request'
  } else {
    console.error(err)
  }

  res.status(status).json({ error: { status, message, details } })
}

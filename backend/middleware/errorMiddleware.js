function notFoundHandler(req, res, _next) {
  res.status(404).json({
    success: false,
    message: `API endpoint not found: ${req.method} ${req.originalUrl}`,
  });
}

function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid resource identifier';
  } else if (err.code === 11000) {
    statusCode = 409;
    const duplicateKey = Object.keys(err.keyValue || {})[0] || 'field';
    message = `A record with this ${duplicateKey} already exists.`;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((v) => v.message)
      .join(', ');
  }

  if (statusCode >= 500 && process.env.NODE_ENV !== 'test') {
    console.error('[ServerError]', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
}

module.exports = { notFoundHandler, errorHandler };

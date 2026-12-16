const { ApiError } = require('../utils/apiResponse');

function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const firstIssue = result.error.issues[0];
      return next(new ApiError(400, firstIssue?.message || 'Invalid request data'));
    }
    req.validatedBody = result.data;
    next();
  };
}

module.exports = { validateBody };

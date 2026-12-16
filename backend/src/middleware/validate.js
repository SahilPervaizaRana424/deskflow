const AppError = require('../utils/AppError');

/*
  Usage: router.post('/', validate(myJoiSchema), handler)
  Validates req.body against the schema.
*/
const validate = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    const message = error.details.map((d) => d.message).join(', ');
    return next(new AppError(message, 422));
  }

  req.body = value;
  next();
};

module.exports = validate;

const Joi = require('joi');

const createCommentSchema = Joi.object({
  body:       Joi.string().trim().min(1).required(),
  isInternal: Joi.boolean().default(false),
});

module.exports = { createCommentSchema };

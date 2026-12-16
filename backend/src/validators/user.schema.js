const Joi = require('joi');

const updateUserSchema = Joi.object({
  name: Joi.string().trim().min(2).max(80),
}).min(1);

const changeRoleSchema = Joi.object({
  role: Joi.string().valid('admin', 'agent', 'customer').required(),
});

module.exports = { updateUserSchema, changeRoleSchema };

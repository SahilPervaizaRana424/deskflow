const Joi = require('joi');

// Company + first admin registration (public endpoint, no existing tenant required)
const registerCompanySchema = Joi.object({
  companyName: Joi.string().trim().min(2).max(100).required(),
  companySlug: Joi.string().trim().lowercase().min(2).max(50)
    .pattern(/^[a-z0-9-]+$/).required()
    .messages({ 'string.pattern.base': 'Slug may only contain lowercase letters, numbers and hyphens' }),
  name: Joi.string().trim().min(2).max(80).required(),
  email: Joi.string().email().lowercase().required(),
  password: Joi.string().min(8).max(128).required(),
});

// Add user to an existing tenant (admin-protected workflow)
const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(80).required(),
  email: Joi.string().email().lowercase().required(),
  password: Joi.string().min(8).max(128).required(),
  role: Joi.string().valid('agent', 'customer').default('customer'),
});

const loginSchema = Joi.object({
  email: Joi.string().email().lowercase().required(),
  password: Joi.string().required(),
});

const refreshSchema = Joi.object({
  refreshToken: Joi.string().uuid().required(),
});

module.exports = { registerCompanySchema, registerSchema, loginSchema, refreshSchema };

const Joi = require('joi');
const { STATUSES } = require('../utils/statusFlow');

const createTicketSchema = Joi.object({
  title:       Joi.string().trim().min(3).max(200).required(),
  description: Joi.string().trim().min(10).required(),
  priority:    Joi.string().valid('low', 'medium', 'high', 'urgent').default('medium'),
  tags:        Joi.array().items(Joi.string().trim()).default([]),
});

const updateTicketSchema = Joi.object({
  title:       Joi.string().trim().min(3).max(200),
  description: Joi.string().trim().min(10),
  priority:    Joi.string().valid('low', 'medium', 'high', 'urgent'),
  tags:        Joi.array().items(Joi.string().trim()),
  status:      Joi.string().valid(...STATUSES),
}).min(1);

const changeStatusSchema = Joi.object({
  status: Joi.string().valid(...STATUSES).required(),
});

const assignTicketSchema = Joi.object({
  agentId: Joi.string().hex().length(24).allow(null).required(),
});

module.exports = {
  createTicketSchema,
  updateTicketSchema,
  changeStatusSchema,
  assignTicketSchema,
};

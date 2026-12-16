const ticketService = require('../services/ticket.service');

const createTicket = async (req, res, next) => {
  try {
    const ticket = await ticketService.createTicket(req.body, req.user, req.tenant);
    res.status(201).json({ status: 'success', data: { ticket } });
  } catch (err) { next(err); }
};

const listTickets = async (req, res, next) => {
  try {
    const result = await ticketService.listTickets(req.query, req.user, req.tenant);
    res.json({ status: 'success', data: result });
  } catch (err) { next(err); }
};

const getTicket = async (req, res, next) => {
  try {
    const ticket = await ticketService.getTicketById(req.params.id, req.user, req.tenant);
    res.json({ status: 'success', data: { ticket } });
  } catch (err) { next(err); }
};

const updateTicket = async (req, res, next) => {
  try {
    const ticket = await ticketService.updateTicket(req.params.id, req.body, req.user, req.tenant);
    res.json({ status: 'success', data: { ticket } });
  } catch (err) { next(err); }
};

const changeStatus = async (req, res, next) => {
  try {
    const ticket = await ticketService.changeStatus(req.params.id, req.body.status, req.user, req.tenant);
    res.json({ status: 'success', data: { ticket } });
  } catch (err) { next(err); }
};

const assignTicket = async (req, res, next) => {
  try {
    const ticket = await ticketService.assignTicket(req.params.id, req.body.agentId, req.user, req.tenant);
    res.json({ status: 'success', data: { ticket } });
  } catch (err) { next(err); }
};

const deleteTicket = async (req, res, next) => {
  try {
    await ticketService.deleteTicket(req.params.id, req.user, req.tenant);
    res.status(204).send();
  } catch (err) { next(err); }
};

module.exports = {
  createTicket,
  listTickets,
  getTicket,
  updateTicket,
  changeStatus,
  assignTicket,
  deleteTicket,
};

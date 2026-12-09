const router = require('express').Router({ mergeParams: true });
const authenticate    = require('../middleware/auth');
const authorize       = require('../middleware/rbac');
const tenantContext   = require('../middleware/tenantContext');
const validate        = require('../middleware/validate');
const cacheMiddleware = require('../middleware/cache');
const {
  createTicketSchema,
  updateTicketSchema,
  changeStatusSchema,
  assignTicketSchema,
} = require('../validators/ticket.schema');
const {
  createTicket,
  listTickets,
  getTicket,
  updateTicket,
  changeStatus,
  assignTicket,
  deleteTicket,
} = require('../controllers/ticket.controller');

router.use(tenantContext, authenticate);

router.get('/',    cacheMiddleware('tickets'), listTickets);
router.post('/',   validate(createTicketSchema), createTicket);
router.get('/:id', getTicket);
router.patch('/:id', authorize('admin', 'agent'), validate(updateTicketSchema), updateTicket);
router.patch('/:id/status', validate(changeStatusSchema), changeStatus);
router.patch('/:id/assign', authorize('admin', 'agent'), validate(assignTicketSchema), assignTicket);
router.delete('/:id', authorize('admin'), deleteTicket);

module.exports = router;

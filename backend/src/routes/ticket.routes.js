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

// All authenticated users can list and create tickets (service enforces role filtering)
router.get('/',    cacheMiddleware('tickets'), listTickets);
router.post('/',   validate(createTicketSchema), createTicket);

// All authenticated users can view a ticket (service enforces customer ownership)
router.get('/:id', getTicket);

// PATCH /:id — all roles may call; service enforces what each role can change
router.patch('/:id', validate(updateTicketSchema), updateTicket);

// Dedicated status endpoint (backward-compat alias; also used by agents/admins)
router.patch('/:id/status', authorize('admin', 'agent'), validate(changeStatusSchema), changeStatus);

// Only admin/agent can assign
router.patch('/:id/assign', authorize('admin', 'agent'), validate(assignTicketSchema), assignTicket);

// Only admin can delete
router.delete('/:id', authorize('admin'), deleteTicket);

module.exports = router;

/*
  Valid ticket status transitions.
  A ticket can only move forward along allowed paths.
  Admins and agents can reopen a resolved/closed ticket.
*/
const TRANSITIONS = {
  open:        ['in_progress', 'closed'],
  in_progress: ['resolved', 'open'],
  resolved:    ['closed', 'open'],
  closed:      ['open'],
};

const isValidTransition = (from, to) => {
  return TRANSITIONS[from]?.includes(to) ?? false;
};

const STATUSES = Object.keys(TRANSITIONS);

module.exports = { isValidTransition, STATUSES, TRANSITIONS };

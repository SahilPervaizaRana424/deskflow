const Ticket = require('../models/Ticket');
const User   = require('../models/User');

const getStats = async (req, res, next) => {
  try {
    const tenantId = req.tenant._id;

    const [
      byStatus,
      byPriority,
      byAgent,
      totalUsers,
      recentTickets,
    ] = await Promise.all([
      Ticket.aggregate([
        { $match: { tenantId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),

      Ticket.aggregate([
        { $match: { tenantId } },
        { $group: { _id: '$priority', count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),

      Ticket.aggregate([
        { $match: { tenantId, assignedTo: { $ne: null }, status: { $in: ['open', 'in_progress'] } } },
        { $group: { _id: '$assignedTo', openCount: { $sum: 1 } } },
        { $sort: { openCount: -1 } },
        { $limit: 10 },
        {
          $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: '_id',
            as: 'agent',
          },
        },
        { $unwind: '$agent' },
        { $project: { openCount: 1, 'agent.name': 1, 'agent.email': 1 } },
      ]),

      User.countDocuments({ tenantId, isActive: true }),

      Ticket.find({ tenantId })
        .select('title status priority createdAt createdBy')
        .populate('createdBy', 'name')
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    // Required format: byStatus as a flat map  { open: N, in_progress: N, ... }
    const statusMap   = Object.fromEntries(byStatus.map((s) => [s._id, s.count]));
    const priorityMap = Object.fromEntries(byPriority.map((p) => [p._id, p.count]));
    const total = Object.values(statusMap).reduce((a, b) => a + b, 0);

    res.json({
      status: 'success',
      data: {
        tickets: {
          total,
          byStatus: {
            open:        statusMap.open        || 0,
            in_progress: statusMap.in_progress || 0,
            resolved:    statusMap.resolved    || 0,
            closed:      statusMap.closed      || 0,
          },
          byPriority: priorityMap,
        },
        recentTickets,
        agents: {
          topByOpenTickets: byAgent,
        },
        users: {
          total: totalUsers,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getStats };

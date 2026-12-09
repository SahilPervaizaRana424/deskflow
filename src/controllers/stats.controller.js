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
      // count tickets grouped by status
      Ticket.aggregate([
        { $match: { tenantId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),

      // count tickets grouped by priority
      Ticket.aggregate([
        { $match: { tenantId } },
        { $group: { _id: '$priority', count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),

      // top agents by number of assigned open/in-progress tickets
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

      // total active users in tenant
      User.countDocuments({ tenantId, isActive: true }),

      // 5 most recently created tickets
      Ticket.find({ tenantId })
        .select('title status priority createdAt createdBy')
        .populate('createdBy', 'name')
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    // reshape arrays into key → count maps for easier consumption
    const statusMap   = Object.fromEntries(byStatus.map((s) => [s._id, s.count]));
    const priorityMap = Object.fromEntries(byPriority.map((p) => [p._id, p.count]));

    res.json({
      status: 'success',
      data: {
        tickets: {
          byStatus: statusMap,
          byPriority: priorityMap,
          total: Object.values(statusMap).reduce((a, b) => a + b, 0),
        },
        agents: {
          topByOpenTickets: byAgent,
        },
        users: {
          total: totalUsers,
        },
        recentTickets,
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getStats };

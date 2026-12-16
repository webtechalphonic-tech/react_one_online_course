const Order = require('../models/Order');
const Course = require('../models/Course');
const User = require('../models/User');
const Enquiry = require('../models/Enquiry');
const Coupon = require('../models/Coupon');
const Enrollment = require('../models/Enrollment');
const Notification = require('../models/Notification');
const { sendSuccess, asyncHandler } = require('../utils/apiResponse');
const { syncCourseExpiries } = require('../services/expiryService');

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function resolveDateRange(query) {
  const now = new Date();
  const range = String(query.range || 'all');
  if (range === 'today') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return { createdAt: { $gte: start } };
  }
  if (range === 'yesterday') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return { createdAt: { $gte: start, $lt: end } };
  }
  if (range === '7d') {
    return { createdAt: { $gte: new Date(now.getTime() - 7 * 86400000) } };
  }
  if (range === '30d') {
    return { createdAt: { $gte: new Date(now.getTime() - 30 * 86400000) } };
  }
  if (range === 'month') {
    return { createdAt: { $gte: new Date(now.getFullYear(), now.getMonth(), 1) } };
  }
  if (range === 'custom' && (query.startDate || query.endDate)) {
    const cond = {};
    if (query.startDate) cond.$gte = new Date(query.startDate);
    if (query.endDate) {
      const end = new Date(query.endDate);
      end.setHours(23, 59, 59, 999);
      cond.$lte = end;
    }
    return { createdAt: cond };
  }
  return {};
}

exports.getDashboardOverview = asyncHandler(async (req, res) => {
  await syncCourseExpiries();
  const now = new Date();
  const dateFilter = resolveDateRange(req.query);

  const [
    revenueAgg,
    refundAgg,
    totalOrders,
    paidOrdersCount,
    pendingOrdersCount,
    refundedOrdersCount,
    totalCourses,
    totalStudents,
    activeStudents,
    pendingEnquiries,
    activeCoupons,
    expiredCoursesCount,
    popularCourses,
    recentlyAddedCourses,
    lowPerformingCourses,
    expiringAccess,
    topCoupons,
    recentOrders,
    recentEnquiries,
    recentRegistrations,
    notifications,
  ] = await Promise.all([
    Order.aggregate([
      { $match: { paymentStatus: 'paid', ...dateFilter } },
      { $group: { _id: null, total: { $sum: '$finalAmount' } } },
    ]),
    Order.aggregate([
      { $match: { paymentStatus: 'refunded', ...dateFilter } },
      { $group: { _id: null, total: { $sum: '$finalAmount' }, count: { $sum: 1 } } },
    ]),
    Order.countDocuments(dateFilter),
    Order.countDocuments({ paymentStatus: 'paid', ...dateFilter }),
    Order.countDocuments({ paymentStatus: 'pending', ...dateFilter }),
    Order.countDocuments({ paymentStatus: 'refunded', ...dateFilter }),
    Course.countDocuments(),
    User.countDocuments(dateFilter),
    User.countDocuments({ isActive: true }),
    Enquiry.countDocuments({ status: { $in: ['New', 'In Progress'] } }),
    Coupon.countDocuments({ isActive: true, expiryDate: { $gte: now } }),
    Enrollment.countDocuments({ status: 'expired' }),
    Course.find()
      .select('title slug enrolledCount sellingPrice rating thumbnail')
      .sort({ enrolledCount: -1, rating: -1 })
      .limit(5)
      .lean(),
    Course.find()
      .select('title slug sellingPrice isPublished createdAt thumbnail')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
    Course.find({ isPublished: true })
      .select('title slug enrolledCount sellingPrice rating')
      .sort({ enrolledCount: 1 })
      .limit(4)
      .lean(),
    Enrollment.find({
      status: 'active',
      expiresAt: {
        $gt: now,
        $lte: new Date(now.getTime() + 30 * 86400000),
      },
    })
      .populate('user', 'name email')
      .populate('course', 'title slug')
      .sort({ expiresAt: 1 })
      .limit(5)
      .lean(),
    Coupon.find()
      .select('code title usedCount discountValue discountType')
      .sort({ usedCount: -1 })
      .limit(5)
      .lean(),
    Order.find(dateFilter)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .limit(6)
      .lean(),
    Enquiry.find(dateFilter).sort({ createdAt: -1 }).limit(6).lean(),
    User.find(dateFilter)
      .select('name email phone createdAt isActive')
      .sort({ createdAt: -1 })
      .limit(6)
      .lean(),
    Notification.find({ recipientType: 'admin' }).sort({ createdAt: -1 }).limit(10).lean(),
  ]);

  // Last 6 months series + Last 7 days daily sales
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const sevenDaysAgo = new Date(now.getTime() - 6 * 86400000);

  const [monthlyRevRaw, monthlyUsersRaw, dailySalesRaw, courseSalesRaw] = await Promise.all([
    Order.aggregate([
      { $match: { paymentStatus: 'paid', createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { y: { $year: '$createdAt' }, m: { $month: '$createdAt' } },
          revenue: { $sum: '$finalAmount' },
          orders: { $sum: 1 },
        },
      },
    ]),
    User.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { y: { $year: '$createdAt' }, m: { $month: '$createdAt' } },
          students: { $sum: 1 },
        },
      },
    ]),
    Order.aggregate([
      { $match: { paymentStatus: 'paid', createdAt: { $gte: sevenDaysAgo } } },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
          },
          revenue: { $sum: '$finalAmount' },
          orders: { $sum: 1 },
        },
      },
    ]),
    Order.aggregate([
      { $match: { paymentStatus: 'paid', ...dateFilter } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.title',
          sales: { $sum: 1 },
          revenue: { $sum: '$items.sellingPrice' },
        },
      },
      { $sort: { revenue: -1 } },
      { $limit: 5 },
    ]),
  ]);

  const monthlySeries = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    const revRow = monthlyRevRaw.find((r) => r._id.y === y && r._id.m === m);
    const usrRow = monthlyUsersRaw.find((r) => r._id.y === y && r._id.m === m);
    monthlySeries.push({
      month: MONTH_NAMES[m - 1],
      revenue: revRow?.revenue || 0,
      orders: revRow?.orders || 0,
      registrations: usrRow?.students || 0,
    });
  }

  const dailySales = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400000);
    const key = d.toISOString().slice(0, 10);
    const found = dailySalesRaw.find((r) => r._id === key);
    dailySales.push({
      day: d.toLocaleDateString('en-IN', { weekday: 'short' }),
      date: key,
      revenue: found?.revenue || 0,
      orders: found?.orders || 0,
    });
  }

  return sendSuccess(res, {
    kpis: {
      totalRevenue: revenueAgg[0]?.total || 0,
      totalOrders,
      totalCourses,
      totalStudents,
      activeStudents,
      pendingEnquiries,
      activeCoupons,
      expiredCourses: expiredCoursesCount,
      totalRefunds: refundAgg[0]?.total || 0,
      refundCount: refundAgg[0]?.count || 0,
    },
    charts: {
      monthlySeries,
      dailySales,
      courseSales: courseSalesRaw.map((r) => ({
        courseTitle: r._id,
        sales: r.sales,
        revenue: r.revenue,
      })),
      couponUsage: topCoupons,
      orderStatistics: {
        paid: paidOrdersCount,
        pending: pendingOrdersCount,
        refunded: refundedOrdersCount,
      },
      popularCourses,
    },
    recentlyAddedCourses,
    lowPerformingCourses,
    expiringAccess,
    recentOrders,
    recentEnquiries,
    recentRegistrations,
    notifications,
  });
});

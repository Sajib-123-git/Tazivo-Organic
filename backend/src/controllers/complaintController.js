const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const complaintService = require('../services/complaintService');

const listComplaints = asyncHandler(async (req, res) => {
  const userId = req.user.role === 'ADMIN' ? req.query.userId : req.user.userId;
  const complaints = await complaintService.listComplaints({
    userId,
    status: req.query.status,
    priority: req.query.priority,
    search: req.query.search,
  });
  sendSuccess(res, { data: complaints });
});

const createComplaint = asyncHandler(async (req, res) => {
  const complaint = await complaintService.submitComplaint({
    ...req.body,
    userId: req.user.userId,
  });
  sendSuccess(res, { statusCode: 201, message: 'Complaint submitted', data: complaint });
});

const updateComplaint = asyncHandler(async (req, res) => {
  const complaint = await complaintService.resolveComplaint(Number(req.params.id), {
    ...req.body,
    adminUserId: req.user.userId,
  });
  sendSuccess(res, { message: 'Complaint updated', data: complaint });
});

module.exports = {
  listComplaints,
  createComplaint,
  updateComplaint,
};

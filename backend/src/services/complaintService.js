const AppError = require('../utils/AppError');
const complaintRepo = require('../repositories/complaintRepository');
const orderRepo = require('../repositories/orderRepository');

async function listComplaints(filters) {
  return complaintRepo.findComplaints(filters);
}

async function submitComplaint({ userId, orderId, subject, description, priority }) {
  if (orderId) {
    const order = await orderRepo.findOrderById(Number(orderId));
    if (!order || order.CUSTOMER_ID !== userId) {
      throw new AppError('Referenced order not found for your account', 404);
    }
  }
  const id = await complaintRepo.createComplaint({
    userId,
    orderId: orderId ? Number(orderId) : null,
    subject,
    description,
    priority,
  });
  return complaintRepo.findComplaintById(id);
}

async function resolveComplaint(complaintId, { status, adminResponse, adminUserId }) {
  const affected = await complaintRepo.updateComplaintResolution(complaintId, {
    status,
    adminResponse,
    adminUserId,
  });
  if (!affected) {
    throw new AppError('Complaint not found', 404);
  }
  return complaintRepo.findComplaintById(complaintId);
}

module.exports = {
  listComplaints,
  submitComplaint,
  resolveComplaint,
};

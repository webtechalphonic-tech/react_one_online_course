const crypto = require('crypto');
const AccessCode = require('../models/AccessCode');
const Order = require('../models/Order');
const Enquiry = require('../models/Enquiry');

const ALPHANUM = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Excludes ambiguous O/0, I/1

function randomBlock(len = 4) {
  const bytes = crypto.randomBytes(len);
  let out = '';
  for (let i = 0; i < len; i++) {
    out += ALPHANUM[bytes[i] % ALPHANUM.length];
  }
  return out;
}

async function generateUniqueAccessCode() {
  for (let attempt = 0; attempt < 12; attempt++) {
    const candidate = `EDU-${randomBlock(4)}-${randomBlock(4)}`;
    const exists = await AccessCode.exists({ code: candidate });
    if (!exists) return candidate;
  }
  return `EDU-${randomBlock(5)}-${Date.now().toString(36).toUpperCase().slice(-4)}`;
}

async function generateUniqueOrderNumber() {
  const year = new Date().getFullYear();
  const count = await Order.countDocuments();
  const seq = String(10001 + count);
  const candidate = `EDU-${year}-${seq}`;
  const exists = await Order.exists({ orderNumber: candidate });
  if (!exists) return candidate;
  return `EDU-${year}-${seq}-${randomBlock(2)}`;
}

async function generateUniqueEnquiryId() {
  const year = new Date().getFullYear();
  const count = await Enquiry.countDocuments();
  const candidate = `ENQ-${year}-${String(1001 + count)}`;
  const exists = await Enquiry.exists({ enquiryId: candidate });
  if (!exists) return candidate;
  return `ENQ-${year}-${String(1001 + count)}-${randomBlock(2)}`;
}

module.exports = {
  generateUniqueAccessCode,
  generateUniqueOrderNumber,
  generateUniqueEnquiryId,
};

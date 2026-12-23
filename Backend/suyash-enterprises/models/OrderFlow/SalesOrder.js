const mongoose = require('mongoose');

const item = new mongoose.Schema({
  itemId: { type: mongoose.Schema.Types.ObjectId, required: true },
  itemName: String,
  qty: { type: Number, required: true, min: 0.001 },
  rate: { type: Number, default: 0, min: 0 },
  taxPercent: { type: Number, default: 0, min: 0 },
}, { _id: false });

module.exports = mongoose.models.OrderFlowSalesOrder || mongoose.model('OrderFlowSalesOrder', new mongoose.Schema({
  docNo: { type: String, required: true, unique: true },
  date: { type: Date, default: Date.now },
  deliveryDate: { type: Date, required: true },
  partyId: { type: mongoose.Schema.Types.ObjectId, required: true },
  partyName: String,
  partyAddress: String,
  items: [item],
  total: Number,
  remarks: String,
  status: { type: String, enum: ['Draft', 'Confirmed', 'In Progress', 'Completed', 'Cancelled'], default: 'Draft' },
  statusHistory: [{ _id: false, status: String, at: { type: Date, default: Date.now } }],
}, { timestamps: true }));
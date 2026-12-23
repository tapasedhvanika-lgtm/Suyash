const mongoose = require('mongoose');

const item = new mongoose.Schema({
  itemId: { type: mongoose.Schema.Types.ObjectId, required: true },
  itemName: String,
  qty: { type: Number, required: true, min: 0.001 },
}, { _id: false });

const schema = new mongoose.Schema({
  docNo: { type: String, required: true, unique: true },
  date: { type: Date, default: Date.now },
  requiredDate: { type: Date, required: true },
  sourceId: { type: mongoose.Schema.Types.ObjectId, ref: 'OrderFlowSalesOrder', required: true },
  sourceNo: String,
  customerName: String,
  items: [item],
  remarks: String,
  status: { type: String, enum: ['Draft', 'Confirmed', 'Cancelled'], default: 'Draft' },
}, { timestamps: true });

module.exports =
  mongoose.models.OrderFlowPurchaseRequisition || mongoose.model('OrderFlowPurchaseRequisition', schema);
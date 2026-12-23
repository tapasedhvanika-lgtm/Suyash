const mongoose = require('mongoose');

const item = new mongoose.Schema({
  itemId: { type: mongoose.Schema.Types.ObjectId, required: true },
  itemName: String,
  qty: { type: Number, required: true, min: 0.001 },
  rate: { type: Number, default: 0, min: 0 },
  taxPercent: { type: Number, default: 0, min: 0 },
}, { _id: false });

const schema = new mongoose.Schema({
  docNo: { type: String, required: true, unique: true },
  date: { type: Date, default: Date.now },
  invoiceNo: { type: String, required: true, trim: true },
  invoiceDate: Date,
  sourceId: { type: mongoose.Schema.Types.ObjectId, ref: 'OrderFlowPurchaseOrder', required: true },
  sourceNo: String,
  requisitionNo: String,
  salesOrderNo: String,
  supplierId: { type: mongoose.Schema.Types.ObjectId, required: true },
  supplierName: String,
  supplierAddress: String,
  items: [item],
  total: Number,
  remarks: String,
  status: { type: String, enum: ['Draft', 'Confirmed', 'Cancelled'], default: 'Draft' },
}, { timestamps: true });

module.exports =
  mongoose.models.OrderFlowRMReceipt || mongoose.model('OrderFlowRMReceipt', schema);
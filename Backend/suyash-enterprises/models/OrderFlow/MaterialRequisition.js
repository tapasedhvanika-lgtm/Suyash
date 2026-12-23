const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema({
  itemName: { type: String, required: true },
  qty: { type: Number, required: true, min: 0.001 }
}, { _id: false });

const schema = new mongoose.Schema({
  docNo: { type: String, required: true, unique: true },
  date: { type: Date, required: true },
  salesOrderId: { type: mongoose.Schema.Types.ObjectId, default: null },
  salesOrderNo: { type: String, default: '' },
  requestedBy: { type: String, required: true, trim: true },
  remarks: { type: String, default: '' },
  items: {
    type: [itemSchema],
    validate: [(v) => v.length > 0, 'Add at least one raw material']
  },
  status: {
    type: String,
    enum: ['Draft', 'Approved', 'Partly Issued', 'Issued', 'Cancelled'],
    default: 'Draft'
  },
  createdBy: { type: mongoose.Schema.Types.ObjectId },
  updatedBy: { type: mongoose.Schema.Types.ObjectId }
}, { timestamps: true });

module.exports = mongoose.model('OrderFlowMaterialRequisition', schema);
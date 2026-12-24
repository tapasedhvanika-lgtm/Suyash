const mongoose = require('mongoose');
const Product = require('./Product');

const itemSchema = new mongoose.Schema({
  material: { type: String, required: true, trim: true }, // raw material ka naam
  usedQty: { type: Number, required: true, min: 0.001 }
}, { _id: false });

const schema = new mongoose.Schema({
  goodsNo: { type: String, required: true, unique: true },
  date: { type: Date, required: true },
  materialIssue: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'OrderFlowMaterialIssue',
    required: true
  },
  type: { type: String, enum: ['SFG', 'FG'], required: true },
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: Product.modelName,
    required: true
  },
  quantity: { type: Number, required: true, min: 0.001 },
  uom: { type: mongoose.Schema.Types.ObjectId, required: true },
  items: {
    type: [itemSchema],
    validate: [(v) => v.length > 0, 'Add at least one raw material']
  },
  status: { type: String, enum: ['Draft', 'Posted', 'Cancelled'], default: 'Draft' },
  createdBy: { type: mongoose.Schema.Types.ObjectId },
  updatedBy: { type: mongoose.Schema.Types.ObjectId }
}, { timestamps: true });

module.exports = mongoose.models.OrderFlowGoods || mongoose.model('OrderFlowGoods', schema);
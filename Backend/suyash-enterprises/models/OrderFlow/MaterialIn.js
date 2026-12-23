const mongoose = require('mongoose');
const { Schema } = mongoose;

const qty = { type: Number, default: 0, min: 0 };
const user = { type: Schema.Types.ObjectId, ref: 'User' };

const materialInSchema = new Schema(
  {
    inwardNo: { type: String, required: true, unique: true },
    date: { type: Date, required: true },
    jobWorkOut: { type: Schema.Types.ObjectId, ref: 'JobWorkOut', required: true },
    items: [
      {
        goods: { type: Schema.Types.ObjectId, ref: 'OrderFlowGoods', required: true }, // sahi ref
        receivedQty: qty,
        rejectedQty: qty,
        damagedQty: qty,
        shortQty: qty
      }
    ],
    remarks: { type: String, trim: true },
    status: { type: String, enum: ['Draft', 'Posted', 'Cancelled'], default: 'Draft' },
    createdBy: user,
    updatedBy: user,
    history: [{ _id: false, action: String, by: user, at: { type: Date, default: Date.now }, data: Schema.Types.Mixed }]
  },
  { timestamps: true }
);

module.exports = mongoose.models.MaterialIn || mongoose.model('MaterialIn', materialInSchema);
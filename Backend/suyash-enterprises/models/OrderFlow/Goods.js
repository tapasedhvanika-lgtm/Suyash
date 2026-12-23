const mongoose = require('mongoose');
const { Schema } = mongoose;

const goodsSchema = new Schema(
  {
    goodsNo: { type: String, required: true, unique: true },
    date: { type: Date, required: true },
    materialIssue: { type: Schema.Types.ObjectId, ref: 'MaterialIssue', required: true },
    type: { type: String, enum: ['SFG', 'FG'], required: true },
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, required: true, min: [0.001, 'Output quantity must be more than 0'] },
    uom: { type: Schema.Types.ObjectId, ref: 'Uom', required: true },
    items: [
      {
        material: { type: Schema.Types.ObjectId, ref: 'RawMaterial', required: true },
        usedQty: { type: Number, required: true, min: 0.001 }
      }
    ],
    status: { type: String, enum: ['Draft', 'Posted', 'Cancelled'], default: 'Draft' },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: true }
);

module.exports = mongoose.models.Goods || mongoose.model('Goods', goodsSchema);
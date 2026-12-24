const mongoose = require('mongoose');
const { Schema } = mongoose;
const user = { type: Schema.Types.ObjectId, ref: 'User' };

const schema = new Schema(
  {
    conversionNo: { type: String, required: true, unique: true },
    date: { type: Date, required: true },
    materialIn: { type: Schema.Types.ObjectId, ref: 'MaterialIn', required: true },
    goods: { type: Schema.Types.ObjectId, ref: 'OrderFlowGoods', required: true }, // <-- sirf ye badla
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },       // ye sahi hai
    qty: { type: Number, required: true, min: 0.001 },
    remarks: { type: String, trim: true },
    status: { type: String, enum: ['Draft', 'Posted', 'Cancelled'], default: 'Draft' },
    createdBy: user,
    updatedBy: user,
    history: [{ _id: false, action: String, by: user, at: { type: Date, default: Date.now } }]
  },
  { timestamps: true }
);

module.exports = mongoose.models.ConvertToFG || mongoose.model('ConvertToFG', schema);
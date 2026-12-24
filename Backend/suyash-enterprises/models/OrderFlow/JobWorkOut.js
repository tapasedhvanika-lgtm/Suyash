const mongoose = require('mongoose');
const { Schema } = mongoose;

const jobWorkOutSchema = new Schema(
  {
    challanNo: { type: String, required: true, unique: true },
    date: { type: Date, required: true },
    jobWorker: { type: Schema.Types.ObjectId, ref: 'Supplier', required: true },
    processType: { type: Schema.Types.ObjectId, ref: 'OrderFlowProcessType', required: true },
    items: [
      {
        goods: { type: Schema.Types.ObjectId, ref: 'OrderFlowGoods', required: true },
        qty: { type: Number, required: true, min: 0.001 }
      }
    ],
    vehicleNo: { type: String, trim: true },
    expectedReturnDate: Date,
    remarks: { type: String, trim: true },
    status: { type: String, enum: ['Draft', 'Posted', 'Cancelled'], default: 'Draft' },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: true }
);

module.exports = mongoose.models.JobWorkOut || mongoose.model('JobWorkOut', jobWorkOutSchema);
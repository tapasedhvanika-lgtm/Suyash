// Backend/suyash-enterprises/models/OrderFlow/ProcessType.js
const mongoose = require('mongoose');

const processTypeSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Process name is required'], trim: true },
    description: { type: String, trim: true, default: '' },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: true }
);

// "Paint" and "paint" count as the same name
processTypeSchema.index({ name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

module.exports =
  mongoose.models.OrderFlowProcessType ||
  mongoose.model('OrderFlowProcessType', processTypeSchema, 'orderflow_processtypes');
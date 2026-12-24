const mongoose = require('mongoose');

const processTypeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Process name is required'],
      trim: true,
      minlength: [2, 'Process name must be at least 2 characters'],
      maxlength: [50, 'Process name cannot be more than 50 characters']
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [250, 'Description cannot be more than 250 characters']
    },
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
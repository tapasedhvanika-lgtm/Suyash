const mongoose = require('mongoose');

const taxConfigSchema = new mongoose.Schema(
  {
    taxName: {
      type: String,
      required: [true, 'Tax Name is required'],
      trim: true,
    },
    rate: {
      type: Number,
      required: [true, 'Rate is required'],
      min: [0, 'Rate cannot be negative'],
    },
    invoiceSeries: {
      type: String,
      required: [true, 'Invoice Series is required'],
      trim: true,
    },
    status: {
      type: String,
      enum: ['Active', 'Inactive'],
      default: 'Active',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('TaxConfig', taxConfigSchema);
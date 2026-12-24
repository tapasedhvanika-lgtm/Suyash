const mongoose = require('mongoose');

const taxConfigSchema = new mongoose.Schema(
  {
    taxName: { type: String, required: [true, 'Tax Name is required'], trim: true, minlength: 2, maxlength: 50 },
    rate: {
      type: Number,
      required: [true, 'Rate is required'],
      min: [0, 'Rate cannot be negative'],
      max: [100, 'Rate cannot be more than 100']
    },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' }
  },
  { timestamps: true }
);

// Unique name, ignoring capital and small letters
taxConfigSchema.index({ taxName: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

module.exports = mongoose.models.TaxConfig || mongoose.model('TaxConfig', taxConfigSchema);








// const mongoose = require('mongoose');

// const taxConfigSchema = new mongoose.Schema(
//   {
//     taxName: {
//       type: String,
//       required: [true, 'Tax Name is required'],
//       trim: true,
//     },
//     rate: {
//       type: Number,
//       required: [true, 'Rate is required'],
//       min: [0, 'Rate cannot be negative'],
//     },
//     invoiceSeries: {
//       type: String,
//       required: [true, 'Invoice Series is required'],
//       trim: true,
//     },
//     status: {
//       type: String,
//       enum: ['Active', 'Inactive'],
//       default: 'Active',
//     },
//   },
//   { timestamps: true }
// );

// module.exports = mongoose.model('TaxConfig', taxConfigSchema);
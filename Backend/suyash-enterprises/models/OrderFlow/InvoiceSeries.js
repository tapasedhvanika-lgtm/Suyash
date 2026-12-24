const mongoose = require('mongoose');

const schema = new mongoose.Schema(
  {
    prefix: { type: String, required: true, trim: true, uppercase: true, match: [/^[A-Z]{1,3}$/, 'Prefix must be 1 to 3 letters'] },
    financialYear: { type: String, required: true, trim: true, match: [/^20\d{2}-\d{2}$/, 'Use a format like 2026-27'] },
    nextNumber: { type: Number, required: true, min: 1, default: 1 },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' }
  },
  { timestamps: true }
);
schema.index({ prefix: 1, financialYear: 1 }, { unique: true });

// Gives one number and moves to the next in a single step, so two users never get the same number
schema.statics.issueNumber = async function (id, session) {
  const series = await this.findOneAndUpdate(
    { _id: id, status: 'Active' },
    { $inc: { nextNumber: 1 } },
    { new: false, session }
  );
  if (!series) throw new Error('Active invoice series not found');
  return `${series.prefix}/${series.financialYear}/${String(series.nextNumber).padStart(4, '0')}`;
};

module.exports = mongoose.models.InvoiceSeries || mongoose.model('InvoiceSeries', schema);
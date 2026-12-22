const mongoose = require('mongoose');

const supplierSchema = new mongoose.Schema(
  {
    code: { type: String, required: true },
    name: { type: String, required: true },
    address: { type: String },
    contactPerson: { type: String },
    contactNumber: { type: String },
    email: { type: String },
    gstin: { type: String },
    pan: { type: String },
    type: { type: String, default: 'Supplier' },
    status: { type: String, default: 'Active' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: true }
);

module.exports = mongoose.models.Supplier || mongoose.model('Supplier', supplierSchema);
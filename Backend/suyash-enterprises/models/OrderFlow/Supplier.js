const mongoose = require('mongoose');

const text = { type: String, trim: true, default: '' };
const upper = { ...text, uppercase: true };

const supplierSchema = new mongoose.Schema(
  {
    code: {
      ...upper,
      required: [true, 'Code is required'],
      unique: true,
      match: [/^[A-Z]{2,5}-\d{3,}$/, 'Code must look like SUP-001 or JW-001']
    },
    name: {
      ...text,
      required: [true, 'Name is required'],
      minlength: [3, 'Name must be at least 3 characters'],
      maxlength: [100, 'Name cannot be more than 100 characters']
    },
    address: {
      ...text,
      required: [true, 'Address is required'],
      minlength: [10, 'Enter the full address (at least 10 characters)'],
      maxlength: [250, 'Address cannot be more than 250 characters']
    },
    contactPerson: { ...text, match: [/^[A-Za-z][A-Za-z .]{1,49}$/, 'Contact person can have only letters, spaces and dots'] },
    contactNumber: { ...text, match: [/^[6-9]\d{9}$/, 'Mobile number must be 10 digits and start with 6, 7, 8 or 9'] },
    email: { ...text, lowercase: true, match: [/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, 'Enter a valid email'] },
    gstin: {
      ...upper,
      match: [/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, 'Enter a valid 15-character GSTIN'],
      validate: {
        validator: function (v) {
          const pan = String(this.get('pan') || '').toUpperCase();
          return !v || !pan || v.slice(2, 12) === pan;
        },
        message: 'GSTIN does not match the PAN'
      }
    },
    pan: { ...upper, match: [/^[A-Z]{5}\d{4}[A-Z]$/, 'PAN must look like ABCDE1234F'] },
    type: { type: String, enum: ['Supplier', 'Job Worker'], default: 'Supplier' },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: true }
);

module.exports = mongoose.models.Supplier || mongoose.model('Supplier', supplierSchema);
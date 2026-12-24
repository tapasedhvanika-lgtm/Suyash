// Backend/suyash-enterprises/models/OrderFlow/Customer.js
const mongoose = require('mongoose');

const text = { type: String, trim: true, default: '' };
const upper = { ...text, uppercase: true };
const userRef = { type: mongoose.Schema.Types.ObjectId, ref: 'User' };

const customerSchema = new mongoose.Schema(
  {
    code: {
      ...upper,
      required: [true, 'Code is required'],
      unique: true,
      match: [/^[A-Z]{2,5}-\d{3,}$/, 'Code must look like CUST-001'],
    },
    name: {
      ...text,
      required: [true, 'Name is required'],
      minlength: [3, 'Name must be at least 3 characters'],
      maxlength: [100, 'Name cannot be more than 100 characters'],
    },
    address: {
      ...text,
      required: [true, 'Address is required'],
      minlength: [10, 'Enter the full address (at least 10 characters)'],
      maxlength: [250, 'Address cannot be more than 250 characters'],
    },
    shippingAddresses: [
      {
        label: text,
        line1: { type: String, required: true, trim: true },
        line2: text,
        city: text,
        state: text,
        pincode: text,
        country: text,
      },
    ],
    contactPerson: { ...text, match: [/^[A-Za-z][A-Za-z .]{1,49}$/, 'Contact person can have only letters, spaces and dots'] },
    contact: { ...text, match: [/^[6-9]\d{9}$/, 'Mobile number must be 10 digits and start with 6, 7, 8 or 9'] },
    email: { ...text, lowercase: true, match: [/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, 'Enter a valid email'] },
    gstin: {
      ...upper,
      match: [/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, 'Enter a valid 15-character GSTIN'],
      validate: {
        validator: function (v) {
          const pan = String(this.get('pan') || '').toUpperCase();
          return !v || !pan || v.slice(2, 12) === pan;
        },
        message: 'GSTIN does not match the PAN',
      },
    },
    pan: { ...upper, match: [/^[A-Z]{5}\d{4}[A-Z]$/, 'PAN must look like ABCDE1234F'] },
    type: { type: String, enum: ['Regular', 'OEM', 'Dealer'], default: 'Regular' },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
    createdBy: userRef,
    updatedBy: userRef,
  },
  { timestamps: true },
);

module.exports =
  mongoose.models.OrderFlowCustomer || mongoose.model('OrderFlowCustomer', customerSchema);




// // Backend/suyash-enterprises/models/OrderFlow/Customer.js
// const mongoose = require('mongoose');

// const text = { type: String, trim: true, default: '' };
// const userRef = { type: mongoose.Schema.Types.ObjectId, ref: 'User' };

// const customerSchema = new mongoose.Schema(
//   {
//     code: { type: String, required: true, trim: true },
//     name: { type: String, required: true, trim: true },
//     address: text,
//     shippingAddresses: [
//       {
//         label: text,
//         line1: { type: String, required: true, trim: true },
//         line2: text,
//         city: text,
//         state: text,
//         pincode: text,
//         country: text,
//       },
//     ],
//     contactPerson: text,
//     contact: text,
//     email: text,
//     gstin: { ...text, uppercase: true },
//     pan: { ...text, uppercase: true },
//     type: { type: String, enum: ['Regular', 'OEM', 'Dealer'], default: 'Regular' },
//     status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
//     createdBy: userRef,
//     updatedBy: userRef,
//   },
//   { timestamps: true },
// );

// module.exports =
//   mongoose.models.OrderFlowCustomer || mongoose.model('OrderFlowCustomer', customerSchema);
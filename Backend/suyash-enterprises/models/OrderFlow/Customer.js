// Backend/suyash-enterprises/models/OrderFlow/Customer.js
const mongoose = require('mongoose');

const text = { type: String, trim: true, default: '' };
const userRef = { type: mongoose.Schema.Types.ObjectId, ref: 'User' };

const customerSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    address: text,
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
    contactPerson: text,
    contact: text,
    email: text,
    gstin: { ...text, uppercase: true },
    pan: { ...text, uppercase: true },
    type: { type: String, enum: ['Regular', 'OEM', 'Dealer'], default: 'Regular' },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
    createdBy: userRef,
    updatedBy: userRef,
  },
  { timestamps: true },
);

module.exports =
  mongoose.models.OrderFlowCustomer || mongoose.model('OrderFlowCustomer', customerSchema);
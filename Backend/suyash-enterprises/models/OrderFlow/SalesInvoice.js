const mongoose = require('mongoose');
const Product = require('./Product');
const SalesOrder = require('./SalesOrder');
const Customer = require('./Customer');

const { Schema } = mongoose;
const user = { type: Schema.Types.ObjectId, ref: 'User' };

const itemSchema = new Schema(
  {
    item: { type: Schema.Types.ObjectId, ref: Product.modelName, required: true },
    qty: { type: Number, required: true, min: 0.001 },
    rate: { type: Number, default: 0, min: 0 },
    tax: { type: Number, default: 0, min: 0 }
  },
  { _id: false }
);

const salesInvoiceSchema = new Schema(
  {
    invoiceNo: { type: String, required: true, unique: true },
    date: { type: Date, required: true },
    salesOrder: { type: Schema.Types.ObjectId, ref: SalesOrder.modelName, required: true },
    customer: { type: Schema.Types.ObjectId, ref: Customer.modelName },
    items: {
      type: [itemSchema],
      validate: [(v) => v.length > 0, 'Add at least one invoice item']
    },
    grandTotal: { type: Number, default: 0 },
    remarks: { type: String, trim: true },
    status: { type: String, enum: ['Draft', 'Posted', 'Cancelled'], default: 'Draft' },
    createdBy: user,
    updatedBy: user
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.OrderFlowSalesInvoice ||
  mongoose.model('OrderFlowSalesInvoice', salesInvoiceSchema, 'orderflow_salesinvoices');
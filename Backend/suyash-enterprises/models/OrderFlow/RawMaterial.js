// Backend/suyash-enterprises/models/OrderFlow/RawMaterial.js
const mongoose = require('mongoose');

const rawMaterialSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Code is required'],
      unique: true,
      uppercase: true,
      trim: true
    },
    name: { type: String, required: [true, 'Name is required'], trim: true },
    description: { type: String, trim: true, default: '' },
    uom: { type: String, required: [true, 'Unit of measure is required'], trim: true },
    category: { type: String, required: [true, 'Category is required'], trim: true },
    stockTracking: { type: Boolean, default: true },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: true }
);

rawMaterialSchema.index({ createdAt: -1 });

// Own model name and collection, so it never mixes with another module's raw materials
module.exports =
  mongoose.models.OrderFlowRawMaterial ||
  mongoose.model('OrderFlowRawMaterial', rawMaterialSchema, 'orderflow_rawmaterials');
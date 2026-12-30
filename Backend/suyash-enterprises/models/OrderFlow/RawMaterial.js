// Backend/suyash-enterprises/models/OrderFlow/RawMaterial.js
const mongoose = require('mongoose');

const text = (label, min, max) => ({
  type: String,
  required: [true, `${label} is required`],
  trim: true,
  minlength: [min, `${label} must be at least ${min} characters`],
  maxlength: [max, `${label} can be at most ${max} characters`]
});

const rawMaterialSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Code is required'],
      unique: true,
      trim: true
    },
    name: text('Name', 2, 100),
    description: { type: String, trim: true, default: '', maxlength: [250, 'Description can be at most 250 characters'] },
    uom: { type: String, required: [true, 'Unit of measure is required'], trim: true },
    category: text('Category', 2, 50),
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




// // Backend/suyash-enterprises/models/OrderFlow/RawMaterial.js
// const mongoose = require('mongoose');

// const text = (label, min, max) => ({
//   type: String,
//   required: [true, `${label} is required`],
//   trim: true,
//   minlength: [min, `${label} must be at least ${min} characters`],
//   maxlength: [max, `${label} can be at most ${max} characters`]
// });

// const rawMaterialSchema = new mongoose.Schema(
//   {
//     code: {
//       type: String,
//       required: [true, 'Code is required'],
//       unique: true,
//       uppercase: true,
//       trim: true,
//       match: [/^[A-Z]{2,5}-\d{3,}$/, 'Code must look like RM-001']
//     },
//     name: text('Name', 2, 100),
//     description: { type: String, trim: true, default: '', maxlength: [250, 'Description can be at most 250 characters'] },
//     uom: { type: String, required: [true, 'Unit of measure is required'], trim: true },
//     category: text('Category', 2, 50),
//     stockTracking: { type: Boolean, default: true },
//     status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
//     createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
//     updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
//   },
//   { timestamps: true }
// );

// rawMaterialSchema.index({ createdAt: -1 });

// // Own model name and collection, so it never mixes with another module's raw materials
// module.exports =
//   mongoose.models.OrderFlowRawMaterial ||
//   mongoose.model('OrderFlowRawMaterial', rawMaterialSchema, 'orderflow_rawmaterials');
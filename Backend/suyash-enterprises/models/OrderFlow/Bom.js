const mongoose = require('mongoose');

const componentSchema = new mongoose.Schema(
  {
    rawMaterial: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'OrderFlowRawMaterial',
      required: [true, 'Raw material is required']
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      max: [1000000, 'Quantity cannot be more than 1000000'],
      validate: { validator: (v) => v > 0, message: 'Quantity must be more than 0' }
    },
    uom: { type: String, required: [true, 'UOM is required'], trim: true }
  },
  { _id: false }
);

const bomSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, required: [true, 'Product is required'] },
    version: {
      type: String,
      required: [true, 'Version is required'],
      trim: true,
      uppercase: true,
      maxlength: [10, 'Version cannot be more than 10 characters']
    },
    effectiveDate: { type: Date, required: [true, 'Effective date is required'] },
    // How many pieces the raw material quantities below can make
    baseQuantity: {
      type: Number,
      default: 1,
      min: [1, 'BOM makes must be 1 or more'],
      max: [1000000, 'BOM makes cannot be more than 1000000']
    },
    components: {
      type: [componentSchema],
      validate: [
        {
          validator: (list) => list.length > 0,
          message: 'Add at least one raw material'
        },
        {
          validator: (list) =>
            new Set(list.map((c) => String(c.rawMaterial))).size === list.length,
          message: 'The same raw material is added twice'
        }
      ]
    },
    remarks: { type: String, trim: true, default: '', maxlength: [250, 'Remarks cannot be more than 250 characters'] },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: true }
);

// One product cannot have the same version twice
bomSchema.index({ product: 1, version: 1 }, { unique: true });

module.exports =
  mongoose.models.OrderFlowBom || mongoose.model('OrderFlowBom', bomSchema, 'orderflow_boms');








// const mongoose = require('mongoose');

// const componentSchema = new mongoose.Schema(
//   {
//     rawMaterial: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: 'OrderFlowRawMaterial',
//       required: [true, 'Raw material is required']
//     },
//     quantity: {
//       type: Number,
//       required: [true, 'Quantity is required'],
//       max: [1000000, 'Quantity cannot be more than 1000000'],
//       validate: { validator: (v) => v > 0, message: 'Quantity must be more than 0' }
//     },
//     uom: { type: String, required: [true, 'UOM is required'], trim: true }
//   },
//   { _id: false }
// );

// const bomSchema = new mongoose.Schema(
//   {
//     product: { type: mongoose.Schema.Types.ObjectId, required: [true, 'Product is required'] },
//     version: {
//       type: String,
//       required: [true, 'Version is required'],
//       trim: true,
//       uppercase: true,
//       maxlength: [10, 'Version cannot be more than 10 characters']
//     },
//     effectiveDate: { type: Date, required: [true, 'Effective date is required'] },
//     components: {
//       type: [componentSchema],
//       validate: [
//         {
//           validator: (list) => list.length > 0,
//           message: 'Add at least one raw material'
//         },
//         {
//           validator: (list) =>
//             new Set(list.map((c) => String(c.rawMaterial))).size === list.length,
//           message: 'The same raw material is added twice'
//         }
//       ]
//     },
//     remarks: { type: String, trim: true, default: '', maxlength: [250, 'Remarks cannot be more than 250 characters'] },
//     status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
//     createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
//     updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
//   },
//   { timestamps: true }
// );

// // One product cannot have the same version twice
// bomSchema.index({ product: 1, version: 1 }, { unique: true });

// module.exports =
//   mongoose.models.OrderFlowBom || mongoose.model('OrderFlowBom', bomSchema, 'orderflow_boms');
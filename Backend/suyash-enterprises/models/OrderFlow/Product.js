const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  code: {
    type: String, required: [true, 'Code is required'], unique: true, trim: true
  },
  name: {
    type: String, required: [true, 'Name is required'], trim: true,
    minlength: [2, 'Name must be at least 2 characters'], maxlength: [100, 'Name can be at most 100 characters']
  },
  description: { type: String, trim: true, maxlength: [250, 'Description can be at most 250 characters'] },
  uom: { type: String, required: [true, 'Unit is required'] },
  openingStock: { type: Number, default: 0, min: [0, 'Opening stock cannot be negative'] },
  // Not on the form any more. Kept so that old records and usage checks still work
  rawMaterial: { type: mongoose.Schema.Types.ObjectId, ref: 'OrderFlowRawMaterial', default: null },
  category: { type: String, enum: ['SFG', 'FG'], required: [true, 'Category is required'] },
  status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

module.exports = mongoose.models.Product || mongoose.model('Product', productSchema);



// const mongoose = require('mongoose');

// const productSchema = new mongoose.Schema({
//   code: {
//     type: String, required: [true, 'Code is required'], unique: true, trim: true
//   },
//   name: {
//     type: String, required: [true, 'Name is required'], trim: true,
//     minlength: [2, 'Name must be at least 2 characters'], maxlength: [100, 'Name can be at most 100 characters']
//   },
//   description: { type: String, trim: true, maxlength: [250, 'Description can be at most 250 characters'] },
//   uom: { type: String, required: [true, 'Unit is required'] },
//   category: { type: String, enum: ['SFG', 'FG'], required: [true, 'Category is required'] },
//   status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
//   createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
//   updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
// }, { timestamps: true });

// module.exports = mongoose.models.Product || mongoose.model('Product', productSchema);




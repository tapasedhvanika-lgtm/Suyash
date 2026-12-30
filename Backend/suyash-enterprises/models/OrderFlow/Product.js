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
  category: { type: String, enum: ['SFG', 'FG'], required: [true, 'Category is required'] },
  status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

module.exports = mongoose.models.Product || mongoose.model('Product', productSchema);




// const mongoose = require('mongoose');

// const productSchema = new mongoose.Schema({
//   code: {
//     type: String, required: [true, 'Code is required'], unique: true, uppercase: true, trim: true,
//     match: [/^[A-Z]{2,5}-\d{2,}$/, 'Code must look like VLV-01']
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
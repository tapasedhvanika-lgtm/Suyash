const mongoose = require('mongoose');

const CATEGORIES = ['Weight', 'Count', 'Length', 'Area', 'Volume', 'Packaging', 'Others'];

const UomSchema = new mongoose.Schema({
  code: {
    type: String, trim: true, uppercase: true, unique: true,
    required: [true, 'Code is required'],
    match: [/^[A-Z]{1,10}$/, 'Code must be 1 to 10 letters only']
  },
  name: {
    type: String, trim: true,
    required: [true, 'Name is required'],
    match: [/^[A-Za-z][A-Za-z ]{1,49}$/, 'Name must be 2 to 50 letters']
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: { values: CATEGORIES, message: 'Select a valid category' }
  },
  status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

// No two units with the same name, ignoring capital letters
UomSchema.index({ name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

module.exports = mongoose.model('OF_Uom', UomSchema);
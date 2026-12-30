const mongoose = require('mongoose');

const userRef = { type: mongoose.Schema.Types.ObjectId, ref: 'User' };

const warehouseSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Code is required'],
      unique: true,
      trim: true
    },
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [3, 'Name must be at least 3 characters'],
      maxlength: [100, 'Name cannot be more than 100 characters']
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      match: [/^(?=.*[A-Za-z])[A-Za-z0-9 ,./()-]{3,100}$/, 'Enter at least 3 characters, including letters']
    },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
    createdBy: userRef,
    updatedBy: userRef
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.OrderFlowWarehouse || mongoose.model('OrderFlowWarehouse', warehouseSchema);


  
// const mongoose = require('mongoose');

// const userRef = { type: mongoose.Schema.Types.ObjectId, ref: 'User' };

// const warehouseSchema = new mongoose.Schema(
//   {
//     code: {
//       type: String,
//       required: [true, 'Code is required'],
//       unique: true,
//       trim: true,
//       uppercase: true,
//       match: [/^[A-Z]{2,5}-[A-Z0-9]{2,10}$/, 'ID must look like WH-001 or WH-FG02']
//     },
//     name: {
//       type: String,
//       required: [true, 'Name is required'],
//       trim: true,
//       minlength: [3, 'Name must be at least 3 characters'],
//       maxlength: [100, 'Name cannot be more than 100 characters']
//     },
//     location: {
//       type: String,
//       required: [true, 'Location is required'],
//       trim: true,
//       match: [/^(?=.*[A-Za-z])[A-Za-z0-9 ,./()-]{3,100}$/, 'Enter at least 3 characters, including letters']
//     },
//     status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
//     createdBy: userRef,
//     updatedBy: userRef
//   },
//   { timestamps: true }
// );

// module.exports =
//   mongoose.models.OrderFlowWarehouse || mongoose.model('OrderFlowWarehouse', warehouseSchema);



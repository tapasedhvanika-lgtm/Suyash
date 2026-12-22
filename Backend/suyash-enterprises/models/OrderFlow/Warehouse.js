const mongoose = require('mongoose');

const text = { type: String, trim: true, default: '' };
const userRef = { type: mongoose.Schema.Types.ObjectId, ref: 'User' };

const warehouseSchema = new mongoose.Schema(
  {
    code: { type: String, required: [true, 'Code is required'], unique: true, trim: true, uppercase: true },
    name: { type: String, required: [true, 'Name is required'], trim: true },
    type: { type: String, enum: ['Raw Material', 'Finished Goods', 'WIP', 'Consumable', 'Subcontract', 'Tool', 'Scrap', 'Quarantine'], required: [true, 'Type is required'] },
    location: { type: String, required: [true, 'Location is required'], trim: true },
    managerId: { type: String, required: [true, 'Manager is required'] },
    managerName: text,
    bins: [{ binId: text, binCode: text, rack: text, row: text, column: text, capacity: { type: Number, min: 0, default: 0 } }],
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
    createdBy: userRef,
    updatedBy: userRef,
  },
  { timestamps: true },
);

module.exports =
  mongoose.models.OrderFlowWarehouse || mongoose.model('OrderFlowWarehouse', warehouseSchema);
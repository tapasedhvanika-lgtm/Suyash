const Uom = require('../../models/OrderFlow/Uom');
const Supplier = require('../../models/OrderFlow/Supplier');
const Customer = require('../../models/OrderFlow/Customer');
const Warehouse = require('../../models/OrderFlow/Warehouse');
const TaxConfig = require('../../models/OrderFlow/TaxConfig');
const RawMaterial = require('../../models/OrderFlow/RawMaterial');
const Product = require('../../models/OrderFlow/Product');
const Bom = require('../../models/OrderFlow/Bom');
const ProcessType = require('../../models/OrderFlow/ProcessType');

const makeCRUD = (Model) => ({
  list: async (req, res) => {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
      const search = (req.query.search || '').trim();
      const skip = (page - 1) * limit;

      // Build search filter - search on code, name, category
      let searchFilter = {};
      if (search) {
        const regex = new RegExp(search, 'i');
        searchFilter = {
          $or: [
            { code: regex },
            { name: regex },
            { category: regex }
          ]
        };
      }

      const total = await Model.countDocuments(searchFilter);
      const data = await Model.find(searchFilter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

      res.json({
        success: true,
        data,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit) || 1
        }
      });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  create: async (req, res) => {
    try {
      const data = await Model.create({ ...req.body, createdBy: req.user?._id });
      res.json({ success: true, data, message: 'Created successfully' });
    } catch (err) {
      res.status(400).json({ success: false, message: err.message });
    }
  },

  update: async (req, res) => {
    try {
      const data = await Model.findByIdAndUpdate(
        req.params.id,
        { ...req.body, updatedBy: req.user?._id },
        { new: true }
      );
      res.json({ success: true, data, message: 'Updated successfully' });
    } catch (err) {
      res.status(400).json({ success: false, message: err.message });
    }
  },

  remove: async (req, res) => {
    try {
      await Model.findByIdAndDelete(req.params.id);
      res.json({ success: true, message: 'Deleted successfully' });
    } catch (err) {
      res.status(400).json({ success: false, message: err.message });
    }
  }
});

module.exports = {
  uom: makeCRUD(Uom),
  supplier: makeCRUD(Supplier),
  customer: makeCRUD(Customer),
  warehouse: makeCRUD(Warehouse),
  taxConfig: makeCRUD(TaxConfig),
  rawMaterial: makeCRUD(RawMaterial),
  product: makeCRUD(Product),
  bom: makeCRUD(Bom),
  processType: makeCRUD(ProcessType)
};
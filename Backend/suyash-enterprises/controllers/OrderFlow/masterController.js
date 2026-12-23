

// const Uom = require('../../models/OrderFlow/Uom');
// const Supplier = require('../../models/OrderFlow/Supplier');
// const Customer = require('../../models/OrderFlow/Customer');
// const Warehouse = require('../../models/OrderFlow/Warehouse');
// const TaxConfig = require('../../models/OrderFlow/TaxConfig');
// const RawMaterial = require('../../models/OrderFlow/RawMaterial');
// const Product = require('../../models/OrderFlow/Product');
// const Bom = require('../../models/OrderFlow/Bom');
// const ProcessType = require('../../models/OrderFlow/ProcessType');

// const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// const SEARCH_FIELDS = [
//   'code',
//   'name',
//   'category',
//   'type',
//   'location',
//   'managerName',
//   'taxName',
//   'invoiceSeries',
//   'status'
// ];

// const makeCRUD = (Model) => ({
//   list: async (req, res) => {
//     try {
//       const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
//       const limit = Math.max(parseInt(req.query.limit, 10) || 10, 1);
//       const search = String(req.query.search || '').trim();
//       const skip = (page - 1) * limit;

//       // Search only the fields that exist in this model
//       let searchFilter = {};
//       if (search) {
//         const regex = new RegExp(escapeRegex(search), 'i');
//         const fields = SEARCH_FIELDS.filter((f) => Model.schema.path(f));
//         if (fields.length) searchFilter = { $or: fields.map((f) => ({ [f]: regex })) };
//       }

//       const total = await Model.countDocuments(searchFilter);
//       const data = await Model.find(searchFilter)
//         .sort({ createdAt: -1 })
//         .skip(skip)
//         .limit(limit);

//       res.json({
//         success: true,
//         data,
//         pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 }
//       });
//     } catch (err) {
//       res.status(500).json({ success: false, message: err.message });
//     }
//   },

//   create: async (req, res) => {
//     try {
//       const data = await Model.create({ ...req.body, createdBy: req.user?._id });
//       res.json({ success: true, data, message: 'Created successfully' });
//     } catch (err) {
//       res.status(400).json({ success: false, message: err.message });
//     }
//   },

//   update: async (req, res) => {
//     try {
//       const data = await Model.findByIdAndUpdate(
//         req.params.id,
//         { ...req.body, updatedBy: req.user?._id },
//         { new: true, runValidators: true }
//       );
//       res.json({ success: true, data, message: 'Updated successfully' });
//     } catch (err) {
//       res.status(400).json({ success: false, message: err.message });
//     }
//   },

//   remove: async (req, res) => {
//     try {
//       await Model.findByIdAndDelete(req.params.id);
//       res.json({ success: true, message: 'Deleted successfully' });
//     } catch (err) {
//       res.status(400).json({ success: false, message: err.message });
//     }
//   }
// });

// module.exports = {
//   uom: makeCRUD(Uom),
//   supplier: makeCRUD(Supplier),
//   customer: makeCRUD(Customer),
//   warehouse: makeCRUD(Warehouse),
//   taxConfig: makeCRUD(TaxConfig),
//   rawMaterial: makeCRUD(RawMaterial),
//   product: makeCRUD(Product),
//   bom: makeCRUD(Bom),
//   processType: makeCRUD(ProcessType)
// };
// Backend/suyash-enterprises/controllers/OrderFlow/masterController.js

// Backend/suyash-enterprises/controllers/OrderFlow/masterController.js
// Backend/suyash-enterprises/controllers/OrderFlow/masterController.js
// Backend/suyash-enterprises/controllers/OrderFlow/masterController.js


// Backend/suyash-enterprises/controllers/OrderFlow/masterController.js
// Backend/suyash-enterprises/controllers/OrderFlow/masterController.js
// Backend/suyash-enterprises/controllers/OrderFlow/masterController.js
// Backend/suyash-enterprises/controllers/OrderFlow/masterController.js
const Uom = require('../../models/OrderFlow/Uom');
const Supplier = require('../../models/OrderFlow/Supplier');
const Customer = require('../../models/OrderFlow/Customer');
const Warehouse = require('../../models/OrderFlow/Warehouse');
const TaxConfig = require('../../models/OrderFlow/TaxConfig');
const RawMaterial = require('../../models/OrderFlow/RawMaterial');
const Product = require('../../models/OrderFlow/Product');
const Bom = require('../../models/OrderFlow/Bom');
const ProcessType = require('../../models/OrderFlow/ProcessType');
const PurchaseOrder = require('../../models/OrderFlow/PurchaseOrder');
const JobWorkOut = require('../../models/OrderFlow/JobWorkOut');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const SEARCH_FIELDS = [
  'code',
  'name',
  'description',
  'category',
  'type',
  'location',
  'managerName',
  'taxName',
  'invoiceSeries',
  'status',
  'gstin',
  'contactPerson',
  'contactNumber'
];

const sendError = (res, err, status = 400) => {
  if (err.code === 11000) {
    if (err.keyValue?.version) {
      return res
        .status(409)
        .json({ success: false, message: 'This product already has a BOM with this version' });
    }
    const field = Object.keys(err.keyValue || {})[0] || 'Value';
    return res.status(409).json({ success: false, message: `${field} already exists` });
  }
  res.status(status).json({ success: false, message: err.message });
};

const notFound = (res) => res.status(404).json({ success: false, message: 'Record not found' });

// ===== Where is a record used? A used record cannot be deleted =====
const uomUsedIn = async (uom) => {
  const units = [uom.name, uom.code].filter(Boolean);
  const [material, product, bom] = await Promise.all([
    RawMaterial.exists({ uom: { $in: units } }),
    Product.exists({ uom: { $in: units } }),
    Bom.exists({ 'components.uom': { $in: units } })
  ]);
  return [material && 'Raw Material', product && 'Product', bom && 'BOM'].filter(Boolean).join(', ');
};

const supplierUsedIn = async (supplier) => {
  const [order, challan] = await Promise.all([
    PurchaseOrder.exists({ supplierId: supplier._id }),
    JobWorkOut.exists({ jobWorker: supplier._id })
  ]);
  return [order && 'Purchase Order', challan && 'Job Work Out'].filter(Boolean).join(', ');
};

const rawMaterialUsedIn = async (material) =>
  (await Bom.exists({ 'components.rawMaterial': material._id })) ? 'BOM' : '';

const productUsedIn = async (product) =>
  (await Bom.exists({ product: product._id })) ? 'BOM' : '';

const makeCRUD = (Model, { usedIn } = {}) => ({
  list: async (req, res) => {
    try {
      const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
      const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 500);
      const search = String(req.query.search || '').trim();
      const status = String(req.query.status || '').trim();
      const skip = (page - 1) * limit;

      const filter = {};

      // Search only the fields that exist in this model
      if (search) {
        const regex = new RegExp(escapeRegex(search), 'i');
        const fields = SEARCH_FIELDS.filter((f) => Model.schema.path(f));
        if (fields.length) filter.$or = fields.map((f) => ({ [f]: regex }));
      }
      if (status && Model.schema.path('status')) filter.status = status;

      const [total, data] = await Promise.all([
        Model.countDocuments(filter),
        Model.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit)
      ]);

      res.json({
        success: true,
        data,
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 }
      });
    } catch (err) {
      sendError(res, err, 500);
    }
  },

  create: async (req, res) => {
    try {
      const data = await Model.create({ ...req.body, createdBy: req.user?._id });
      res.status(201).json({ success: true, data, message: 'Created successfully' });
    } catch (err) {
      sendError(res, err);
    }
  },

  update: async (req, res) => {
    try {
      const { _id, createdBy, createdAt, ...body } = req.body;
      const data = await Model.findByIdAndUpdate(
        req.params.id,
        { ...body, updatedBy: req.user?._id },
        { new: true, runValidators: true }
      );
      if (!data) return notFound(res);
      res.json({ success: true, data, message: 'Updated successfully' });
    } catch (err) {
      sendError(res, err);
    }
  },

  remove: async (req, res) => {
    try {
      const doc = await Model.findById(req.params.id);
      if (!doc) return notFound(res);

      const where = usedIn ? await usedIn(doc) : '';
      if (where) {
        return res.status(409).json({
          success: false,
          message: `Cannot delete: this record is used in ${where}. Set it to Inactive instead.`
        });
      }

      await Model.findByIdAndDelete(req.params.id);
      res.json({ success: true, message: 'Deleted successfully' });
    } catch (err) {
      sendError(res, err);
    }
  }
});

// ===== BOM list: shows product and raw material names, and searches by them =====
const BOM_POPULATE = [
  { path: 'product', model: Product, select: 'code name' },
  { path: 'components.rawMaterial', model: RawMaterial, select: 'code name' }
];

const listBom = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 500);
    const search = String(req.query.search || '').trim();
    const status = String(req.query.status || '').trim();

    const filter = {};
    if (status) filter.status = status;

    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      const match = { $or: [{ code: regex }, { name: regex }] };
      const [productIds, materialIds] = await Promise.all([
        Product.find(match).distinct('_id'),
        RawMaterial.find(match).distinct('_id')
      ]);
      filter.$or = [
        { version: regex },
        { product: { $in: productIds } },
        { 'components.rawMaterial': { $in: materialIds } }
      ];
    }

    const [total, data] = await Promise.all([
      Bom.countDocuments(filter),
      Bom.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate(BOM_POPULATE)
    ]);

    res.json({
      success: true,
      data,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 }
    });
  } catch (err) {
    sendError(res, err, 500);
  }
};

module.exports = {
  uom: makeCRUD(Uom, { usedIn: uomUsedIn }),
  supplier: makeCRUD(Supplier, { usedIn: supplierUsedIn }),
  customer: makeCRUD(Customer),
  warehouse: makeCRUD(Warehouse),
  taxConfig: makeCRUD(TaxConfig),
  rawMaterial: makeCRUD(RawMaterial, { usedIn: rawMaterialUsedIn }),
  product: makeCRUD(Product, { usedIn: productUsedIn }),
  bom: { ...makeCRUD(Bom), list: listBom },
  processType: makeCRUD(ProcessType)
};
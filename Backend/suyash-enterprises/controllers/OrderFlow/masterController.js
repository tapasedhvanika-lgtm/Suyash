const mongoose = require('mongoose');
const Uom = require('../../models/OrderFlow/Uom');
const Supplier = require('../../models/OrderFlow/Supplier');
const Customer = require('../../models/OrderFlow/Customer');
const Warehouse = require('../../models/OrderFlow/Warehouse');
const TaxConfig = require('../../models/OrderFlow/TaxConfig');
const InvoiceSeries = require('../../models/OrderFlow/InvoiceSeries');
const RawMaterial = require('../../models/OrderFlow/RawMaterial');
const Product = require('../../models/OrderFlow/Product');
const Bom = require('../../models/OrderFlow/Bom');
const ProcessType = require('../../models/OrderFlow/ProcessType');
const PurchaseOrder = require('../../models/OrderFlow/PurchaseOrder');
const JobWorkOut = require('../../models/OrderFlow/JobWorkOut');
const SalesOrder = require('../../models/OrderFlow/SalesOrder');
const SalesInvoice = require('../../models/OrderFlow/SalesInvoice');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const SEARCH_FIELDS = [
  'code', 'name', 'description', 'category', 'type', 'location', 'managerName', 'taxName',
  'invoiceSeries', 'prefix', 'financialYear', 'status', 'gstin', 'contactPerson', 'contactNumber', 'contact'
];

const sendError = (res, err, status = 400) => {
  if (err.code === 11000) {
    if (err.keyValue?.version) {
      return res.status(409).json({ success: false, message: 'This product already has a BOM with this version' });
    }
    if (err.keyValue?.prefix) {
      return res.status(409).json({ success: false, message: 'A series with this prefix and financial year already exists' });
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

const customerUsedIn = async (customer) => {
  const [order, invoice] = await Promise.all([
    SalesOrder.exists({ partyId: customer._id }),
    SalesInvoice.exists({ customer: customer._id })
  ]);
  return [order && 'Sales Order', invoice && 'Sales Invoice'].filter(Boolean).join(', ');
};

const rawMaterialUsedIn = async (material) => {
  const [bom, order, product] = await Promise.all([
    Bom.exists({ 'components.rawMaterial': material._id }),
    PurchaseOrder.exists({ 'items.itemId': material._id }),
    Product.exists({ rawMaterial: material._id })
  ]);
  return [bom && 'BOM', order && 'Purchase Order', product && 'Product'].filter(Boolean).join(', ');
};

const productUsedIn = async (product) => {
  const [bom, order, invoice] = await Promise.all([
    Bom.exists({ product: product._id }),
    SalesOrder.exists({ 'items.itemId': product._id }),
    SalesInvoice.exists({ 'items.item': product._id })
  ]);
  return [bom && 'BOM', order && 'Sales Order', invoice && 'Sales Invoice'].filter(Boolean).join(', ');
};

// Orders and invoices save only the tax rate, so usage is checked by rate
const taxUsedIn = async (tax) => {
  // Another tax with the same rate still covers the old records
  if (await TaxConfig.exists({ _id: { $ne: tax._id }, rate: tax.rate })) return '';
  const [sales, purchase, invoice] = await Promise.all([
    SalesOrder.exists({ 'items.taxPercent': tax.rate }),
    PurchaseOrder.exists({ 'items.taxPercent': tax.rate }),
    SalesInvoice.exists({ 'items.tax': tax.rate })
  ]);
  return [sales && 'Sales Order', purchase && 'Purchase Order', invoice && 'Sales Invoice'].filter(Boolean).join(', ');
};

const seriesUsedIn = async (series) => {
  const start = new RegExp(`^${escapeRegex(`${series.prefix}/${series.financialYear}/`)}`);
  return (await SalesInvoice.exists({ invoiceNo: start })) ? 'Sales Invoice' : '';
};

// A rate that belongs only to Inactive taxes cannot be used on a new line
const checkTaxRates = async (rates, oldRates = []) => {
  for (const rate of new Set(rates)) {
    if (oldRates.includes(rate)) continue;
    const taxes = await TaxConfig.find({ rate }).lean();
    if (taxes.length && !taxes.some((t) => t.status === 'Active')) {
      throw Object.assign(new Error(`Tax rate ${rate}% is Inactive`), { status: 400 });
    }
  }
};

// ===== Extra checks for Tax and Invoice Series =====
const checkTax = async (body, id) => {
  if (!id || body.taxName !== undefined) {
    const length = String(body.taxName ?? '').trim().length;
    if (length < 2 || length > 50) throw new Error('Tax name must be 2 to 50 characters');
  }
  if (!id || body.rate !== undefined) {
    const rate = String(body.rate ?? '').trim();
    if (rate === '' || !(Number(rate) >= 0 && Number(rate) <= 100)) throw new Error('Rate must be between 0 and 100');
  }
  if (id && body.rate !== undefined) {
    const old = await TaxConfig.findById(id);
    const where = old && Number(body.rate) !== old.rate ? await taxUsedIn(old) : '';
    if (where) throw new Error(`Rate cannot be changed: it is used in ${where}. Add a new tax instead.`);
  }
  if (body.taxName === undefined) return;
  const name = new RegExp(`^${escapeRegex(String(body.taxName).trim())}$`, 'i');
  const filter = id ? { _id: { $ne: id }, taxName: name } : { taxName: name };
  if (await TaxConfig.exists(filter)) throw new Error('This tax name already exists');
};

const checkSeries = async (body, id) => {
  if (body.financialYear !== undefined) {
    const year = String(body.financialYear).trim().match(/^20(\d{2})-(\d{2})$/);
    if (!year || Number(year[2]) !== (Number(year[1]) + 1) % 100) throw new Error('Use a financial year like 2026-27');
  }
  if (body.nextNumber !== undefined && !/^[1-9]\d*$/.test(String(body.nextNumber))) {
    throw new Error('Next number must be a whole number, 1 or more');
  }
  if (!id || body.nextNumber === undefined) return;
  const series = await InvoiceSeries.findById(id);
  if (series && (await seriesUsedIn(series))) {
    const changed = ['prefix', 'financialYear'].some((k) => body[k] !== undefined && String(body[k]).toUpperCase() !== series[k]);
    if (changed) throw new Error('Prefix and year cannot be changed after invoices are made');
  }
  if (series && Number(body.nextNumber) < series.nextNumber) {
    throw new Error(`Next number cannot be less than ${series.nextNumber}`);
  }
};

const seriesBlock = (series) =>
  series.nextNumber > 1 ? 'This series may have issued invoice numbers. Set it to Inactive instead.' : '';

// ===== BOM checks =====
const fail = (message) => {
  throw new Error(message);
};

const checkBom = async (body, id) => {
  const old = id ? await Bom.findById(id).lean() : null;
  if (id && !old) return; // update() replies with "Record not found"
  const next = { ...old, ...body };

  const productId = String(next.product || '');
  if (!mongoose.isValidObjectId(productId)) fail('Select a product');
  const product = await Product.findById(productId).lean();
  if (!product) fail('Selected product does not exist');
  if (product.status === 'Inactive' && String(old?.product) !== productId) fail('Selected product is Inactive');

  const version = String(next.version ?? '').trim().toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9._-]{0,9}$/.test(version)) {
    fail('Version must be 1 to 10 characters, for example V1 or V2.1');
  }

  const date = new Date(next.effectiveDate || '');
  const year = date.getUTCFullYear();
  if (!(year >= 2000 && year <= 2100)) fail('Enter a valid effective date');

  if (String(next.remarks || '').length > 250) fail('Remarks cannot be more than 250 characters');

  const status = next.status || 'Active';
  if (!['Active', 'Inactive'].includes(status)) fail('Status must be Active or Inactive');

  const lines = next.components;
  if (!Array.isArray(lines) || !lines.length) fail('Add at least one raw material');
  const ids = lines.map((line) => String(line?.rawMaterial || ''));
  if (!ids.every((x) => mongoose.isValidObjectId(x))) fail('Select a raw material on every line');
  if (new Set(ids).size !== ids.length) fail('The same raw material is added twice');

  const found = await RawMaterial.find({ _id: { $in: ids } }).lean();
  const materials = new Map(found.map((m) => [String(m._id), m]));
  const oldIds = new Set((old?.components || []).map((c) => String(c.rawMaterial)));

  lines.forEach((line, i) => {
    const material = materials.get(ids[i]);
    if (!material) fail(`Line ${i + 1}: raw material does not exist`);
    if (material.status === 'Inactive' && !oldIds.has(ids[i])) fail(`${material.name} is Inactive`);

    const quantity = Number(line.quantity);
    if (!(quantity > 0 && quantity <= 1000000)) {
      fail(`Line ${i + 1}: quantity must be more than 0 and not more than 1000000`);
    }
    if (Math.abs(quantity * 1000 - Math.round(quantity * 1000)) > 1e-6) {
      fail(`Line ${i + 1}: quantity can have at most 3 decimal places`);
    }

    const uom = String(line.uom || '').trim();
    if (!uom) fail(`Line ${i + 1}: unit is required`);
    if (material.uom && uom !== material.uom) fail(`Line ${i + 1}: unit of ${material.name} must be ${material.uom}`);
  });

  // Two Active versions from the same date would make the applicable BOM unclear
  if (status === 'Active') {
    const filter = { product: productId, effectiveDate: date, status: 'Active' };
    if (id) filter._id = { $ne: id };
    const clash = await Bom.findOne(filter).lean();
    // A repeated version is reported by the unique index instead
    if (clash && clash.version !== version) {
      fail(`Version ${clash.version} of this product is already Active from the same effective date`);
    }
  }
};

// ===== Process Type checks =====
const sameName = (name) => new RegExp(`^${escapeRegex(name)}$`, 'i');

const checkProcessType = async (body, id) => {
  const old = id ? await ProcessType.findById(id).lean() : null;
  if (id && !old) return; 

  if (!id || body.name !== undefined) {
    const name = String(body.name ?? '').trim().replace(/\s+/g, ' ');
    if (name.length < 2 || name.length > 50) fail('Process name must be 2 to 50 characters');
    if (!/^[A-Za-z0-9][A-Za-z0-9 &/().+-]*$/.test(name)) {
      fail('Process name can have letters, numbers, spaces and & / ( ) . + -');
    }
    if (!/[A-Za-z]/.test(name)) fail('Process name must have at least one letter');
    const filter = { name: sameName(name) };
    if (id) filter._id = { $ne: id };
    if (await ProcessType.exists(filter)) fail('This process type already exists');
    body.name = name;
  }

  if (String(body.description || '').trim().length > 250) fail('Description cannot be more than 250 characters');
  if (body.status !== undefined && !['Active', 'Inactive'].includes(body.status)) {
    fail('Status must be Active or Inactive');
  }
};

const makeCRUD = (Model, { usedIn, check, block } = {}) => ({
  list: async (req, res) => {
    try {
      const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
      const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 500);
      const search = String(req.query.search || '').trim();
      const status = String(req.query.status || '').trim();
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
        Model.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit)
      ]);

      res.json({ success: true, data, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } });
    } catch (err) {
      sendError(res, err, 500);
    }
  },

  create: async (req, res) => {
    try {
      if (check) await check(req.body);
      const data = await Model.create({ ...req.body, createdBy: req.user?._id });
      res.status(201).json({ success: true, data, message: 'Created successfully' });
    } catch (err) {
      sendError(res, err);
    }
  },

  update: async (req, res) => {
    try {
      const { _id, createdBy, createdAt, ...body } = req.body;
      if (check) await check(body, req.params.id);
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
      const reason = where
        ? `Cannot delete: this record is used in ${where}. Set it to Inactive instead.`
        : block?.(doc);
      if (reason) return res.status(409).json({ success: false, message: reason });

      await Model.findByIdAndDelete(req.params.id);
      res.json({ success: true, message: 'Deleted successfully' });
    } catch (err) {
      sendError(res, err);
    }
  }
});

// ===== BOM list: shows product and raw material names, and searches by them =====
const BOM_POPULATE = [
  { path: 'product', model: Product, select: 'code name category status' },
  { path: 'components.rawMaterial', model: RawMaterial, select: 'code name status' }
];

// Applicable BOM of a product = Active version with the latest effective date that is not in the future
const applicableBomIds = async (productIds) => {
  // Today's date in India, stored the same way as effectiveDate (UTC midnight)
  const today = new Date(new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10));
  const list = await Bom.find({ product: { $in: productIds }, status: 'Active', effectiveDate: { $lte: today } })
    .sort({ effectiveDate: -1, createdAt: -1 })
    .select('product')
    .lean();
  const first = new Map();
  list.forEach((b) => {
    if (!first.has(String(b.product))) first.set(String(b.product), String(b._id));
  });
  return new Set(first.values());
};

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

    const applicable = await applicableBomIds(data.map((b) => b.product?._id).filter(Boolean));
    const rows = data.map((b) => ({ ...b.toObject(), isApplicable: applicable.has(String(b._id)) }));

    res.json({ success: true, data: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } });
  } catch (err) {
    sendError(res, err, 500);
  }
};

module.exports = {
  uom: makeCRUD(Uom, { usedIn: uomUsedIn }),
  supplier: makeCRUD(Supplier, { usedIn: supplierUsedIn }),
  customer: makeCRUD(Customer, { usedIn: customerUsedIn }),
  warehouse: makeCRUD(Warehouse),
  taxConfig: makeCRUD(TaxConfig, { check: checkTax, usedIn: taxUsedIn }),
  invoiceSeries: makeCRUD(InvoiceSeries, { check: checkSeries, usedIn: seriesUsedIn, block: seriesBlock }),
  checkTaxRates,
  rawMaterial: makeCRUD(RawMaterial, { usedIn: rawMaterialUsedIn }),
  product: makeCRUD(Product, { usedIn: productUsedIn }),
  bom: { ...makeCRUD(Bom, { check: checkBom }), list: listBom },
  processType: makeCRUD(ProcessType, { check: checkProcessType })
};




// const mongoose = require('mongoose');
// const Uom = require('../../models/OrderFlow/Uom');
// const Supplier = require('../../models/OrderFlow/Supplier');
// const Customer = require('../../models/OrderFlow/Customer');
// const Warehouse = require('../../models/OrderFlow/Warehouse');
// const TaxConfig = require('../../models/OrderFlow/TaxConfig');
// const InvoiceSeries = require('../../models/OrderFlow/InvoiceSeries');
// const RawMaterial = require('../../models/OrderFlow/RawMaterial');
// const Product = require('../../models/OrderFlow/Product');
// const Bom = require('../../models/OrderFlow/Bom');
// const ProcessType = require('../../models/OrderFlow/ProcessType');
// const PurchaseOrder = require('../../models/OrderFlow/PurchaseOrder');
// const JobWorkOut = require('../../models/OrderFlow/JobWorkOut');
// const SalesOrder = require('../../models/OrderFlow/SalesOrder');
// const SalesInvoice = require('../../models/OrderFlow/SalesInvoice');

// const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// const SEARCH_FIELDS = [
//   'code', 'name', 'description', 'category', 'type', 'location', 'managerName', 'taxName',
//   'invoiceSeries', 'prefix', 'financialYear', 'status', 'gstin', 'contactPerson', 'contactNumber', 'contact'
// ];

// const sendError = (res, err, status = 400) => {
//   if (err.code === 11000) {
//     if (err.keyValue?.version) {
//       return res.status(409).json({ success: false, message: 'This product already has a BOM with this version' });
//     }
//     if (err.keyValue?.prefix) {
//       return res.status(409).json({ success: false, message: 'A series with this prefix and financial year already exists' });
//     }
//     const field = Object.keys(err.keyValue || {})[0] || 'Value';
//     return res.status(409).json({ success: false, message: `${field} already exists` });
//   }
//   res.status(status).json({ success: false, message: err.message });
// };

// const notFound = (res) => res.status(404).json({ success: false, message: 'Record not found' });

// // ===== Where is a record used? A used record cannot be deleted =====
// const uomUsedIn = async (uom) => {
//   const units = [uom.name, uom.code].filter(Boolean);
//   const [material, product, bom] = await Promise.all([
//     RawMaterial.exists({ uom: { $in: units } }),
//     Product.exists({ uom: { $in: units } }),
//     Bom.exists({ 'components.uom': { $in: units } })
//   ]);
//   return [material && 'Raw Material', product && 'Product', bom && 'BOM'].filter(Boolean).join(', ');
// };

// const supplierUsedIn = async (supplier) => {
//   const [order, challan] = await Promise.all([
//     PurchaseOrder.exists({ supplierId: supplier._id }),
//     JobWorkOut.exists({ jobWorker: supplier._id })
//   ]);
//   return [order && 'Purchase Order', challan && 'Job Work Out'].filter(Boolean).join(', ');
// };

// const customerUsedIn = async (customer) => {
//   const [order, invoice] = await Promise.all([
//     SalesOrder.exists({ partyId: customer._id }),
//     SalesInvoice.exists({ customer: customer._id })
//   ]);
//   return [order && 'Sales Order', invoice && 'Sales Invoice'].filter(Boolean).join(', ');
// };

// const rawMaterialUsedIn = async (material) => {
//   const [bom, order] = await Promise.all([
//     Bom.exists({ 'components.rawMaterial': material._id }),
//     PurchaseOrder.exists({ 'items.itemId': material._id })
//   ]);
//   return [bom && 'BOM', order && 'Purchase Order'].filter(Boolean).join(', ');
// };

// const productUsedIn = async (product) => {
//   const [bom, order, invoice] = await Promise.all([
//     Bom.exists({ product: product._id }),
//     SalesOrder.exists({ 'items.itemId': product._id }),
//     SalesInvoice.exists({ 'items.item': product._id })
//   ]);
//   return [bom && 'BOM', order && 'Sales Order', invoice && 'Sales Invoice'].filter(Boolean).join(', ');
// };

// // Orders and invoices save only the tax rate, so usage is checked by rate
// const taxUsedIn = async (tax) => {
//   // Another tax with the same rate still covers the old records
//   if (await TaxConfig.exists({ _id: { $ne: tax._id }, rate: tax.rate })) return '';
//   const [sales, purchase, invoice] = await Promise.all([
//     SalesOrder.exists({ 'items.taxPercent': tax.rate }),
//     PurchaseOrder.exists({ 'items.taxPercent': tax.rate }),
//     SalesInvoice.exists({ 'items.tax': tax.rate })
//   ]);
//   return [sales && 'Sales Order', purchase && 'Purchase Order', invoice && 'Sales Invoice'].filter(Boolean).join(', ');
// };

// const seriesUsedIn = async (series) => {
//   const start = new RegExp(`^${escapeRegex(`${series.prefix}/${series.financialYear}/`)}`);
//   return (await SalesInvoice.exists({ invoiceNo: start })) ? 'Sales Invoice' : '';
// };

// // A rate that belongs only to Inactive taxes cannot be used on a new line
// const checkTaxRates = async (rates, oldRates = []) => {
//   for (const rate of new Set(rates)) {
//     if (oldRates.includes(rate)) continue;
//     const taxes = await TaxConfig.find({ rate }).lean();
//     if (taxes.length && !taxes.some((t) => t.status === 'Active')) {
//       throw Object.assign(new Error(`Tax rate ${rate}% is Inactive`), { status: 400 });
//     }
//   }
// };

// // ===== Extra checks for Tax and Invoice Series =====
// const checkTax = async (body, id) => {
//   if (!id || body.taxName !== undefined) {
//     const length = String(body.taxName ?? '').trim().length;
//     if (length < 2 || length > 50) throw new Error('Tax name must be 2 to 50 characters');
//   }
//   if (!id || body.rate !== undefined) {
//     const rate = String(body.rate ?? '').trim();
//     if (rate === '' || !(Number(rate) >= 0 && Number(rate) <= 100)) throw new Error('Rate must be between 0 and 100');
//   }
//   if (id && body.rate !== undefined) {
//     const old = await TaxConfig.findById(id);
//     const where = old && Number(body.rate) !== old.rate ? await taxUsedIn(old) : '';
//     if (where) throw new Error(`Rate cannot be changed: it is used in ${where}. Add a new tax instead.`);
//   }
//   if (body.taxName === undefined) return;
//   const name = new RegExp(`^${escapeRegex(String(body.taxName).trim())}$`, 'i');
//   const filter = id ? { _id: { $ne: id }, taxName: name } : { taxName: name };
//   if (await TaxConfig.exists(filter)) throw new Error('This tax name already exists');
// };

// const checkSeries = async (body, id) => {
//   if (body.financialYear !== undefined) {
//     const year = String(body.financialYear).trim().match(/^20(\d{2})-(\d{2})$/);
//     if (!year || Number(year[2]) !== (Number(year[1]) + 1) % 100) throw new Error('Use a financial year like 2026-27');
//   }
//   if (body.nextNumber !== undefined && !/^[1-9]\d*$/.test(String(body.nextNumber))) {
//     throw new Error('Next number must be a whole number, 1 or more');
//   }
//   if (!id || body.nextNumber === undefined) return;
//   const series = await InvoiceSeries.findById(id);
//   if (series && (await seriesUsedIn(series))) {
//     const changed = ['prefix', 'financialYear'].some((k) => body[k] !== undefined && String(body[k]).toUpperCase() !== series[k]);
//     if (changed) throw new Error('Prefix and year cannot be changed after invoices are made');
//   }
//   if (series && Number(body.nextNumber) < series.nextNumber) {
//     throw new Error(`Next number cannot be less than ${series.nextNumber}`);
//   }
// };

// const seriesBlock = (series) =>
//   series.nextNumber > 1 ? 'This series may have issued invoice numbers. Set it to Inactive instead.' : '';

// // ===== BOM checks =====
// const fail = (message) => {
//   throw new Error(message);
// };

// const checkBom = async (body, id) => {
//   const old = id ? await Bom.findById(id).lean() : null;
//   if (id && !old) return; // update() replies with "Record not found"
//   const next = { ...old, ...body };

//   const productId = String(next.product || '');
//   if (!mongoose.isValidObjectId(productId)) fail('Select a product');
//   const product = await Product.findById(productId).lean();
//   if (!product) fail('Selected product does not exist');
//   if (product.status === 'Inactive' && String(old?.product) !== productId) fail('Selected product is Inactive');

//   const version = String(next.version ?? '').trim().toUpperCase();
//   if (!/^[A-Z0-9][A-Z0-9._-]{0,9}$/.test(version)) {
//     fail('Version must be 1 to 10 characters, for example V1 or V2.1');
//   }

//   const date = new Date(next.effectiveDate || '');
//   const year = date.getUTCFullYear();
//   if (!(year >= 2000 && year <= 2100)) fail('Enter a valid effective date');

//   if (String(next.remarks || '').length > 250) fail('Remarks cannot be more than 250 characters');

//   const status = next.status || 'Active';
//   if (!['Active', 'Inactive'].includes(status)) fail('Status must be Active or Inactive');

//   const lines = next.components;
//   if (!Array.isArray(lines) || !lines.length) fail('Add at least one raw material');
//   const ids = lines.map((line) => String(line?.rawMaterial || ''));
//   if (!ids.every((x) => mongoose.isValidObjectId(x))) fail('Select a raw material on every line');
//   if (new Set(ids).size !== ids.length) fail('The same raw material is added twice');

//   const found = await RawMaterial.find({ _id: { $in: ids } }).lean();
//   const materials = new Map(found.map((m) => [String(m._id), m]));
//   const oldIds = new Set((old?.components || []).map((c) => String(c.rawMaterial)));

//   lines.forEach((line, i) => {
//     const material = materials.get(ids[i]);
//     if (!material) fail(`Line ${i + 1}: raw material does not exist`);
//     if (material.status === 'Inactive' && !oldIds.has(ids[i])) fail(`${material.name} is Inactive`);

//     const quantity = Number(line.quantity);
//     if (!(quantity > 0 && quantity <= 1000000)) {
//       fail(`Line ${i + 1}: quantity must be more than 0 and not more than 1000000`);
//     }
//     if (Math.abs(quantity * 1000 - Math.round(quantity * 1000)) > 1e-6) {
//       fail(`Line ${i + 1}: quantity can have at most 3 decimal places`);
//     }

//     const uom = String(line.uom || '').trim();
//     if (!uom) fail(`Line ${i + 1}: unit is required`);
//     if (material.uom && uom !== material.uom) fail(`Line ${i + 1}: unit of ${material.name} must be ${material.uom}`);
//   });

//   // Two Active versions from the same date would make the applicable BOM unclear
//   if (status === 'Active') {
//     const filter = { product: productId, effectiveDate: date, status: 'Active' };
//     if (id) filter._id = { $ne: id };
//     const clash = await Bom.findOne(filter).lean();
//     // A repeated version is reported by the unique index instead
//     if (clash && clash.version !== version) {
//       fail(`Version ${clash.version} of this product is already Active from the same effective date`);
//     }
//   }
// };

// // ===== Process Type checks =====
// const sameName = (name) => new RegExp(`^${escapeRegex(name)}$`, 'i');

// const checkProcessType = async (body, id) => {
//   const old = id ? await ProcessType.findById(id).lean() : null;
//   if (id && !old) return; 

//   if (!id || body.name !== undefined) {
//     const name = String(body.name ?? '').trim().replace(/\s+/g, ' ');
//     if (name.length < 2 || name.length > 50) fail('Process name must be 2 to 50 characters');
//     if (!/^[A-Za-z0-9][A-Za-z0-9 &/().+-]*$/.test(name)) {
//       fail('Process name can have letters, numbers, spaces and & / ( ) . + -');
//     }
//     if (!/[A-Za-z]/.test(name)) fail('Process name must have at least one letter');
//     const filter = { name: sameName(name) };
//     if (id) filter._id = { $ne: id };
//     if (await ProcessType.exists(filter)) fail('This process type already exists');
//     body.name = name;
//   }

//   if (String(body.description || '').trim().length > 250) fail('Description cannot be more than 250 characters');
//   if (body.status !== undefined && !['Active', 'Inactive'].includes(body.status)) {
//     fail('Status must be Active or Inactive');
//   }
// };

// const makeCRUD = (Model, { usedIn, check, block } = {}) => ({
//   list: async (req, res) => {
//     try {
//       const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
//       const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 500);
//       const search = String(req.query.search || '').trim();
//       const status = String(req.query.status || '').trim();
//       const filter = {};

//       // Search only the fields that exist in this model
//       if (search) {
//         const regex = new RegExp(escapeRegex(search), 'i');
//         const fields = SEARCH_FIELDS.filter((f) => Model.schema.path(f));
//         if (fields.length) filter.$or = fields.map((f) => ({ [f]: regex }));
//       }
//       if (status && Model.schema.path('status')) filter.status = status;

//       const [total, data] = await Promise.all([
//         Model.countDocuments(filter),
//         Model.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit)
//       ]);

//       res.json({ success: true, data, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } });
//     } catch (err) {
//       sendError(res, err, 500);
//     }
//   },

//   create: async (req, res) => {
//     try {
//       if (check) await check(req.body);
//       const data = await Model.create({ ...req.body, createdBy: req.user?._id });
//       res.status(201).json({ success: true, data, message: 'Created successfully' });
//     } catch (err) {
//       sendError(res, err);
//     }
//   },

//   update: async (req, res) => {
//     try {
//       const { _id, createdBy, createdAt, ...body } = req.body;
//       if (check) await check(body, req.params.id);
//       const data = await Model.findByIdAndUpdate(
//         req.params.id,
//         { ...body, updatedBy: req.user?._id },
//         { new: true, runValidators: true }
//       );
//       if (!data) return notFound(res);
//       res.json({ success: true, data, message: 'Updated successfully' });
//     } catch (err) {
//       sendError(res, err);
//     }
//   },

//   remove: async (req, res) => {
//     try {
//       const doc = await Model.findById(req.params.id);
//       if (!doc) return notFound(res);

//       const where = usedIn ? await usedIn(doc) : '';
//       const reason = where
//         ? `Cannot delete: this record is used in ${where}. Set it to Inactive instead.`
//         : block?.(doc);
//       if (reason) return res.status(409).json({ success: false, message: reason });

//       await Model.findByIdAndDelete(req.params.id);
//       res.json({ success: true, message: 'Deleted successfully' });
//     } catch (err) {
//       sendError(res, err);
//     }
//   }
// });

// // ===== BOM list: shows product and raw material names, and searches by them =====
// const BOM_POPULATE = [
//   { path: 'product', model: Product, select: 'code name category status' },
//   { path: 'components.rawMaterial', model: RawMaterial, select: 'code name status' }
// ];

// // Applicable BOM of a product = Active version with the latest effective date that is not in the future
// const applicableBomIds = async (productIds) => {
//   // Today's date in India, stored the same way as effectiveDate (UTC midnight)
//   const today = new Date(new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10));
//   const list = await Bom.find({ product: { $in: productIds }, status: 'Active', effectiveDate: { $lte: today } })
//     .sort({ effectiveDate: -1, createdAt: -1 })
//     .select('product')
//     .lean();
//   const first = new Map();
//   list.forEach((b) => {
//     if (!first.has(String(b.product))) first.set(String(b.product), String(b._id));
//   });
//   return new Set(first.values());
// };

// const listBom = async (req, res) => {
//   try {
//     const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
//     const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 500);
//     const search = String(req.query.search || '').trim();
//     const status = String(req.query.status || '').trim();

//     const filter = {};
//     if (status) filter.status = status;

//     if (search) {
//       const regex = new RegExp(escapeRegex(search), 'i');
//       const match = { $or: [{ code: regex }, { name: regex }] };
//       const [productIds, materialIds] = await Promise.all([
//         Product.find(match).distinct('_id'),
//         RawMaterial.find(match).distinct('_id')
//       ]);
//       filter.$or = [
//         { version: regex },
//         { product: { $in: productIds } },
//         { 'components.rawMaterial': { $in: materialIds } }
//       ];
//     }

//     const [total, data] = await Promise.all([
//       Bom.countDocuments(filter),
//       Bom.find(filter)
//         .sort({ createdAt: -1, _id: -1 })
//         .skip((page - 1) * limit)
//         .limit(limit)
//         .populate(BOM_POPULATE)
//     ]);

//     const applicable = await applicableBomIds(data.map((b) => b.product?._id).filter(Boolean));
//     const rows = data.map((b) => ({ ...b.toObject(), isApplicable: applicable.has(String(b._id)) }));

//     res.json({ success: true, data: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } });
//   } catch (err) {
//     sendError(res, err, 500);
//   }
// };

// module.exports = {
//   uom: makeCRUD(Uom, { usedIn: uomUsedIn }),
//   supplier: makeCRUD(Supplier, { usedIn: supplierUsedIn }),
//   customer: makeCRUD(Customer, { usedIn: customerUsedIn }),
//   warehouse: makeCRUD(Warehouse),
//   taxConfig: makeCRUD(TaxConfig, { check: checkTax, usedIn: taxUsedIn }),
//   invoiceSeries: makeCRUD(InvoiceSeries, { check: checkSeries, usedIn: seriesUsedIn, block: seriesBlock }),
//   checkTaxRates,
//   rawMaterial: makeCRUD(RawMaterial, { usedIn: rawMaterialUsedIn }),
//   product: makeCRUD(Product, { usedIn: productUsedIn }),
//   bom: { ...makeCRUD(Bom, { check: checkBom }), list: listBom },
//   processType: makeCRUD(ProcessType, { check: checkProcessType })
// };
const mongoose = require('mongoose');
const RawMaterial = require('../../models/OrderFlow/RawMaterial');
const MaterialRequisition = require('../../models/OrderFlow/MaterialRequisition');
const RMReceipt = require('../../models/OrderFlow/RMReceipt');
const MaterialIssue = require('../../models/OrderFlow/MaterialIssue');
const SalesOrder = require('../../models/OrderFlow/SalesOrder');

const NEXT = { Draft: ['Approved', 'Cancelled'], Approved: ['Partly Issued', 'Issued', 'Cancelled'], 'Partly Issued': ['Issued', 'Cancelled'] };
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const fail = (message) => { throw new Error(message); };
const wrap = (fn) => (req, res) =>
  fn(req, res).catch((e) =>
    res.status(400).json({
      success: false,
      message: e.code === 11000 ? 'Requisition number already used, please save again' : e.message
    })
  );

// Stock = confirmed receipts minus confirmed issue slips
const totals = (Model) => Model.aggregate([
  { $match: { status: 'Confirmed' } },
  { $unwind: '$items' },
  { $group: { _id: '$items.itemName', qty: { $sum: '$items.qty' } } }
]);
const stockList = async () => {
  const [received, issued] = await Promise.all([totals(RMReceipt), totals(MaterialIssue)]);
  const used = new Map(issued.map((r) => [r._id, r.qty]));
  return received
    .map((r) => ({ itemName: r._id, available: Math.round((r.qty - (used.get(r._id) || 0)) * 1000) / 1000 }))
    .sort((a, b) => String(a.itemName).localeCompare(String(b.itemName)));
};
exports.stockList = stockList;

const checkStock = async (items) => {
  const stock = new Map((await stockList()).map((s) => [s.itemName, s.available]));
  items.forEach((i) => {
    const available = stock.get(i.itemName) || 0;
    if (i.qty > available) fail(`${i.itemName}: requested ${i.qty}, only ${available} available`);
  });
};

const build = async (body) => {
  const items = (body.items || []).map((i) => ({ itemName: i.itemName, qty: Number(i.qty) }));
  if (!items.length) fail('Add at least one raw material');
  if (items.some((i) => !i.itemName || !(i.qty > 0))) fail('Select a material and enter a quantity in every row');
  if (new Set(items.map((i) => i.itemName)).size !== items.length) fail('The same material is added twice');

  const status = body.status === 'Approved' ? 'Approved' : 'Draft';
  if (status === 'Approved') await checkStock(items);

  const order = body.salesOrderId ? await SalesOrder.findById(body.salesOrderId).lean() : null;
  return {
    date: body.date,
    requestedBy: body.requestedBy,
    remarks: body.remarks,
    salesOrderId: order?._id || null,
    salesOrderNo: order?.docNo || '',
    items,
    status
  };
};

const nextNo = async () => {
  const last = await MaterialRequisition.findOne().sort({ createdAt: -1 }).select('docNo').lean();
  const n = last ? parseInt(last.docNo.split('-')[1], 10) : 0;
  return `MR-${String(n + 1).padStart(4, '0')}`;
};

const findDoc = async (id) => (await MaterialRequisition.findById(id)) || fail('Requisition not found');

exports.lookups = wrap(async (req, res) => {
  // Registered by the BOM master
  const Bom = mongoose.model('OrderFlowBom');
  const [materials, salesOrders, boms, rawMaterials] = await Promise.all([
    stockList(),
    SalesOrder.find({ status: { $in: ['Confirmed', 'In Progress'] } }).select('docNo items').sort({ createdAt: -1 }).lean(),
    // Newest first, so the first BOM found for a product is the one in force
    Bom.find({ status: 'Active', effectiveDate: { $lte: new Date() } }).sort({ effectiveDate: -1, createdAt: -1 }).lean(),
    RawMaterial.find().select('name').lean()
  ]);
  res.json({ success: true, materials, salesOrders, boms, rawMaterials });
});

// Server-side search, filter and pagination
exports.list = wrap(async (req, res) => {
  const requested = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const search = escapeRegex(String(req.query.search || '').trim());
  const filter = {};
  if (req.query.status) filter.status = String(req.query.status);
  if (search) {
    const rx = new RegExp(search, 'i');
    filter.$or = [{ docNo: rx }, { requestedBy: rx }, { salesOrderNo: rx }, { 'items.itemName': rx }];
  }
  const total = await MaterialRequisition.countDocuments(filter);
  const totalPages = Math.ceil(total / limit) || 1;
  // A page past the end returns the last page
  const page = Math.min(requested, totalPages);
  const data = await MaterialRequisition.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean();
  res.json({ success: true, data, page, limit, total, totalPages });
});

exports.create = wrap(async (req, res) => {
  const data = await build(req.body);
  const doc = await MaterialRequisition.create({ ...data, docNo: await nextNo(), createdBy: req.user?._id });
  res.status(201).json({ success: true, data: doc });
});

exports.update = wrap(async (req, res) => {
  const doc = await findDoc(req.params.id);
  if (doc.status !== 'Draft') fail('Only a draft requisition can be edited');
  doc.set({ ...(await build(req.body)), updatedBy: req.user?._id });
  await doc.save();
  res.json({ success: true, data: doc });
});

exports.updateStatus = wrap(async (req, res) => {
  const doc = await findDoc(req.params.id);
  const { status } = req.body;
  if (!NEXT[doc.status]?.includes(status)) fail(`Cannot change ${doc.status} to ${status}`);
  if (status === 'Approved') await checkStock(doc.items);
  // Material already given to production: the slip must be cancelled first
  if (status === 'Cancelled' && await MaterialIssue.exists({ sourceId: doc._id, status: 'Confirmed' })) {
    fail('Cancel the linked issue slip first');
  }
  doc.set({ status, updatedBy: req.user?._id });
  await doc.save();
  res.json({ success: true, data: doc });
});

exports.remove = wrap(async (req, res) => {
  const doc = await findDoc(req.params.id);
  if (!['Draft', 'Cancelled'].includes(doc.status)) fail('Only draft or cancelled requisitions can be deleted');
  if (await MaterialIssue.exists({ sourceId: doc._id })) fail('This requisition has issue slips, so it cannot be deleted');
  await doc.deleteOne();
  res.json({ success: true });
});
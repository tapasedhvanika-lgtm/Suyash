const mongoose = require('mongoose');
const Requisition = require('../../models/OrderFlow/PurchaseRequisition');
const SalesOrder = require('../../models/OrderFlow/SalesOrder');
const RawMaterial = require('../../models/OrderFlow/RawMaterial');

const PurchaseOrder = require('../../models/OrderFlow/PurchaseOrder');

const NEXT = { Draft: ['Confirmed', 'Cancelled'], Confirmed: ['Cancelled'], Cancelled: [] };
const OPEN_ORDERS = ['Confirmed', 'In Progress'];

const fail = (message, status = 400) => Object.assign(new Error(message), { status });
const handle = (fn) => async (req, res) => {
  try {
    res.json({ success: true, ...(await fn(req)) });
  } catch (e) {
    res.status(e.status || 500).json({ success: false, message: e.message });
  }
};
const find = async (id) => {
  const doc = await Requisition.findById(id);
  if (!doc) throw fail('Requisition not found', 404);
  return doc;
};

// old = the requisition being edited. Materials it already uses stay allowed
async function build(body, old) {
  const order = body.sourceId && await SalesOrder.findById(body.sourceId).lean();
  if (!order || !OPEN_ORDERS.includes(order.status)) throw fail('Select a confirmed sales order');
  if (!body.requiredDate) throw fail('Required date is required');
  if (!body.items?.length) throw fail('Add at least one material');
  const prDay = String(body.date || new Date().toISOString()).slice(0, 10);
  if (String(body.requiredDate).slice(0, 10) < prDay) throw fail('Required date cannot be before requisition date');
  if (new Set(body.items.map((i) => String(i.itemId))).size !== body.items.length) throw fail('The same material is added twice');
  const oldIds = (old?.items || []).map((i) => String(i.itemId));

  const items = await Promise.all(body.items.map(async (i) => {
    const material = i.itemId && await RawMaterial.findById(i.itemId).lean();
    if (!material || !(Number(i.qty) > 0)) throw fail('Each row needs a material and a quantity above 0');
    if (material.status === 'Inactive' && !oldIds.includes(String(material._id))) throw fail(`${material.name} is Inactive`);
    return { itemId: material._id, itemName: material.name, qty: Number(i.qty) };
  }));

  return {
    date: body.date || Date.now(),
    requiredDate: body.requiredDate,
    sourceId: order._id,
    sourceNo: order.docNo,
    customerName: order.partyName,
    items,
    remarks: body.remarks,
    status: body.status === 'Confirmed' ? 'Confirmed' : 'Draft',
  };
}

const blockIfOrdered = async (doc) => {
  if (await PurchaseOrder.exists({ sourceId: doc._id, status: { $ne: 'Cancelled' } })) throw fail('Cancel the linked purchase order first');
};

exports.lookups = handle(async () => {
  // Registered by the BOM master
  const Bom = mongoose.model('OrderFlowBom');
  const [orders, materials, boms] = await Promise.all([
    SalesOrder.find({ status: { $in: OPEN_ORDERS } }).sort({ createdAt: -1 }).lean(),
    RawMaterial.find().lean(),
    // Newest first, so the first BOM found for a product is the one in force
    Bom.find({ status: 'Active', effectiveDate: { $lte: new Date() } }).sort({ effectiveDate: -1, createdAt: -1 }).lean(),
  ]);
  return { orders, materials, boms };
});

exports.list = handle(async (req) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = 5;
  const q = {};
  if (req.query.status) q.status = req.query.status;
  if (req.query.search) {
    const rx = new RegExp(String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    q.$or = [{ docNo: rx }, { sourceNo: rx }, { customerName: rx }];
  }
  const [data, total] = await Promise.all([
    Requisition.find(q).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Requisition.countDocuments(q),
  ]);
  return { data, total, totalPages: Math.max(Math.ceil(total / limit), 1) };
});

exports.create = handle(async (req) => {
  const doc = await build(req.body);
  const last = await Requisition.findOne().sort({ createdAt: -1 }).lean();
  doc.docNo = `PR-${String(last ? Number(last.docNo.split('-')[1]) + 1 : 1).padStart(4, '0')}`;
  return { data: await Requisition.create(doc) };
});

exports.update = handle(async (req) => {
  const doc = await find(req.params.id);
  if (doc.status !== 'Draft') throw fail('Only draft requisitions can be edited');
  doc.set(await build(req.body, doc));
  return { data: await doc.save() };
});

exports.updateStatus = handle(async (req) => {
  const doc = await find(req.params.id);
  if (!NEXT[doc.status].includes(req.body.status)) throw fail(`Cannot change ${doc.status} to ${req.body.status}`);
  if (req.body.status === 'Cancelled') await blockIfOrdered(doc);
  doc.status = req.body.status;
  return { data: await doc.save() };
});

exports.remove = handle(async (req) => {
  const doc = await find(req.params.id);
  if (doc.status === 'Confirmed') throw fail('Cancel the requisition before deleting it');
  await blockIfOrdered(doc);
  await doc.deleteOne();
  return {};
});
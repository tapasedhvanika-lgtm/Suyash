const mongoose = require('mongoose');
const SalesInvoice = require('../../models/OrderFlow/SalesInvoice');
const SalesOrder = require('../../models/OrderFlow/SalesOrder');

const Counter =
  mongoose.models.InvoiceCounter ||
  mongoose.model('InvoiceCounter', new mongoose.Schema({ _id: String, seq: Number }));

const fail = (message, status = 400) => Object.assign(new Error(message), { status });
const wrap = (fn) => (req, res) =>
  fn(req, res).catch((e) =>
    res.status(e.status || 400).json({ success: false, message: e.message })
  );

const clean = (n) => Number(n || 0);
const idOf = (v) => (v?._id ? String(v._id) : String(v || ''));

// SO ke against pehle se invoiced qty (Cancelled invoices ignore)
async function invoicedByOrder(salesOrderId, excludeId) {
  const filter = { salesOrder: salesOrderId, status: { $ne: 'Cancelled' } };
  if (excludeId) filter._id = { $ne: excludeId };

  const map = {};
  for (const inv of await SalesInvoice.find(filter).lean()) {
    for (const it of inv.items || []) {
      const key = idOf(it.item);
      map[key] = (map[key] || 0) + clean(it.qty);
    }
  }
  return map;
}

function soItems(so) {
  return (so?.items || []).map((it) => {
    const product = it.product || it.item || it.rawMaterial;
    return {
      item: idOf(product),
      name: product?.name || it.itemName || it.name || '',
      ordered: clean(it.qty ?? it.quantity ?? it.requiredQty),
      rate: clean(it.rate || it.price || 0),
      tax: clean(it.tax || it.taxPercent || 0)
    };
  });
}

async function checkItems(salesOrderId, items, excludeId) {
  const so = await SalesOrder.findById(salesOrderId).lean();
  if (!so) throw fail('Sales Order not found', 404);
  if (so.status && !['Confirmed', 'Approved', 'Posted'].includes(so.status)) {
    throw fail('Sales Order must be confirmed before invoicing');
  }
  if (!Array.isArray(items) || !items.length) throw fail('Add at least one invoice item');

  const invoiced = await invoicedByOrder(salesOrderId, excludeId);
  const lines = soItems(so);
  const seen = new Set();

  for (const it of items) {
    const id = idOf(it.item);
    if (seen.has(id)) throw fail('Same item is added twice');
    seen.add(id);

    const line = lines.find((l) => l.item === id);
    if (!line) throw fail('Item is not part of this Sales Order');

    const pending = Math.max(0, line.ordered - (invoiced[id] || 0));
    const qty = clean(it.qty);

    if (!(qty > 0)) throw fail('Invoice quantity must be more than 0');
    if (qty > pending + 1e-6) {
      throw fail(`Only ${pending} quantity is pending to invoice for ${line.name || 'item'}`);
    }
  }
  return so;
}

function calcGrandTotal(items) {
  return items.reduce(
    (sum, it) => sum + clean(it.qty) * clean(it.rate) * (1 + clean(it.tax) / 100),
    0
  );
}

const FIELDS = ['date', 'salesOrder', 'customer', 'items', 'remarks'];
const pick = (body) =>
  Object.fromEntries(FIELDS.filter((f) => f in body).map((f) => [f, body[f]]));

// Dropdown: Confirmed SOs
exports.lookups = wrap(async (req, res) => {
  const orders = await SalesOrder.find({ status: 'Confirmed' })
    .populate('customer')
    .populate('items.product')
    .sort({ createdAt: -1 })
    .lean();
  res.json({ success: true, data: orders });
});

// GET /tx/sales-invoice
exports.list = wrap(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const filter = {};
  if (req.query.status) filter.status = String(req.query.status);
  if (req.query.search) {
    const safe = String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.invoiceNo = new RegExp(safe, 'i');
  }

  const [data, total] = await Promise.all([
    SalesInvoice.find(filter)
      .populate({ path: 'salesOrder', populate: 'customer' })
      .populate('items.item')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    SalesInvoice.countDocuments(filter)
  ]);
  res.json({ success: true, data, total });
});

// POST /tx/sales-invoice
exports.create = wrap(async (req, res) => {
  const body = pick(req.body);
  await checkItems(body.salesOrder, body.items);

  const counter = await Counter.findByIdAndUpdate(
    'salesInvoice',
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );

  const doc = await SalesInvoice.create({
    ...body,
    invoiceNo: `INV-${String(counter.seq).padStart(4, '0')}`,
    grandTotal: calcGrandTotal(body.items),
    status: 'Draft',
    createdBy: req.user?._id
  });
  res.status(201).json({ success: true, data: doc });
});

// PUT /tx/sales-invoice/:id
exports.update = wrap(async (req, res) => {
  const doc = await SalesInvoice.findById(req.params.id);
  if (!doc) throw fail('Invoice not found', 404);
  if (doc.status !== 'Draft') throw fail('Only Draft invoice can be edited', 409);

  const body = pick(req.body);
  await checkItems(body.salesOrder, body.items, doc._id);

  doc.set({
    ...body,
    grandTotal: calcGrandTotal(body.items),
    updatedBy: req.user?._id
  });
  await doc.save();
  res.json({ success: true, data: doc });
});

// PATCH /tx/sales-invoice/:id/post
exports.post = wrap(async (req, res) => {
  const doc = await SalesInvoice.findById(req.params.id);
  if (!doc) throw fail('Invoice not found', 404);
  if (doc.status !== 'Draft') throw fail('Only Draft invoice can be posted', 409);

  await checkItems(doc.salesOrder, doc.items, doc._id);
  doc.set({ status: 'Posted', updatedBy: req.user?._id });
  await doc.save();
  res.json({ success: true, data: doc });
});

// PATCH /tx/sales-invoice/:id/cancel
exports.cancel = wrap(async (req, res) => {
  const doc = await SalesInvoice.findById(req.params.id);
  if (!doc) throw fail('Invoice not found', 404);
  if (doc.status === 'Cancelled') throw fail('Already cancelled', 409);

  doc.set({ status: 'Cancelled', updatedBy: req.user?._id });
  await doc.save();
  res.json({ success: true, data: doc });
});
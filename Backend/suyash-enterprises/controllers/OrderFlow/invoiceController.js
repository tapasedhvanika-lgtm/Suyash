const SalesInvoice = require('../../models/OrderFlow/SalesInvoice');
const SalesOrder = require('../../models/OrderFlow/SalesOrder');
const InvoiceSeries = require('../../models/OrderFlow/InvoiceSeries');
const { fgStock } = require('./stockController');

const INVOICEABLE = ['Confirmed', 'In Progress', 'Completed'];

const fail = (message, status = 400) => Object.assign(new Error(message), { status });
const wrap = (fn) => (req, res) =>
  fn(req, res).catch((e) =>
    res.status(e.status || 400).json({ success: false, message: e.message })
  );

const clean = (n) => Number(n || 0);
const idOf = (v) => (v?._id ? String(v._id) : String(v || ''));

// Quantity already invoiced (Cancelled is ignored)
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

// Add up the quantity when one product is on two lines
function soItems(so) {
  const lines = {};
  for (const it of so.items || []) {
    const id = idOf(it.itemId);
    if (lines[id]) lines[id].ordered += clean(it.qty);
    else {
      lines[id] = { item: id, name: it.itemName, ordered: clean(it.qty), rate: clean(it.rate), tax: clean(it.taxPercent) };
    }
  }
  return Object.values(lines);
}

// The shape the frontend reads
const shapeOrder = (so, invoiced = {}) => ({
  _id: so._id,
  orderNo: so.docNo,
  status: so.status,
  customer: { _id: so.partyId, name: so.partyName },
  items: soItems(so).map((l) => ({
    product: { _id: l.item, name: l.name },
    qty: l.ordered,
    rate: l.rate,
    taxPercent: l.tax,
    invoicedQty: invoiced[l.item] || 0
  }))
});

async function checkItems(salesOrderId, items, excludeId) {
  const so = await SalesOrder.findById(salesOrderId).lean();
  if (!so) throw fail('Sales Order not found', 404);
  if (!INVOICEABLE.includes(so.status)) throw fail('Sales Order must be confirmed before invoicing');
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
    if (qty > pending + 1e-6) throw fail(`Only ${pending} quantity is pending to invoice for ${line.name || 'item'}`);
  }
  return so;
}

// Next number from the Active series of the invoice date's financial year (April to March)
async function nextInvoiceNo(date) {
  const day = new Date(date);
  if (!date || Number.isNaN(day.getTime())) throw fail('Invoice date is required');
  const start = day.getMonth() >= 3 ? day.getFullYear() : day.getFullYear() - 1;
  const financialYear = `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
  const series = await InvoiceSeries.findOne({ status: 'Active', financialYear }).sort({ createdAt: -1 });
  if (!series) throw fail(`Add an Active invoice series for ${financialYear}`);
  return InvoiceSeries.issueNumber(series._id);
}

const calcGrandTotal = (items) =>
  items.reduce((sum, it) => sum + clean(it.qty) * clean(it.rate) * (1 + clean(it.tax) / 100), 0);

const FIELDS = ['date', 'salesOrder', 'items', 'remarks'];
const pick = (body) =>
  Object.fromEntries(FIELDS.filter((f) => f in body).map((f) => [f, body[f]]));

exports.lookups = wrap(async (req, res) => {
  const orders = await SalesOrder.find({ status: { $in: INVOICEABLE } }).sort({ createdAt: -1 }).lean();
  const data = await Promise.all(orders.map(async (so) => shapeOrder(so, await invoicedByOrder(so._id))));
  res.json({ success: true, data });
});

exports.list = wrap(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const filter = {};
  if (req.query.status) filter.status = String(req.query.status);

  if (req.query.search) {
    const safe = String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const rx = new RegExp(safe, 'i');
    const ids = await SalesOrder.find({ $or: [{ docNo: rx }, { partyName: rx }] }).distinct('_id');
    filter.$or = [{ invoiceNo: rx }, { salesOrder: { $in: ids } }];
  }

  const { from, to } = req.query;
  if (from || to) {
    filter.date = {};
    if (from) filter.date.$gte = new Date(from);
    if (to) filter.date.$lte = new Date(to);
  }

  const [rows, total] = await Promise.all([
    SalesInvoice.find(filter)
      .populate('salesOrder')
      .populate('items.item')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    SalesInvoice.countDocuments(filter)
  ]);
  const data = rows.map((r) => ({ ...r, salesOrder: r.salesOrder ? shapeOrder(r.salesOrder) : null }));
  res.json({ success: true, data, total });
});

exports.create = wrap(async (req, res) => {
  const body = pick(req.body);
  const so = await checkItems(body.salesOrder, body.items);

  const doc = await SalesInvoice.create({
    ...body,
    customer: so.partyId,
    invoiceNo: await nextInvoiceNo(body.date),
    grandTotal: calcGrandTotal(body.items),
    status: 'Draft',
    createdBy: req.user?._id
  });
  res.status(201).json({ success: true, data: doc });
});

exports.update = wrap(async (req, res) => {
  const doc = await SalesInvoice.findById(req.params.id);
  if (!doc) throw fail('Invoice not found', 404);
  if (doc.status !== 'Draft') throw fail('Only Draft invoice can be edited', 409);

  const body = pick(req.body);
  const so = await checkItems(body.salesOrder, body.items, doc._id);

  doc.set({ ...body, customer: so.partyId, grandTotal: calcGrandTotal(body.items), updatedBy: req.user?._id });
  await doc.save();
  res.json({ success: true, data: doc });
});

exports.post = wrap(async (req, res) => {
  const doc = await SalesInvoice.findById(req.params.id);
  if (!doc) throw fail('Invoice not found', 404);
  if (doc.status !== 'Draft') throw fail('Only Draft invoice can be posted', 409);

  await checkItems(doc.salesOrder, doc.items, doc._id);

  const stock = await fgStock();
  for (const it of doc.items) {
    const have = stock[String(it.item)] || 0;
    if (it.qty > have + 1e-6) throw fail(`Only ${have} quantity is in FG stock`);
  }

  doc.set({ status: 'Posted', updatedBy: req.user?._id });
  await doc.save();
  res.json({ success: true, data: doc });
});

exports.cancel = wrap(async (req, res) => {
  const doc = await SalesInvoice.findById(req.params.id);
  if (!doc) throw fail('Invoice not found', 404);
  if (doc.status === 'Cancelled') throw fail('Already cancelled', 409);

  doc.set({ status: 'Cancelled', updatedBy: req.user?._id });
  await doc.save();
  res.json({ success: true, data: doc });
});
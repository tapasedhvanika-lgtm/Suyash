const Receipt = require('../../models/OrderFlow/RMReceipt');
const PurchaseOrder = require('../../models/OrderFlow/PurchaseOrder');

const NEXT = { Draft: ['Confirmed', 'Cancelled'], Confirmed: ['Cancelled'], Cancelled: [] };

const fail = (message, status = 400) => Object.assign(new Error(message), { status });
const handle = (fn) => async (req, res) => {
  try {
    res.json({ success: true, ...(await fn(req)) });
  } catch (e) {
    res.status(e.status || 500).json({ success: false, message: e.message });
  }
};
const find = async (id) => {
  const doc = await Receipt.findById(id);
  if (!doc) throw fail('Receipt not found', 404);
  return doc;
};

const addUp = (items, into = {}) => {
  items.forEach((i) => { into[i.itemId] = (into[i.itemId] || 0) + i.qty; });
  return into;
};

// Quantity already received on confirmed receipts of one PO
const received = async (sourceId, skipId) => {
  const orders = await Receipt.find({ sourceId, status: 'Confirmed', _id: { $ne: skipId } }).lean();
  return orders.reduce((acc, o) => addUp(o.items, acc), {});
};

async function checkBalance(sourceId, items, skipId) {
  const purchaseOrder = await PurchaseOrder.findById(sourceId).lean();
  if (!purchaseOrder || purchaseOrder.status !== 'Confirmed') throw fail('Select a confirmed purchase order');
  const allowed = addUp(purchaseOrder.items);
  const used = await received(sourceId, skipId);
  for (const [id, qty] of Object.entries(addUp(items))) {
    if (qty + (used[id] || 0) > (allowed[id] || 0) + 1e-9) throw fail('Quantity is more than the purchase order balance');
  }
  return purchaseOrder;
}

async function build(body, skipId) {
  const invoiceNo = String(body.invoiceNo || '').trim();
  if (!invoiceNo) throw fail('Supplier invoice number is required');
  if (!body.items?.length) throw fail('Add at least one material');

  const raw = body.items.map((i) => ({ itemId: String(i.itemId), qty: Number(i.qty) }));
  if (raw.some((i) => !(i.qty > 0))) throw fail('Quantity must be above 0');

  const order = await checkBalance(body.sourceId, raw, skipId);
  const duplicate = await Receipt.exists({ supplierId: order.supplierId, invoiceNo, status: { $ne: 'Cancelled' }, _id: { $ne: skipId } });
  if (duplicate) throw fail('This invoice number is already entered for this supplier');

  // Name, rate and tax always come from the PO
  const lines = Object.fromEntries(order.items.map((i) => [String(i.itemId), i]));
  const items = raw.map((i) => ({ ...i, itemName: lines[i.itemId].itemName, rate: lines[i.itemId].rate, taxPercent: lines[i.itemId].taxPercent }));

  return {
    date: body.date || Date.now(),
    invoiceNo,
    invoiceDate: body.invoiceDate || null,
    sourceId: order._id,
    sourceNo: order.docNo,
    requisitionNo: order.sourceNo,
    salesOrderNo: order.salesOrderNo,
    supplierId: order.supplierId,
    supplierName: order.supplierName,
    supplierAddress: order.supplierAddress,
    items,
    total: items.reduce((t, i) => t + i.qty * i.rate * (1 + i.taxPercent / 100), 0),
    remarks: body.remarks,
    status: body.status === 'Confirmed' ? 'Confirmed' : 'Draft',
  };
}

exports.lookups = handle(async () => {
  const all = await PurchaseOrder.find({ status: 'Confirmed' }).sort({ createdAt: -1 }).lean();
  const orders = await Promise.all(all.map(async (o) => {
    const used = await received(o._id);
    const items = o.items
      .map((i) => {
        const taken = Math.min(used[i.itemId] || 0, i.qty);
        used[i.itemId] = (used[i.itemId] || 0) - taken;
        return { ...i, qty: i.qty - taken };
      })
      .filter((i) => i.qty > 1e-9);
    return { ...o, items };
  }));
  return { orders: orders.filter((o) => o.items.length) };
});

exports.list = handle(async (req) => {
  const requested = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 5, 1), 100);
  const q = {};
  if (req.query.status) q.status = req.query.status;
  if (req.query.search) {
    const rx = new RegExp(String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    q.$or = [{ docNo: rx }, { sourceNo: rx }, { supplierName: rx }, { invoiceNo: rx }];
  }
  const total = await Receipt.countDocuments(q);
  const totalPages = Math.max(Math.ceil(total / limit), 1);
  // A page past the end returns the last page
  const page = Math.min(requested, totalPages);
  const data = await Receipt.find(q).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean();
  return { data, total, totalPages, page, limit };
});

exports.create = handle(async (req) => {
  const doc = await build(req.body);
  const last = await Receipt.findOne().sort({ createdAt: -1 }).lean();
  doc.docNo = `RMR-${String(last ? Number(last.docNo.split('-')[1]) + 1 : 1).padStart(4, '0')}`;
  return { data: await Receipt.create(doc) };
});

exports.update = handle(async (req) => {
  const doc = await find(req.params.id);
  if (doc.status !== 'Draft') throw fail('Only draft receipts can be edited');
  doc.set(await build(req.body, doc._id));
  return { data: await doc.save() };
});

exports.updateStatus = handle(async (req) => {
  const doc = await find(req.params.id);
  const { status } = req.body;
  if (!NEXT[doc.status].includes(status)) throw fail(`Cannot change ${doc.status} to ${status}`);
  if (status === 'Confirmed') await checkBalance(doc.sourceId, doc.items, doc._id);
  doc.status = status;
  return { data: await doc.save() };
});

exports.remove = handle(async (req) => {
  const doc = await find(req.params.id);
  if (doc.status === 'Confirmed') throw fail('Cancel the receipt before deleting it');
  await doc.deleteOne();
  return {};
});
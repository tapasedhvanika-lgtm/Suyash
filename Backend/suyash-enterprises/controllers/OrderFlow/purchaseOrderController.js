const PurchaseOrder = require('../../models/OrderFlow/PurchaseOrder');
const Requisition = require('../../models/OrderFlow/PurchaseRequisition');
const Supplier = require('../../models/OrderFlow/Supplier');
const Receipt = require('../../models/OrderFlow/RMReceipt');
const TaxConfig = require('../../models/OrderFlow/TaxConfig');
const RawMaterial = require('../../models/OrderFlow/RawMaterial');
const { checkTaxRates } = require('./masterController');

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
  const doc = await PurchaseOrder.findById(id);
  if (!doc) throw fail('Purchase order not found', 404);
  return doc;
};

const addUp = (items, into = {}) => {
  items.forEach((i) => { into[i.itemId] = (into[i.itemId] || 0) + i.qty; });
  return into;
};

// Quantity already ordered on confirmed POs of one requisition
const ordered = async (sourceId, skipId) => {
  const orders = await PurchaseOrder.find({ sourceId, status: 'Confirmed', _id: { $ne: skipId } }).lean();
  return orders.reduce((acc, o) => addUp(o.items, acc), {});
};

async function checkBalance(sourceId, items, skipId) {
  const requisition = await Requisition.findById(sourceId).lean();
  if (!requisition || requisition.status !== 'Confirmed') throw fail('Select a confirmed requisition');
  const allowed = addUp(requisition.items);
  const used = await ordered(sourceId, skipId);
  for (const [id, qty] of Object.entries(addUp(items))) {
    if (qty + (used[id] || 0) > (allowed[id] || 0) + 1e-9) throw fail('Quantity is more than the requisition balance');
  }
  return requisition;
}

// old = the purchase order being edited
async function build(body, old) {
  const supplier = body.supplierId && await Supplier.findById(body.supplierId).lean();
  if (!supplier) throw fail('Select a supplier');
  if (supplier.status === 'Inactive' && String(old?.supplierId) !== String(supplier._id)) throw fail('This supplier is Inactive');
  if (supplier.type === 'Job Worker' && String(old?.supplierId) !== String(supplier._id)) throw fail('Select a supplier, not a job worker');
  if (!body.deliveryDate) throw fail('Delivery date is required');
  const poDay = String(body.date || new Date().toISOString()).slice(0, 10);
  if (String(body.deliveryDate).slice(0, 10) < poDay) throw fail('Delivery date cannot be before PO date');
  if (!body.items?.length) throw fail('Add at least one material');

  const raw = body.items.map((i) => ({
    itemId: String(i.itemId), qty: Number(i.qty), rate: Number(i.rate) || 0, taxPercent: Number(i.taxPercent) || 0,
  }));
  if (raw.some((i) => !(i.qty > 0))) throw fail('Quantity must be above 0');
  await checkTaxRates(raw.map((i) => i.taxPercent), (old?.items || []).map((i) => i.taxPercent));

  const requisition = await checkBalance(body.sourceId, raw, old?._id);
  const names = Object.fromEntries(requisition.items.map((i) => [String(i.itemId), i.itemName]));
  const items = raw.map((i) => ({ ...i, itemName: names[i.itemId] }));

  return {
    date: body.date || Date.now(),
    deliveryDate: body.deliveryDate,
    sourceId: requisition._id,
    sourceNo: requisition.docNo,
    salesOrderNo: requisition.sourceNo,
    supplierId: supplier._id,
    supplierName: supplier.name,
    supplierAddress: supplier.address,
    items,
    total: items.reduce((t, i) => t + i.qty * i.rate * (1 + i.taxPercent / 100), 0),
    remarks: body.remarks,
    status: body.status === 'Confirmed' ? 'Confirmed' : 'Draft',
  };
}

// A receipt that is not cancelled locks the purchase order
const blockIfReceived = async (doc, then = 'first') => {
  if (await Receipt.exists({ sourceId: doc._id, status: { $ne: 'Cancelled' } })) {
    throw fail(`Cancel the linked receipt ${then}`);
  }
};

exports.lookups = handle(async (req) => {
  // poId = the order being edited, so its own quantity stays available
  const skipId = req.query.poId || undefined;
  const [all, suppliers, taxes, materials] = await Promise.all([
    Requisition.find({ status: 'Confirmed' }).sort({ createdAt: -1 }).lean(),
    Supplier.find({ status: { $ne: 'Inactive' }, type: { $ne: 'Job Worker' } }).lean(),
    TaxConfig.find({ status: 'Active' }).sort({ rate: 1 }).lean(),
    RawMaterial.find().select('uom').lean(),
  ]);
  const requisitions = await Promise.all(all.map(async (r) => {
    const used = await ordered(r._id, skipId);
    const items = r.items
      .map((i) => {
        const taken = Math.min(used[i.itemId] || 0, i.qty);
        used[i.itemId] = (used[i.itemId] || 0) - taken;
        return { ...i, qty: i.qty - taken };
      })
      .filter((i) => i.qty > 1e-9);
    return { ...r, items };
  }));
  const units = Object.fromEntries(materials.map((m) => [m._id, m.uom]));
  return { requisitions: requisitions.filter((r) => r.items.length), suppliers, taxes, units };
});

exports.list = handle(async (req) => {
  const requested = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 5, 1), 100);
  const q = {};
  if (req.query.status) q.status = req.query.status;
  if (req.query.search) {
    const rx = new RegExp(String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    q.$or = [{ docNo: rx }, { sourceNo: rx }, { supplierName: rx }];
  }
  const total = await PurchaseOrder.countDocuments(q);
  const totalPages = Math.max(Math.ceil(total / limit), 1);
  // A page past the end returns the last page
  const page = Math.min(requested, totalPages);
  const data = await PurchaseOrder.find(q).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean();
  const used = new Set((await Receipt.distinct('sourceId', {
    sourceId: { $in: data.map((d) => d._id) }, status: { $ne: 'Cancelled' },
  })).map(String));
  return { data: data.map((d) => ({ ...d, locked: used.has(String(d._id)) })), total, totalPages, page, limit };
});

exports.create = handle(async (req) => {
  const doc = await build(req.body);
  const last = await PurchaseOrder.findOne().sort({ createdAt: -1 }).lean();
  doc.docNo = `PO-${String(last ? Number(last.docNo.split('-')[1]) + 1 : 1).padStart(4, '0')}`;
  return { data: await PurchaseOrder.create(doc) };
});

exports.update = handle(async (req) => {
  const doc = await find(req.params.id);
  if (doc.status === 'Cancelled') throw fail('A cancelled purchase order cannot be edited');
  const confirmed = doc.status === 'Confirmed';
  if (confirmed) await blockIfReceived(doc, 'before editing this purchase order');
  const data = await build(req.body, doc);
  if (confirmed) data.status = 'Confirmed';
  doc.set(data);
  return { data: await doc.save() };
});

exports.updateStatus = handle(async (req) => {
  const doc = await find(req.params.id);
  const { status } = req.body;
  if (!NEXT[doc.status].includes(status)) throw fail(`Cannot change ${doc.status} to ${status}`);
  if (status === 'Confirmed') await checkBalance(doc.sourceId, doc.items, doc._id);
  if (status === 'Cancelled') await blockIfReceived(doc);
  doc.status = status;
  return { data: await doc.save() };
});

exports.remove = handle(async (req) => {
  const doc = await find(req.params.id);
  if (doc.status === 'Confirmed') throw fail('Cancel the purchase order before deleting it');
  // Any linked receipt, even a cancelled one, keeps the purchase order for traceability
  if (await Receipt.exists({ sourceId: doc._id })) throw fail('Cannot delete: this purchase order has a Raw Material Receipt.');
  await doc.deleteOne();
  return {};
});
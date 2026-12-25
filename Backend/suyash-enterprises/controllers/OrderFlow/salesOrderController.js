const SalesOrder = require('../../models/OrderFlow/SalesOrder');
const Customer = require('../../models/OrderFlow/Customer');
const Product = require('../../models/OrderFlow/Product');
const Requisition = require('../../models/OrderFlow/PurchaseRequisition');
const PurchaseOrder = require('../../models/OrderFlow/PurchaseOrder');
const Receipt = require('../../models/OrderFlow/RMReceipt');
const SalesInvoice = require('../../models/OrderFlow/SalesInvoice');
const MaterialRequisition = require('../../models/OrderFlow/MaterialRequisition');
const TaxConfig = require('../../models/OrderFlow/TaxConfig');
const { checkTaxRates } = require('./masterController');

const ACTIVE = { status: { $ne: 'Inactive' } };

const fail = (message, status = 400) => Object.assign(new Error(message), { status });
const handle = (fn) => async (req, res) => {
  try {
    res.json({ success: true, ...(await fn(req)) });
  } catch (e) {
    res.status(e.status || 500).json({ success: false, message: e.message });
  }
};

// old = the order being edited. What it already uses stays allowed
async function build(body, old) {
  const customer = body.partyId && await Customer.findById(body.partyId).lean();
  if (!customer) throw fail('Select a customer');
  if (customer.status === 'Inactive' && String(old?.partyId) !== String(customer._id)) throw fail('This customer is Inactive');
  if (!body.deliveryDate) throw fail('Delivery date is required');
  const orderDay = String(body.date || new Date().toISOString()).slice(0, 10);
  if (String(body.deliveryDate).slice(0, 10) < orderDay) throw fail('Delivery date cannot be before order date');
  if (!body.items?.length) throw fail('Add at least one item');

  const oldIds = (old?.items || []).map((i) => String(i.itemId));
  const items = await Promise.all(body.items.map(async (i) => {
    const product = i.itemId && await Product.findById(i.itemId).lean();
    if (!product || !(Number(i.qty) > 0)) throw fail('Each row needs a product and a quantity above 0');
    if (product.status === 'Inactive' && !oldIds.includes(String(product._id))) throw fail(`${product.name} is Inactive`);
    return { itemId: product._id, itemName: product.name, qty: Number(i.qty), rate: Number(i.rate) || 0, taxPercent: Number(i.taxPercent) || 0 };
  }));
  await checkTaxRates(items.map((i) => i.taxPercent), (old?.items || []).map((i) => i.taxPercent));

  return {
    date: body.date || Date.now(),
    deliveryDate: body.deliveryDate,
    partyId: customer._id,
    partyName: customer.name,
    partyAddress: customer.address,
    items,
    total: items.reduce((t, i) => t + i.qty * i.rate * (1 + i.taxPercent / 100), 0),
    remarks: body.remarks,
    status: body.status === 'Confirmed' ? 'Confirmed' : 'Draft',
  };
}

exports.lookups = handle(async () => {
  const [customers, products, taxes] = await Promise.all([
    Customer.find(ACTIVE).lean(),
    Product.find(ACTIVE).lean(),
    TaxConfig.find({ status: 'Active' }).sort({ rate: 1 }).lean(),
  ]);
  return { customers, products, taxes };
});

exports.list = handle(async (req) => {
  const requested = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 5, 1), 100);
  const q = {};
  if (req.query.status) q.status = req.query.status;
  if (req.query.search) {
    const rx = new RegExp(String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    q.$or = [{ docNo: rx }, { partyName: rx }];
  }
  const total = await SalesOrder.countDocuments(q);
  const totalPages = Math.max(Math.ceil(total / limit), 1);
  // A page past the end (for example after deleting its last order) returns the last page
  const page = Math.min(requested, totalPages);
  const data = await SalesOrder.find(q).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean();
  // locked = a live requisition or invoice uses this order, so it cannot be edited once Confirmed
  const ids = data.map((d) => d._id);
  const [inRequisition, inInvoice] = await Promise.all([
    Requisition.distinct('sourceId', { sourceId: { $in: ids }, status: { $ne: 'Cancelled' } }),
    SalesInvoice.distinct('salesOrder', { salesOrder: { $in: ids }, status: { $ne: 'Cancelled' } }),
  ]);
  const used = new Set([...inRequisition, ...inInvoice].map(String));
  return { data: data.map((d) => ({ ...d, locked: used.has(String(d._id)) })), total, totalPages, page, limit };
});

const NEXT = {
  Draft: ['Confirmed', 'Cancelled'],
  Confirmed: ['In Progress', 'Cancelled'],
  'In Progress': ['Completed', 'Cancelled'],
  Completed: [],
  Cancelled: [],
};

const find = async (id) => {
  const order = await SalesOrder.findById(id);
  if (!order) throw fail('Order not found', 404);
  return order;
};

const blockIfLinked = async (order, then = 'first') => {
  if (await Requisition.exists({ sourceId: order._id, status: { $ne: 'Cancelled' } })) {
    throw fail(`Cancel the linked requisition ${then}`);
  }
  if (await SalesInvoice.exists({ salesOrder: order._id, status: { $ne: 'Cancelled' } })) {
    throw fail(`Cancel the linked sales invoice ${then}`);
  }
};

// An order with any linked document, even a cancelled one, is kept for traceability
const blockDelete = async (order) => {
  const found = [];
  if (await Requisition.exists({ sourceId: order._id })) found.push('a Purchase Requisition');
  if (await MaterialRequisition.exists({ salesOrderId: order._id })) found.push('a Material Requisition');
  if (await SalesInvoice.exists({ salesOrder: order._id })) found.push('a Sales Invoice');
  if (found.length) throw fail(`Cannot delete: this order has ${found.join(' and ')}.`);
};

exports.create = handle(async (req) => {
  const doc = await build(req.body);
  // Next number after the latest order, so deleting one does not cause a duplicate
  const last = await SalesOrder.findOne().sort({ createdAt: -1 }).lean();
  const no = last ? Number(last.docNo.split('-')[1]) + 1 : 1;
  doc.docNo = `SO-${String(no).padStart(4, '0')}`;
  doc.statusHistory = [{ status: doc.status }];
  return { data: await SalesOrder.create(doc) };
});

exports.update = handle(async (req) => {
  const order = await find(req.params.id);
  if (!['Draft', 'Confirmed'].includes(order.status)) throw fail(`A ${order.status} order cannot be edited`);
  // A Confirmed order is frozen once a requisition or invoice is made from it
  if (order.status === 'Confirmed') await blockIfLinked(order, 'before editing this order');
  const doc = await build(req.body, order);
  if (order.status === 'Confirmed') doc.status = 'Confirmed';
  else if (doc.status !== order.status) order.statusHistory.push({ status: doc.status });
  order.set(doc);
  return { data: await order.save() };
});

exports.updateStatus = handle(async (req) => {
  const order = await find(req.params.id);
  const { status } = req.body;
  if (!NEXT[order.status].includes(status)) throw fail(`Cannot change ${order.status} to ${status}`);
  if (status === 'Cancelled') await blockIfLinked(order);
  order.status = status;
  order.statusHistory.push({ status });
  return { data: await order.save() };
});

exports.remove = handle(async (req) => {
  const order = await find(req.params.id);
  if (!['Draft', 'Completed', 'Cancelled'].includes(order.status)) throw fail('Only draft, completed or cancelled orders can be deleted');
  await blockDelete(order);
  await order.deleteOne();
  return {};
});

// All documents made from the order
exports.linked = handle(async (req) => {
  const order = await find(req.params.id);
  const get = (Model, ids) => Model.find({ sourceId: { $in: ids } }).sort({ createdAt: 1 }).lean();
  const requisitions = await get(Requisition, [order._id]);
  const purchaseOrders = await get(PurchaseOrder, requisitions.map((d) => d._id));
  const receipts = await get(Receipt, purchaseOrders.map((d) => d._id));
  const materialRequisitions = await MaterialRequisition.find({ salesOrderId: order._id }).sort({ createdAt: 1 }).lean();
  const invoices = await SalesInvoice.find({ salesOrder: order._id }).sort({ createdAt: 1 }).lean();
  const rows = (type, docs) => docs.map((d) => ({ type, docNo: d.docNo, sourceNo: d.sourceNo, date: d.date, status: d.status }));
  return {
    data: [
      ...rows('Purchase Requisition', requisitions),
      ...rows('Purchase Order', purchaseOrders),
      ...rows('Raw Material Receipt', receipts),
      ...rows('Material Requisition', materialRequisitions.map((d) => ({ ...d, sourceNo: order.docNo }))),
      ...rows('Sales Invoice', invoices.map((d) => ({ ...d, docNo: d.invoiceNo, sourceNo: order.docNo }))),
    ],
  };
});
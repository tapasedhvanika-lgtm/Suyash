const SalesOrder = require('../../models/OrderFlow/SalesOrder');
const Customer = require('../../models/OrderFlow/Customer');
const Product = require('../../models/OrderFlow/Product');
const Requisition = require('../../models/OrderFlow/PurchaseRequisition');
const PurchaseOrder = require('../../models/OrderFlow/PurchaseOrder');
const Receipt = require('../../models/OrderFlow/RMReceipt');
const SalesInvoice = require('../../models/OrderFlow/SalesInvoice');
const MaterialRequisition = require('../../models/OrderFlow/MaterialRequisition');
const MaterialIssue = require('../../models/OrderFlow/MaterialIssue');
const Goods = require('../../models/OrderFlow/Goods');
const JobWorkOut = require('../../models/OrderFlow/JobWorkOut');
const MaterialIn = require('../../models/OrderFlow/MaterialIn');
const ConvertToFG = require('../../models/OrderFlow/ConvertToFG');

const fail = (message, status = 400) => Object.assign(new Error(message), { status });
const handle = (fn) => async (req, res) => {
  try {
    res.json({ success: true, ...(await fn(req)) });
  } catch (e) {
    res.status(e.status || 500).json({ success: false, message: e.message });
  }
};

async function build(body) {
  const customer = body.partyId && await Customer.findById(body.partyId).lean();
  if (!customer) throw fail('Select a customer');
  if (!body.deliveryDate) throw fail('Delivery date is required');
  if (!body.items?.length) throw fail('Add at least one item');

  const items = await Promise.all(body.items.map(async (i) => {
    const product = i.itemId && await Product.findById(i.itemId).lean();
    if (!product || !(Number(i.qty) > 0)) throw fail('Each row needs a product and a quantity above 0');
    return { itemId: product._id, itemName: product.name, qty: Number(i.qty), rate: Number(i.rate) || 0, taxPercent: Number(i.taxPercent) || 0 };
  }));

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
  const [customers, products] = await Promise.all([Customer.find().lean(), Product.find().lean()]);
  return { customers, products };
});

exports.list = handle(async (req) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = 5;
  const q = {};
  if (req.query.status) q.status = req.query.status;
  if (req.query.search) {
    const rx = new RegExp(String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    q.$or = [{ docNo: rx }, { partyName: rx }];
  }
  const [data, total] = await Promise.all([
    SalesOrder.find(q).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    SalesOrder.countDocuments(q),
  ]);
  return { data, total, totalPages: Math.max(Math.ceil(total / limit), 1) };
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

const blockIfLinked = async (order) => {
  if (await Requisition.exists({ sourceId: order._id, status: { $ne: 'Cancelled' } })) {
    throw fail('Cancel the linked requisition first');
  }
  if (await SalesInvoice.exists({ salesOrder: order._id, status: { $ne: 'Cancelled' } })) {
    throw fail('Cancel the linked sales invoice first');
  }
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
  const doc = await build(req.body);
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
  if (!['Draft', 'Cancelled'].includes(order.status)) throw fail('Only draft or cancelled orders can be deleted');
  await blockIfLinked(order);
  await order.deleteOne();
  return {};
});

// Order se bane saare documents
exports.linked = handle(async (req) => {
  const order = await find(req.params.id);
  const get = (Model, filter) => Model.find(filter).sort({ createdAt: 1 }).lean();
  const ids = (docs) => docs.map((d) => d._id);

  const requisitions = await get(Requisition, { sourceId: order._id });
  const purchaseOrders = await get(PurchaseOrder, { sourceId: { $in: ids(requisitions) } });
  const receipts = await get(Receipt, { sourceId: { $in: ids(purchaseOrders) } });

  const materialReqs = await get(MaterialRequisition, { salesOrderNo: order.docNo });
  const issues = await get(MaterialIssue, { sourceId: { $in: ids(materialReqs) } });
  const goods = await get(Goods, { materialIssue: { $in: ids(issues) } });
  const challans = await get(JobWorkOut, { 'items.goods': { $in: ids(goods) } });
  const inwards = await get(MaterialIn, { jobWorkOut: { $in: ids(challans) } });
  const conversions = await get(ConvertToFG, { goods: { $in: ids(goods) } });
  const invoices = await get(SalesInvoice, { salesOrder: order._id });

  const byId = (docs, field) => Object.fromEntries(docs.map((d) => [String(d._id), d[field]]));
  const issueNo = byId(issues, 'docNo');
  const goodsNo = byId(goods, 'goodsNo');
  const challanNo = byId(challans, 'challanNo');
  const inwardNo = byId(inwards, 'inwardNo');

  const rows = (type, docs, number = (d) => d.docNo, source = (d) => d.sourceNo) =>
    docs.map((d) => ({ type, docNo: number(d), sourceNo: source(d), date: d.date, status: d.status }));

  return {
    data: [
      ...rows('Purchase Requisition', requisitions),
      ...rows('Purchase Order', purchaseOrders),
      ...rows('Raw Material Receipt', receipts),
      ...rows('Material Requisition', materialReqs, (d) => d.docNo, () => order.docNo),
      ...rows('Material Issue Slip', issues),
      ...rows('Goods', goods, (d) => d.goodsNo, (d) => issueNo[String(d.materialIssue)]),
      ...rows('Job Work Out', challans, (d) => d.challanNo,
        (d) => d.items.map((i) => goodsNo[String(i.goods)]).filter(Boolean).join(', ')),
      ...rows('Material In', inwards, (d) => d.inwardNo, (d) => challanNo[String(d.jobWorkOut)]),
      ...rows('Convert to FG', conversions, (d) => d.conversionNo, (d) => inwardNo[String(d.materialIn)]),
      ...rows('Sales Invoice', invoices, (d) => d.invoiceNo, () => order.docNo),
    ],
  };
});
const SalesOrder = require('../../models/OrderFlow/SalesOrder');
const Customer = require('../../models/OrderFlow/Customer');
const Product = require('../../models/OrderFlow/Product');

const Requisition = require('../../models/OrderFlow/PurchaseRequisition');

const PurchaseOrder = require('../../models/OrderFlow/PurchaseOrder');
const Receipt = require('../../models/OrderFlow/RMReceipt');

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
  if (await Requisition.exists({ sourceId: order._id, status: { $ne: 'Cancelled' } })) throw fail('Cancel the linked requisition first');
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

// Before building Purchase Requisition: block delete and cancel when one is linked
exports.remove = handle(async (req) => {
  const order = await find(req.params.id);
  if (!['Draft', 'Cancelled'].includes(order.status)) throw fail('Only draft or cancelled orders can be deleted');
  await blockIfLinked(order);
  await order.deleteOne();
  return {};
});

// All documents created from this order: Requisition -> Purchase Order -> Receipt
exports.linked = handle(async (req) => {
  const order = await find(req.params.id);
  const get = (Model, ids) => Model.find({ sourceId: { $in: ids } }).sort({ createdAt: 1 }).lean();
  const requisitions = await get(Requisition, [order._id]);
  const purchaseOrders = await get(PurchaseOrder, requisitions.map((d) => d._id));
  const receipts = await get(Receipt, purchaseOrders.map((d) => d._id));
  const rows = (type, docs) => docs.map((d) => ({ type, docNo: d.docNo, sourceNo: d.sourceNo, date: d.date, status: d.status }));
  return {
    data: [
      ...rows('Purchase Requisition', requisitions),
      ...rows('Purchase Order', purchaseOrders),
      ...rows('Raw Material Receipt', receipts),
    ],
  };
});









// const SalesOrder = require('../../models/OrderFlow/SalesOrder');
// const Customer = require('../../models/OrderFlow/Customer');
// const Product = require('../../models/OrderFlow/Product');
// const Requisition = require('../../models/OrderFlow/PurchaseRequisition');

// const fail = (message, status = 400) => Object.assign(new Error(message), { status });
// const handle = (fn) => async (req, res) => {
//   try {
//     res.json({ success: true, ...(await fn(req)) });
//   } catch (e) {
//     res.status(e.status || 500).json({ success: false, message: e.message });
//   }
// };

// async function build(body) {
//   const customer = body.partyId && await Customer.findById(body.partyId).lean();
//   if (!customer) throw fail('Select a customer');
//   if (!body.deliveryDate) throw fail('Delivery date is required');
//   if (!body.items?.length) throw fail('Add at least one item');

//   const items = await Promise.all(body.items.map(async (i) => {
//     const product = i.itemId && await Product.findById(i.itemId).lean();
//     if (!product || !(Number(i.qty) > 0)) throw fail('Each row needs a product and a quantity above 0');
//     return { itemId: product._id, itemName: product.name, qty: Number(i.qty), rate: Number(i.rate) || 0, taxPercent: Number(i.taxPercent) || 0 };
//   }));

//   return {
//     date: body.date || Date.now(),
//     deliveryDate: body.deliveryDate,
//     partyId: customer._id,
//     partyName: customer.name,
//     partyAddress: customer.address,
//     items,
//     total: items.reduce((t, i) => t + i.qty * i.rate * (1 + i.taxPercent / 100), 0),
//     remarks: body.remarks,
//     status: body.status === 'Confirmed' ? 'Confirmed' : 'Draft',
//   };
// }

// exports.lookups = handle(async () => {
//   const [customers, products] = await Promise.all([Customer.find().lean(), Product.find().lean()]);
//   return { customers, products };
// });

// exports.list = handle(async (req) => {
//   const page = Math.max(Number(req.query.page) || 1, 1);
//   const limit = 5;
//   const q = {};
//   if (req.query.status) q.status = req.query.status;
//   if (req.query.search) {
//     const rx = new RegExp(String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
//     q.$or = [{ docNo: rx }, { partyName: rx }];
//   }
//   const [data, total] = await Promise.all([
//     SalesOrder.find(q).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
//     SalesOrder.countDocuments(q),
//   ]);
//   return { data, total, totalPages: Math.max(Math.ceil(total / limit), 1) };
// });

// const NEXT = {
//   Draft: ['Confirmed', 'Cancelled'],
//   Confirmed: ['In Progress', 'Cancelled'],
//   'In Progress': ['Completed', 'Cancelled'],
//   Completed: [],
//   Cancelled: [],
// };

// const find = async (id) => {
//   const order = await SalesOrder.findById(id);
//   if (!order) throw fail('Order not found', 404);
//   return order;
// };

// const blockIfLinked = async (order) => {
//   if (await Requisition.exists({ sourceId: order._id, status: { $ne: 'Cancelled' } })) {
//     throw fail('Cancel the linked requisition first');
//   }
// };

// exports.create = handle(async (req) => {
//   const doc = await build(req.body);
//   // Next number after the latest order, so deleting one does not cause a duplicate
//   const last = await SalesOrder.findOne().sort({ createdAt: -1 }).lean();
//   const no = last ? Number(last.docNo.split('-')[1]) + 1 : 1;
//   doc.docNo = `SO-${String(no).padStart(4, '0')}`;
//   doc.statusHistory = [{ status: doc.status }];
//   return { data: await SalesOrder.create(doc) };
// });

// exports.update = handle(async (req) => {
//   const order = await find(req.params.id);
//   if (!['Draft', 'Confirmed'].includes(order.status)) throw fail(`A ${order.status} order cannot be edited`);
//   const doc = await build(req.body);
//   if (order.status === 'Confirmed') doc.status = 'Confirmed';
//   else if (doc.status !== order.status) order.statusHistory.push({ status: doc.status });
//   order.set(doc);
//   return { data: await order.save() };
// });

// exports.updateStatus = handle(async (req) => {
//   const order = await find(req.params.id);
//   const { status } = req.body;
//   if (!NEXT[order.status].includes(status)) throw fail(`Cannot change ${order.status} to ${status}`);
//   if (status === 'Cancelled') await blockIfLinked(order);
//   order.status = status;
//   order.statusHistory.push({ status });
//   return { data: await order.save() };
// });

// exports.remove = handle(async (req) => {
//   const order = await find(req.params.id);
//   if (!['Draft', 'Cancelled'].includes(order.status)) throw fail('Only draft or cancelled orders can be deleted');
//   await blockIfLinked(order);
//   await order.deleteOne();
//   return {};
// });
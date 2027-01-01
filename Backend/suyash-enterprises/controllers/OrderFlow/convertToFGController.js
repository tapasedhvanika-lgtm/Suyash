const mongoose = require('mongoose');
const ConvertToFG = require('../../models/OrderFlow/ConvertToFG');
const MaterialIn = require('../../models/OrderFlow/MaterialIn');
const Product = require('../../models/OrderFlow/Product');
require('../../models/OrderFlow/Goods');

const Counter =
  mongoose.models.FgCounter ||
  mongoose.model('FgCounter', new mongoose.Schema({ _id: String, seq: Number }));

const fail = (message, status = 400) => Object.assign(new Error(message), { status });
const wrap = (fn) => (req, res) =>
  fn(req, res).catch((e) => res.status(e.status || 400).json({ success: false, message: e.message }));


async function convertedQty() {
  const map = {};
  for (const d of await ConvertToFG.find({ status: 'Posted' }).lean()) {
    const key = `${d.materialIn}_${d.goods}`;
    map[key] = (map[key] || 0) + d.qty;
  }
  return map;
}

const availableOf = (inward, item, done) =>
  +((item.receivedQty || 0) - (item.rejectedQty || 0) - (item.damagedQty || 0) - (done[`${inward}_${item.goods._id || item.goods}`] || 0)).toFixed(3);

async function check(data) {
  const inward = await MaterialIn.findById(data.materialIn).lean();
  if (!inward || inward.status !== 'Posted') throw fail('Select a posted Material In');
  const item = inward.items.find((i) => String(i.goods) === String(data.goods));
  if (!item) throw fail('Item is not part of this Material In');
  const product = await Product.findById(data.product).lean();
  if (!product || !['FG', 'SFG'].includes(product.category)) throw fail('Select a FG or SFG product');
  if (!(Number(data.qty) > 0)) throw fail('Quantity must be more than 0');
  const available = availableOf(inward._id, item, await convertedQty());
  if (Number(data.qty) > available + 1e-6) throw fail(`Only ${Math.max(available, 0)} is available to convert`);
  if (!data.date || new Date(data.date) < new Date(inward.date)) {
    throw fail('Conversion date cannot be before the Material In date');
  }
}

const FIELDS = ['date', 'materialIn', 'goods', 'product', 'qty', 'remarks'];
const pick = (body) => Object.fromEntries(FIELDS.filter((f) => f in body).map((f) => [f, body[f]]));

async function findDoc(id, status) {
  const doc = await ConvertToFG.findById(id);
  if (!doc) throw fail('Conversion not found', 404);
  if (status && doc.status !== status) throw fail(`Only a ${status} entry is allowed`, 409);
  return doc;
}

exports.eligible = wrap(async (req, res) => {
  const inwards = await MaterialIn.find({ status: 'Posted' })
    .populate({ path: 'items.goods', populate: { path: 'product uom' } })
    .lean();
  const done = await convertedQty();
  const data = [];
  for (const m of inwards) {
    for (const item of m.items) {
      if (!item.goods) continue;
      const availableQty = availableOf(m._id, item, done);
      if (availableQty > 0) data.push({ materialIn: m._id, inwardNo: m.inwardNo, goods: item.goods, availableQty });
    }
  }
  res.json({ success: true, data });
});

exports.list = wrap(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const filter = {};
  if (req.query.status) filter.status = String(req.query.status);
  if (req.query.search) {
    filter.conversionNo = new RegExp(String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  }
  const [data, total] = await Promise.all([
    ConvertToFG.find(filter)
      .populate({ path: 'materialIn', populate: { path: 'jobWorkOut' } })
      .populate({ path: 'goods', populate: { path: 'product uom' } })
      .populate('product')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    ConvertToFG.countDocuments(filter)
  ]);
  res.json({ success: true, data, total });
});

exports.create = wrap(async (req, res) => {
  const data = pick(req.body);
  const doc = new ConvertToFG({ ...data, conversionNo: 'TEMP', createdBy: req.user?._id });
  await doc.validate();
  await check(data);
  const counter = await Counter.findByIdAndUpdate('fg', { $inc: { seq: 1 } }, { new: true, upsert: true });
  doc.conversionNo = `FGC-${String(counter.seq).padStart(4, '0')}`;
  doc.history.push({ action: 'Created', by: req.user?._id });
  await doc.save();
  res.status(201).json({ success: true, data: doc });
});

exports.update = wrap(async (req, res) => {
  const doc = await findDoc(req.params.id, 'Draft');
  doc.set({ ...pick(req.body), updatedBy: req.user?._id });
  await doc.validate();
  await check(doc.toObject());
  doc.history.push({ action: 'Edited', by: req.user?._id });
  await doc.save();
  res.json({ success: true, data: doc });
});


const busy = new Set();

exports.post = wrap(async (req, res) => {
  const key = String((await findDoc(req.params.id, 'Draft')).materialIn);
  if (busy.has(key)) throw fail('Another posting is in progress, try again', 409);
  busy.add(key);
  try {
    const doc = await findDoc(req.params.id, 'Draft');
    await check(doc.toObject());
    doc.status = 'Posted';
    doc.history.push({ action: 'Posted', by: req.user?._id });
    await doc.save();
    res.json({ success: true, data: doc });
  } finally {
    busy.delete(key);
  }
});

exports.cancel = wrap(async (req, res) => {
  const doc = await findDoc(req.params.id);
  if (doc.status === 'Cancelled') throw fail('Already cancelled', 409);
  doc.status = 'Cancelled';
  doc.history.push({ action: 'Cancelled', by: req.user?._id });
  await doc.save();
  res.json({ success: true, data: doc });
});



// const mongoose = require('mongoose');
// const ConvertToFG = require('../../models/OrderFlow/ConvertToFG');
// const MaterialIn = require('../../models/OrderFlow/MaterialIn');
// const Product = require('../../models/OrderFlow/Product');
// require('../../models/OrderFlow/Goods');

// const Counter =
//   mongoose.models.FgCounter ||
//   mongoose.model('FgCounter', new mongoose.Schema({ _id: String, seq: Number }));

// const fail = (message, status = 400) => Object.assign(new Error(message), { status });
// const wrap = (fn) => (req, res) =>
//   fn(req, res).catch((e) => res.status(e.status || 400).json({ success: false, message: e.message }));


// async function convertedQty() {
//   const map = {};
//   for (const d of await ConvertToFG.find({ status: 'Posted' }).lean()) {
//     const key = `${d.materialIn}_${d.goods}`;
//     map[key] = (map[key] || 0) + d.qty;
//   }
//   return map;
// }

// const availableOf = (inward, item, done) =>
//   +((item.receivedQty || 0) - (item.rejectedQty || 0) - (item.damagedQty || 0) - (done[`${inward}_${item.goods._id || item.goods}`] || 0)).toFixed(3);

// async function check(data) {
//   const inward = await MaterialIn.findById(data.materialIn).lean();
//   if (!inward || inward.status !== 'Posted') throw fail('Select a posted Material In');
//   const item = inward.items.find((i) => String(i.goods) === String(data.goods));
//   if (!item) throw fail('Item is not part of this Material In');
//   const product = await Product.findById(data.product).lean();
//   if (!product || product.category !== 'FG') throw fail('Select a FG product');
//   if (!(Number(data.qty) > 0)) throw fail('Quantity must be more than 0');
//   const available = availableOf(inward._id, item, await convertedQty());
//   if (Number(data.qty) > available + 1e-6) throw fail(`Only ${Math.max(available, 0)} is available to convert`);
//   if (!data.date || new Date(data.date) < new Date(inward.date)) {
//     throw fail('Conversion date cannot be before the Material In date');
//   }
// }

// const FIELDS = ['date', 'materialIn', 'goods', 'product', 'qty', 'remarks'];
// const pick = (body) => Object.fromEntries(FIELDS.filter((f) => f in body).map((f) => [f, body[f]]));

// async function findDoc(id, status) {
//   const doc = await ConvertToFG.findById(id);
//   if (!doc) throw fail('Conversion not found', 404);
//   if (status && doc.status !== status) throw fail(`Only a ${status} entry is allowed`, 409);
//   return doc;
// }

// exports.eligible = wrap(async (req, res) => {
//   const inwards = await MaterialIn.find({ status: 'Posted' })
//     .populate({ path: 'items.goods', populate: { path: 'product uom' } })
//     .lean();
//   const done = await convertedQty();
//   const data = [];
//   for (const m of inwards) {
//     for (const item of m.items) {
//       if (!item.goods) continue;
//       const availableQty = availableOf(m._id, item, done);
//       if (availableQty > 0) data.push({ materialIn: m._id, inwardNo: m.inwardNo, goods: item.goods, availableQty });
//     }
//   }
//   res.json({ success: true, data });
// });

// exports.list = wrap(async (req, res) => {
//   const page = Math.max(1, parseInt(req.query.page, 10) || 1);
//   const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
//   const filter = {};
//   if (req.query.status) filter.status = String(req.query.status);
//   if (req.query.search) {
//     filter.conversionNo = new RegExp(String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
//   }
//   const [data, total] = await Promise.all([
//     ConvertToFG.find(filter)
//       .populate({ path: 'materialIn', populate: { path: 'jobWorkOut' } })
//       .populate({ path: 'goods', populate: { path: 'product uom' } })
//       .populate('product')
//       .sort({ createdAt: -1 })
//       .skip((page - 1) * limit)
//       .limit(limit),
//     ConvertToFG.countDocuments(filter)
//   ]);
//   res.json({ success: true, data, total });
// });

// exports.create = wrap(async (req, res) => {
//   const data = pick(req.body);
//   const doc = new ConvertToFG({ ...data, conversionNo: 'TEMP', createdBy: req.user?._id });
//   await doc.validate();
//   await check(data);
//   const counter = await Counter.findByIdAndUpdate('fg', { $inc: { seq: 1 } }, { new: true, upsert: true });
//   doc.conversionNo = `FGC-${String(counter.seq).padStart(4, '0')}`;
//   doc.history.push({ action: 'Created', by: req.user?._id });
//   await doc.save();
//   res.status(201).json({ success: true, data: doc });
// });

// exports.update = wrap(async (req, res) => {
//   const doc = await findDoc(req.params.id, 'Draft');
//   doc.set({ ...pick(req.body), updatedBy: req.user?._id });
//   await doc.validate();
//   await check(doc.toObject());
//   doc.history.push({ action: 'Edited', by: req.user?._id });
//   await doc.save();
//   res.json({ success: true, data: doc });
// });


// const busy = new Set();

// exports.post = wrap(async (req, res) => {
//   const key = String((await findDoc(req.params.id, 'Draft')).materialIn);
//   if (busy.has(key)) throw fail('Another posting is in progress, try again', 409);
//   busy.add(key);
//   try {
//     const doc = await findDoc(req.params.id, 'Draft');
//     await check(doc.toObject());
//     doc.status = 'Posted';
//     doc.history.push({ action: 'Posted', by: req.user?._id });
//     await doc.save();
//     res.json({ success: true, data: doc });
//   } finally {
//     busy.delete(key);
//   }
// });

// exports.cancel = wrap(async (req, res) => {
//   const doc = await findDoc(req.params.id);
//   if (doc.status === 'Cancelled') throw fail('Already cancelled', 409);
//   doc.status = 'Cancelled';
//   doc.history.push({ action: 'Cancelled', by: req.user?._id });
//   await doc.save();
//   res.json({ success: true, data: doc });
// });
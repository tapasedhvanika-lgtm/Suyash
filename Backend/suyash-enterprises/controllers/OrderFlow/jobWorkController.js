// const mongoose = require('mongoose');
// const JobWorkOut = require('../../models/OrderFlow/JobWorkOut');
// const Goods = require('../../models/OrderFlow/Goods');
// require('../../models/OrderFlow/Supplier');
// require('../../models/OrderFlow/ProcessType');

// const Counter =
//   mongoose.models.JwoCounter ||
//   mongoose.model('JwoCounter', new mongoose.Schema({ _id: String, seq: Number }));

// const fail = (message, status = 400) => Object.assign(new Error(message), { status });
// const wrap = (fn) => (req, res) =>
//   fn(req, res).catch((e) =>
//     res.status(e.status || 400).json({ success: false, message: e.message })
//   );

// // Quantity already written on other challans
// async function sentQty(excludeId) {
//   const filter = { status: { $ne: 'Cancelled' } };
//   if (excludeId) filter._id = { $ne: excludeId };
//   const sent = {};
//   for (const doc of await JobWorkOut.find(filter).lean()) {
//     for (const item of doc.items) {
//       sent[item.goods] = (sent[item.goods] || 0) + item.qty;
//     }
//   }
//   return sent;
// }

// async function checkItems(items, excludeId) {
//   if (!Array.isArray(items) || !items.length) throw fail('Add at least one SFG item');
//   const sent = await sentQty(excludeId);
//   const seen = new Set();

//   for (const item of items) {
//     const id = String(item.goods);
//     if (seen.has(id)) throw fail('Same SFG entry is added twice');
//     seen.add(id);

//     const goods = await Goods.findById(id).lean();
//     if (!goods || goods.type !== 'SFG' || goods.status !== 'Posted') {
//       throw fail('Only posted SFG goods can be sent for job work');
//     }
//     const available = goods.quantity - (sent[id] || 0);
//     const qty = Number(item.qty);
//     if (!(qty > 0)) throw fail('Quantity must be more than 0');
//     if (qty > available + 1e-6) {
//       throw fail(`${goods.goodsNo}: only ${Math.max(available, 0)} is available`);
//     }
//   }
// }

// const FIELDS = ['date', 'jobWorker', 'processType', 'items', 'vehicleNo', 'expectedReturnDate', 'remarks'];
// const pick = (body) =>
//   Object.fromEntries(FIELDS.filter((f) => f in body).map((f) => [f, body[f]]));

// exports.sfgList = wrap(async (req, res) => {
//   const sent = await sentQty(req.query.exclude);
//   const goods = await Goods.find({ type: 'SFG', status: 'Posted' })
//     .populate('product uom')
//     .lean();
//   const data = goods.map((g) => ({ ...g, availableQty: g.quantity - (sent[g._id] || 0) }));
//   res.json({ success: true, data });
// });

// exports.list = wrap(async (req, res) => {
//   const page = Math.max(1, parseInt(req.query.page, 10) || 1);
//   const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
//   const filter = {};
//   if (req.query.status) filter.status = String(req.query.status);
//   if (req.query.search) {
//     const safe = String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
//     filter.challanNo = new RegExp(safe, 'i');
//   }
//   const [data, total] = await Promise.all([
//     JobWorkOut.find(filter)
//       .populate('jobWorker processType')
//       .populate({ path: 'items.goods', populate: { path: 'product uom' } })
//       .sort({ createdAt: -1 })
//       .skip((page - 1) * limit)
//       .limit(limit),
//     JobWorkOut.countDocuments(filter)
//   ]);
//   res.json({ success: true, data, total });
// });

// exports.create = wrap(async (req, res) => {
//   const data = pick(req.body);
//   const doc = new JobWorkOut({ ...data, challanNo: 'TEMP', createdBy: req.user?._id });
//   await doc.validate();
//   await checkItems(data.items);

//   const counter = await Counter.findByIdAndUpdate(
//     'jwo',
//     { $inc: { seq: 1 } },
//     { new: true, upsert: true }
//   );
//   doc.challanNo = `JWO-${String(counter.seq).padStart(4, '0')}`;
//   await doc.save();
//   res.status(201).json({ success: true, data: doc });
// });

// exports.update = wrap(async (req, res) => {
//   const doc = await JobWorkOut.findById(req.params.id);
//   if (!doc) throw fail('Challan not found', 404);
//   if (doc.status !== 'Draft') throw fail('Only Draft challan can be edited', 409);

//   doc.set({ ...pick(req.body), updatedBy: req.user?._id });
//   await doc.validate();
//   await checkItems(doc.toObject().items, doc._id);
//   await doc.save();
//   res.json({ success: true, data: doc });
// });

// exports.cancel = wrap(async (req, res) => {
//   const doc = await JobWorkOut.findById(req.params.id);
//   if (!doc) throw fail('Challan not found', 404);
//   if (doc.status !== 'Draft') throw fail('Only Draft challan can be cancelled', 409);
//   doc.set({ status: 'Cancelled', updatedBy: req.user?._id });
//   await doc.save();
//   res.json({ success: true, data: doc });
// });


const mongoose = require('mongoose');
const JobWorkOut = require('../../models/OrderFlow/JobWorkOut');
const Goods = require('../../models/OrderFlow/Goods');
require('../../models/OrderFlow/Supplier');
require('../../models/OrderFlow/ProcessType');

const Counter =
  mongoose.models.JwoCounter ||
  mongoose.model('JwoCounter', new mongoose.Schema({ _id: String, seq: Number }));

const fail = (message, status = 400) => Object.assign(new Error(message), { status });
const wrap = (fn) => (req, res) =>
  fn(req, res).catch((e) =>
    res.status(e.status || 400).json({ success: false, message: e.message })
  );

// Quantity already written on other challans
async function sentQty(excludeId) {
  const filter = { status: { $ne: 'Cancelled' } };
  if (excludeId) filter._id = { $ne: excludeId };
  const sent = {};
  for (const doc of await JobWorkOut.find(filter).lean()) {
    for (const item of doc.items) {
      sent[item.goods] = (sent[item.goods] || 0) + item.qty;
    }
  }
  return sent;
}

async function checkItems(items, excludeId) {
  if (!Array.isArray(items) || !items.length) throw fail('Add at least one SFG item');
  const sent = await sentQty(excludeId);
  const seen = new Set();

  for (const item of items) {
    const id = String(item.goods);
    if (seen.has(id)) throw fail('Same SFG entry is added twice');
    seen.add(id);

    const goods = await Goods.findById(id).lean();
    if (!goods || goods.type !== 'SFG' || goods.status !== 'Posted') {
      throw fail('Only posted SFG goods can be sent for job work');
    }
    const available = goods.quantity - (sent[id] || 0);
    const qty = Number(item.qty);
    if (!(qty > 0)) throw fail('Quantity must be more than 0');
    if (qty > available + 1e-6) {
      throw fail(`${goods.goodsNo}: only ${Math.max(available, 0)} is available`);
    }
  }
}

const FIELDS = ['date', 'jobWorker', 'processType', 'items', 'vehicleNo', 'expectedReturnDate', 'remarks'];
const pick = (body) =>
  Object.fromEntries(FIELDS.filter((f) => f in body).map((f) => [f, body[f]]));

exports.sfgList = wrap(async (req, res) => {
  const sent = await sentQty(req.query.exclude);
  const goods = await Goods.find({ type: 'SFG', status: 'Posted' })
    .populate('product uom')
    .lean();
  const data = goods.map((g) => ({ ...g, availableQty: g.quantity - (sent[g._id] || 0) }));
  res.json({ success: true, data });
});

exports.list = wrap(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const filter = {};
  if (req.query.status) filter.status = String(req.query.status);
  if (req.query.search) {
    const safe = String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.challanNo = new RegExp(safe, 'i');
  }
  const [data, total] = await Promise.all([
    JobWorkOut.find(filter)
      .populate('jobWorker processType')
      .populate({ path: 'items.goods', populate: { path: 'product uom' } })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    JobWorkOut.countDocuments(filter)
  ]);
  res.json({ success: true, data, total });
});

exports.create = wrap(async (req, res) => {
  const data = pick(req.body);
  const doc = new JobWorkOut({ ...data, challanNo: 'TEMP', createdBy: req.user?._id });
  await doc.validate();
  await checkItems(data.items);

  const counter = await Counter.findByIdAndUpdate(
    'jwo',
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  doc.challanNo = `JWO-${String(counter.seq).padStart(4, '0')}`;
  await doc.save();
  res.status(201).json({ success: true, data: doc });
});

exports.update = wrap(async (req, res) => {
  const doc = await JobWorkOut.findById(req.params.id);
  if (!doc) throw fail('Challan not found', 404);
  if (doc.status !== 'Draft') throw fail('Only Draft challan can be edited', 409);

  doc.set({ ...pick(req.body), updatedBy: req.user?._id });
  await doc.validate();
  await checkItems(doc.toObject().items, doc._id);
  await doc.save();
  res.json({ success: true, data: doc });
});

exports.post = wrap(async (req, res) => {
  const doc = await JobWorkOut.findById(req.params.id);
  if (!doc) throw fail('Challan not found', 404);
  if (doc.status !== 'Draft') throw fail('Only Draft challan can be posted', 409);
  await checkItems(doc.toObject().items, doc._id);
  doc.set({ status: 'Posted', updatedBy: req.user?._id });
  await doc.save();
  res.json({ success: true, data: doc });
});

exports.cancel = wrap(async (req, res) => {
  const doc = await JobWorkOut.findById(req.params.id);
  if (!doc) throw fail('Challan not found', 404);
  if (doc.status !== 'Draft') throw fail('Only Draft challan can be cancelled', 409);
  doc.set({ status: 'Cancelled', updatedBy: req.user?._id });
  await doc.save();
  res.json({ success: true, data: doc });
});
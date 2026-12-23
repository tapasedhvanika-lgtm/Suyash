// const mongoose = require('mongoose');
// const Goods = require('../../models/OrderFlow/Goods');
// const MaterialIssue = require('../../models/OrderFlow/MaterialIssue');

// const Counter =
//   mongoose.models.GoodsCounter ||
//   mongoose.model('GoodsCounter', new mongoose.Schema({ _id: String, seq: Number }));

// const fail = (message, status = 400) => Object.assign(new Error(message), { status });

// const wrap = (fn) => (req, res) =>
//   fn(req, res).catch((e) =>
//     res.status(e.status || 400).json({ success: false, message: e.message })
//   );

// // Quantity already used in other Goods entries (cancelled ones are ignored)
// async function usedByMaterial(issueIds, excludeId) {
//   const filter = { materialIssue: { $in: issueIds }, status: { $ne: 'Cancelled' } };
//   if (excludeId) filter._id = { $ne: excludeId };
//   const used = {};
//   for (const doc of await Goods.find(filter).lean()) {
//     for (const item of doc.items) {
//       const key = `${doc.materialIssue}_${item.material}`;
//       used[key] = (used[key] || 0) + item.usedQty;
//     }
//   }
//   return used;
// }

// async function checkItems(data, excludeId) {
//   const issue = await MaterialIssue.findById(data.materialIssue).lean();
//   if (!issue) throw fail('Material Issue Slip not found', 404);
//   if (!Array.isArray(data.items) || !data.items.length) {
//     throw fail('Enter used quantity for at least one raw material');
//   }

//   const used = await usedByMaterial([issue._id], excludeId);
//   const seen = new Set();

//   for (const item of data.items) {
//     const material = String(item.material);
//     if (seen.has(material)) throw fail('Same raw material is entered twice');
//     seen.add(material);

//     const issued = (issue.items || [])
//       .filter((i) => String(i.material) === material)
//       .reduce((sum, i) => sum + Number(i.issuedQty || 0), 0);
//     const available = issued - (used[`${issue._id}_${material}`] || 0);
//     const qty = Number(item.usedQty);

//     if (!(qty > 0)) throw fail('Used quantity must be more than 0');
//     if (qty > available + 1e-6) throw fail(`Only ${Math.max(available, 0)} quantity is available`);
//   }
// }

// const FIELDS = ['date', 'materialIssue', 'type', 'product', 'quantity', 'uom', 'items'];
// const pick = (body) =>
//   Object.fromEntries(FIELDS.filter((f) => f in body).map((f) => [f, body[f]]));

// exports.issueList = wrap(async (req, res) => {
//   const issues = await MaterialIssue.find()
//     .populate('items.material')
//     .sort({ createdAt: -1 })
//     .lean();
//   const used = await usedByMaterial(issues.map((i) => i._id), req.query.exclude);

//   const data = issues.map((issue) => ({
//     ...issue,
//     items: (issue.items || []).map((item) => ({
//       ...item,
//       usedQty: used[`${issue._id}_${item.material?._id || item.material}`] || 0
//     }))
//   }));
//   res.json({ success: true, data });
// });

// exports.list = wrap(async (req, res) => {
//   const page = Math.max(1, parseInt(req.query.page, 10) || 1);
//   const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
//   const filter = {};
//   if (req.query.type) filter.type = String(req.query.type);
//   if (req.query.status) filter.status = String(req.query.status);
//   if (req.query.search) {
//     const safe = String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
//     filter.goodsNo = new RegExp(safe, 'i');
//   }

//   const [data, total] = await Promise.all([
//     Goods.find(filter)
//       .populate('materialIssue product uom')
//       .sort({ createdAt: -1 })
//       .skip((page - 1) * limit)
//       .limit(limit),
//     Goods.countDocuments(filter)
//   ]);
//   res.json({ success: true, data, total });
// });

// exports.create = wrap(async (req, res) => {
//   const data = pick(req.body);
//   const doc = new Goods({ ...data, goodsNo: 'TEMP', createdBy: req.user?._id });
//   await doc.validate();
//   await checkItems(data);

//   const counter = await Counter.findByIdAndUpdate(
//     'goods',
//     { $inc: { seq: 1 } },
//     { new: true, upsert: true }
//   );
//   doc.goodsNo = `GD-${String(counter.seq).padStart(4, '0')}`;
//   await doc.save();
//   res.status(201).json({ success: true, data: doc });
// });

// exports.update = wrap(async (req, res) => {
//   const doc = await Goods.findById(req.params.id);
//   if (!doc) throw fail('Goods entry not found', 404);
//   if (doc.status !== 'Draft') throw fail('Only Draft entry can be edited', 409);

//   doc.set({ ...pick(req.body), updatedBy: req.user?._id });
//   await doc.validate();
//   await checkItems(doc.toObject(), doc._id);
//   await doc.save();
//   res.json({ success: true, data: doc });
// });

// // Stock update is not connected yet, so posting is blocked on purpose
// exports.post = wrap(async () => {
//   throw fail('Posting is not available yet: stock update is pending', 501);
// });

// exports.cancel = wrap(async (req, res) => {
//   const doc = await Goods.findById(req.params.id);
//   if (!doc) throw fail('Goods entry not found', 404);
//   if (doc.status !== 'Draft') throw fail('Only Draft entry can be cancelled', 409);

//   doc.set({ status: 'Cancelled', updatedBy: req.user?._id });
//   await doc.save();
//   res.json({ success: true, data: doc });
// });


const mongoose = require('mongoose');
const Goods = require('../../models/OrderFlow/Goods');
const MaterialIssue = require('../../models/OrderFlow/MaterialIssue');

const Counter =
  mongoose.models.GoodsCounter ||
  mongoose.model('GoodsCounter', new mongoose.Schema({ _id: String, seq: Number }));

const fail = (message, status = 400) => Object.assign(new Error(message), { status });

const wrap = (fn) => (req, res) =>
  fn(req, res).catch((e) =>
    res.status(e.status || 400).json({ success: false, message: e.message })
  );

// Quantity already used in other Goods entries (cancelled ones are ignored)
async function usedByMaterial(issueIds, excludeId) {
  const filter = { materialIssue: { $in: issueIds }, status: { $ne: 'Cancelled' } };
  if (excludeId) filter._id = { $ne: excludeId };
  const used = {};
  for (const doc of await Goods.find(filter).lean()) {
    for (const item of doc.items) {
      const key = `${doc.materialIssue}_${item.material}`;
      used[key] = (used[key] || 0) + item.usedQty;
    }
  }
  return used;
}

async function checkItems(data, excludeId) {
  const issue = await MaterialIssue.findById(data.materialIssue).lean();
  if (!issue) throw fail('Material Issue Slip not found', 404);
  if (!Array.isArray(data.items) || !data.items.length) {
    throw fail('Enter used quantity for at least one raw material');
  }

  const used = await usedByMaterial([issue._id], excludeId);
  const seen = new Set();

  for (const item of data.items) {
    const material = String(item.material);
    if (seen.has(material)) throw fail('Same raw material is entered twice');
    seen.add(material);

    const issued = (issue.items || [])
      .filter((i) => String(i.material) === material)
      .reduce((sum, i) => sum + Number(i.issuedQty || 0), 0);
    const available = issued - (used[`${issue._id}_${material}`] || 0);
    const qty = Number(item.usedQty);

    if (!(qty > 0)) throw fail('Used quantity must be more than 0');
    if (qty > available + 1e-6) throw fail(`Only ${Math.max(available, 0)} quantity is available`);
  }
}

const FIELDS = ['date', 'materialIssue', 'type', 'product', 'quantity', 'uom', 'items'];
const pick = (body) =>
  Object.fromEntries(FIELDS.filter((f) => f in body).map((f) => [f, body[f]]));

exports.issueList = wrap(async (req, res) => {
  const issues = await MaterialIssue.find()
    .populate('items.material')
    .sort({ createdAt: -1 })
    .lean();
  const used = await usedByMaterial(issues.map((i) => i._id), req.query.exclude);

  const data = issues.map((issue) => ({
    ...issue,
    items: (issue.items || []).map((item) => ({
      ...item,
      usedQty: used[`${issue._id}_${item.material?._id || item.material}`] || 0
    }))
  }));
  res.json({ success: true, data });
});

exports.list = wrap(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const filter = {};
  if (req.query.type) filter.type = String(req.query.type);
  if (req.query.status) filter.status = String(req.query.status);
  if (req.query.search) {
    const safe = String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.goodsNo = new RegExp(safe, 'i');
  }

  const [data, total] = await Promise.all([
    Goods.find(filter)
      .populate('materialIssue product uom')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Goods.countDocuments(filter)
  ]);
  res.json({ success: true, data, total });
});

exports.create = wrap(async (req, res) => {
  const data = pick(req.body);
  const doc = new Goods({ ...data, goodsNo: 'TEMP', createdBy: req.user?._id });
  await doc.validate();
  await checkItems(data);

  const counter = await Counter.findByIdAndUpdate(
    'goods',
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  doc.goodsNo = `GD-${String(counter.seq).padStart(4, '0')}`;
  await doc.save();
  res.status(201).json({ success: true, data: doc });
});

exports.update = wrap(async (req, res) => {
  const doc = await Goods.findById(req.params.id);
  if (!doc) throw fail('Goods entry not found', 404);
  if (doc.status !== 'Draft') throw fail('Only Draft entry can be edited', 409);

  doc.set({ ...pick(req.body), updatedBy: req.user?._id });
  await doc.validate();
  await checkItems(doc.toObject(), doc._id);
  await doc.save();
  res.json({ success: true, data: doc });
});

exports.post = wrap(async (req, res) => {
  const doc = await Goods.findById(req.params.id);
  if (!doc) throw fail('Goods entry not found', 404);
  if (doc.status !== 'Draft') throw fail('Only Draft entry can be posted', 409);

  await checkItems(doc.toObject(), doc._id);
  doc.set({ status: 'Posted', updatedBy: req.user?._id });
  await doc.save();
  res.json({ success: true, data: doc });
});

exports.cancel = wrap(async (req, res) => {
  const doc = await Goods.findById(req.params.id);
  if (!doc) throw fail('Goods entry not found', 404);
  if (doc.status !== 'Draft') throw fail('Only Draft entry can be cancelled', 409);

  doc.set({ status: 'Cancelled', updatedBy: req.user?._id });
  await doc.save();
  res.json({ success: true, data: doc });
});
const mongoose = require('mongoose');
const Goods = require('../../models/OrderFlow/Goods');
const MaterialIssue = require('../../models/OrderFlow/MaterialIssue');
const Product = require('../../models/OrderFlow/Product');
const JobWorkOut = require('../../models/OrderFlow/JobWorkOut');
const Uom = require('../../models/OrderFlow/Uom'); // apni UOM model file ka path check karein

const Counter =
  mongoose.models.GoodsCounter ||
  mongoose.model('GoodsCounter', new mongoose.Schema({ _id: String, seq: Number }));

const fail = (message, status = 400) => Object.assign(new Error(message), { status });

const wrap = (fn) => (req, res) =>
  fn(req, res).catch((e) =>
    res.status(e.status || 400).json({ success: false, message: e.message })
  );

const clean = (name) => String(name || '').trim();

// Issue slip items ko naam ke hisaab se jodo
function issuedByName(issue) {
  const totals = {};
  for (const item of issue.items || []) {
    const name = clean(item.itemName);
    totals[name] = (totals[name] || 0) + Number(item.qty || 0);
  }
  return totals;
}

// Doosri Goods entries mein use hui quantity (Cancelled ignore)
async function usedByMaterial(issueIds, excludeId) {
  const filter = { materialIssue: { $in: issueIds }, status: { $ne: 'Cancelled' } };
  if (excludeId) filter._id = { $ne: excludeId };

  const used = {};
  for (const doc of await Goods.find(filter).lean()) {
    for (const item of doc.items) {
      const key = `${doc.materialIssue}_${clean(item.material)}`;
      used[key] = (used[key] || 0) + Number(item.usedQty || 0);
    }
  }
  return used;
}

// Product Master wali unit hi Goods mein save ho
async function setUom(doc) {
  const product = await Product.findById(doc.product).lean();
  if (!product) throw fail('Product not found');

  const unit = clean(product.uom);
  const safe = unit.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const filter = /^[a-f\d]{24}$/i.test(unit)
    ? { _id: unit }
    : { name: new RegExp(`^${safe}$`, 'i') };

  const uom = await Uom.findOne(filter).lean();
  if (!uom) throw fail(`Unit "${unit}" of ${product.name} is not in UOM Master`);
  doc.uom = uom._id;
}

// Product maujood ho aur uski category Goods type se match kare
async function checkProduct(data) {
  const product = await Product.findById(data.product).lean();
  if (!product) throw fail('Product not found');
  if (product.category !== data.type) throw fail(`Select a ${data.type} product`);
}

async function checkItems(data, excludeId) {
  await checkProduct(data);

  const issue = await MaterialIssue.findById(data.materialIssue).lean();
  if (!issue) throw fail('Material Issue Slip not found', 404);
  if (issue.status !== 'Confirmed') throw fail('Material Issue Slip is not confirmed');
  if (!Array.isArray(data.items) || !data.items.length) {
    throw fail('Enter used quantity for at least one raw material');
  }

  const issued = issuedByName(issue);
  const used = await usedByMaterial([issue._id], excludeId);
  const seen = new Set();

  for (const item of data.items) {
    const material = clean(item.material);
    if (seen.has(material)) throw fail('Same raw material is entered twice');
    seen.add(material);

    const available = (issued[material] || 0) - (used[`${issue._id}_${material}`] || 0);
    const qty = Number(item.usedQty);

    if (!(qty > 0)) throw fail('Used quantity must be more than 0');
    if (qty > available + 1e-6) {
      throw fail(`Only ${Math.max(available, 0)} quantity is available for ${material}`);
    }
  }
}

const FIELDS = ['date', 'materialIssue', 'type', 'product', 'quantity', 'uom', 'items'];
const pick = (body) =>
  Object.fromEntries(FIELDS.filter((f) => f in body).map((f) => [f, body[f]]));

exports.issueList = wrap(async (req, res) => {
  const issues = await MaterialIssue.find({ status: 'Confirmed' })
    .sort({ createdAt: -1 })
    .lean();
  const used = await usedByMaterial(issues.map((i) => i._id), req.query.exclude);

  const data = issues.map((issue) => ({
    ...issue,
    issueNo: issue.docNo,
    items: Object.entries(issuedByName(issue)).map(([name, qty]) => ({
      material: name,
      issuedQty: qty,
      usedQty: used[`${issue._id}_${name}`] || 0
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
      .populate('materialIssue product')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Goods.countDocuments(filter)
  ]);

  // Kaunsi Goods kisi Job Work challan mein use ho chuki hai
  const challans = await JobWorkOut.find({
    status: { $ne: 'Cancelled' },
    'items.goods': { $in: data.map((d) => d._id) }
  }).lean();
  const linked = new Set(challans.flatMap((c) => c.items.map((i) => String(i.goods))));

  res.json({
    success: true,
    data: data.map((d) => ({ ...d.toObject(), linked: linked.has(String(d._id)) })),
    total
  });
});

exports.create = wrap(async (req, res) => {
  const data = pick(req.body);
  const doc = new Goods({ ...data, goodsNo: 'TEMP', createdBy: req.user?._id });
  await setUom(doc);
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
  await setUom(doc);
  await doc.validate();
  await checkItems(doc.toObject(), doc._id);
  await doc.save();
  res.json({ success: true, data: doc });
});

exports.post = wrap(async (req, res) => {
  const doc = await Goods.findById(req.params.id);
  if (!doc) throw fail('Goods entry not found', 404);
  if (doc.status !== 'Draft') throw fail('Only Draft entry can be posted', 409);

  await setUom(doc);
  await checkItems(doc.toObject(), doc._id);
  doc.set({ status: 'Posted', updatedBy: req.user?._id });
  await doc.save();
  res.json({ success: true, data: doc });
});

exports.cancel = wrap(async (req, res) => {
  const doc = await Goods.findById(req.params.id);
  if (!doc) throw fail('Goods entry not found', 404);
  if (doc.status === 'Cancelled') throw fail('Entry is already cancelled', 409);

  const challan = await JobWorkOut.findOne({
    status: { $ne: 'Cancelled' },
    'items.goods': doc._id
  }).lean();
  if (challan) throw fail(`Used in ${challan.challanNo}, cannot cancel`, 409);

  doc.set({ status: 'Cancelled', updatedBy: req.user?._id });
  await doc.save();
  res.json({ success: true, data: doc });
});
const mongoose = require('mongoose');
const MaterialIn = require('../../models/OrderFlow/MaterialIn');
const JobWorkOut = require('../../models/OrderFlow/JobWorkOut');
const Goods = require('../../models/OrderFlow/Goods'); // direct import
const Supplier = require('../../models/OrderFlow/Supplier');
const ProcessType = require('../../models/OrderFlow/ProcessType');

const Counter =
  mongoose.models.MinCounter ||
  mongoose.model('MinCounter', new mongoose.Schema({ _id: String, seq: Number }));

const fail = (message, status = 400) => Object.assign(new Error(message), { status });
const wrap = (fn) => (req, res) =>
  fn(req, res).catch((e) =>
    res.status(e.status || 400).json({ success: false, message: e.message })
  );

async function doneQty(challanId) {
  const map = {};
  for (const doc of await MaterialIn.find({ jobWorkOut: challanId, status: 'Posted' }).lean()) {
    for (const i of doc.items) {
      const m = (map[i.goods] ||= { received: 0, short: 0 });
      m.received += i.receivedQty;
      m.short += i.shortQty;
    }
  }
  return map;
}

const pendingOf = (sent, m) => +(sent - (m?.received || 0) - (m?.short || 0)).toFixed(3);

async function checkData(data) {
  const challan = await JobWorkOut.findById(data.jobWorkOut).lean();
  if (!challan || challan.status !== 'Posted') throw fail('Select a posted Job Work Out challan');
  if (!data.date || new Date(data.date) < new Date(new Date(challan.date).toDateString())) {
    throw fail('Inward date cannot be before challan date');
  }
  if (!Array.isArray(data.items) || !data.items.length) throw fail('Add at least one item');

  const done = await doneQty(challan._id);
  const seen = new Set();
  for (const item of data.items) {
    const id = String(item.goods);
    const line = challan.items.find((c) => String(c.goods) === id);
    if (!line) throw fail('Item is not part of this challan');
    if (seen.has(id)) throw fail('Same item is added twice');
    seen.add(id);

    const [received, rejected, damaged, short] = ['receivedQty', 'rejectedQty', 'damagedQty', 'shortQty']
      .map((f) => Number(item[f] || 0));
    if (![received, rejected, damaged, short].every((n) => n >= 0)) throw fail('Quantity cannot be negative');
    if (!(received + short > 0)) throw fail('Enter received or short quantity');
    if (rejected + damaged > received + 1e-6) throw fail('Rejected + damaged cannot exceed received');
    const pending = pendingOf(line.qty, done[id]);
    if (received + short > pending + 1e-6) throw fail(`Only ${pending} is pending`);
  }
}

const FIELDS = ['date', 'jobWorkOut', 'items', 'remarks'];
const pick = (body) =>
  Object.fromEntries(FIELDS.filter((f) => f in body).map((f) => [f, body[f]]));

async function findDoc(id, status) {
  const doc = await MaterialIn.findById(id);
  if (!doc) throw fail('Material In not found', 404);
  if (status && doc.status !== status) throw fail(`Only ${status} entry is allowed`, 409);
  return doc;
}

const busy = new Set();

exports.pendingChallans = wrap(async (req, res) => {
  const challans = await JobWorkOut.find({ status: 'Posted' })
    .populate('jobWorker')
    .populate({ path: 'processType', model: ProcessType })
    .populate({ path: 'items.goods', model: Goods, populate: { path: 'product uom' } })
    .lean();

  const data = [];
  for (const c of challans) {
    const done = await doneQty(c._id);
    const items = c.items.filter((i) => i.goods).map((i) => ({
      goods: i.goods,
      sentQty: i.qty,
      receivedQty: done[i.goods._id]?.received || 0,
      shortQty: done[i.goods._id]?.short || 0,
      pendingQty: pendingOf(i.qty, done[i.goods._id])
    }));
    if (items.some((i) => i.pendingQty > 0)) data.push({ ...c, items });
  }
  res.json({ success: true, data });
});

exports.list = wrap(async (req, res) => {
  const { status, search, jobWorkOut, from, to } = req.query;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const filter = {};
  if (status) filter.status = String(status);
  if (jobWorkOut) filter.jobWorkOut = String(jobWorkOut);
  if (from || to) {
    filter.date = {};
    if (from) filter.date.$gte = new Date(from);
    if (to) filter.date.$lte = new Date(to);
  }
  if (search) {
    const safe = String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.inwardNo = new RegExp(safe, 'i');
  }

  const [data, total] = await Promise.all([
    MaterialIn.find(filter)
      .populate({
        path: 'jobWorkOut',
        populate: [
          { path: 'jobWorker' },
          { path: 'processType', model: ProcessType }
        ]
      })
      .populate({ path: 'items.goods', model: Goods, populate: { path: 'product uom' } })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    MaterialIn.countDocuments(filter)
  ]);

  // Kis Material In ka Convert to FG ban chuka hai
  const ConvertToFG = require('../../models/OrderFlow/ConvertToFG');
  const converts = await ConvertToFG.find({
    status: { $ne: 'Cancelled' },
    materialIn: { $in: data.map((d) => d._id) }
  }).lean();
  const linked = new Set(converts.map((c) => String(c.materialIn)));

  res.json({
    success: true,
    data: data.map((d) => ({ ...d.toObject(), linked: linked.has(String(d._id)) })),
    total
  });
});

exports.create = wrap(async (req, res) => {
  const data = pick(req.body);
  await checkData(data);
  const counter = await Counter.findByIdAndUpdate('min', { $inc: { seq: 1 } }, { new: true, upsert: true });
  const doc = await MaterialIn.create({
    ...data,
    inwardNo: `MIN-${String(counter.seq).padStart(4, '0')}`,
    createdBy: req.user?._id,
    history: [{ action: 'Created', by: req.user?._id }]
  });
  res.status(201).json({ success: true, data: doc });
});

exports.update = wrap(async (req, res) => {
  const doc = await findDoc(req.params.id, 'Draft');
  const before = doc.toObject();
  delete before.history;
  doc.set({ ...pick(req.body), updatedBy: req.user?._id });
  await checkData(doc.toObject());
  doc.history.push({ action: 'Edited', by: req.user?._id, data: before });
  await doc.save();
  res.json({ success: true, data: doc });
});

exports.post = wrap(async (req, res) => {
  const first = await findDoc(req.params.id, 'Draft');
  const key = String(first.jobWorkOut);
  if (busy.has(key)) throw fail('Another posting is in progress, try again', 409);
  busy.add(key);
  try {
    const doc = await findDoc(req.params.id, 'Draft');
    await checkData(doc.toObject());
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
  const ConvertToFG = require('../../models/OrderFlow/ConvertToFG');
  if (await ConvertToFG.exists({ materialIn: doc._id, status: { $ne: 'Cancelled' } })) {
    throw fail('Cancel its Convert to FG entry first', 409);
  }
  doc.status = 'Cancelled';
  doc.history.push({ action: 'Cancelled', by: req.user?._id });
  await doc.save();
  res.json({ success: true, data: doc });
});
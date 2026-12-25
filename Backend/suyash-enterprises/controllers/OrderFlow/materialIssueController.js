const MaterialIssue = require('../../models/OrderFlow/MaterialIssue');
const MaterialRequisition = require('../../models/OrderFlow/MaterialRequisition');
const { stockList } = require('./materialRequisitionController');

const NEXT = { Draft: ['Confirmed', 'Cancelled'], Confirmed: ['Cancelled'] };
const OPEN = ['Approved', 'Partly Issued'];
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const round = (n) => Math.round(n * 1000) / 1000;
const fail = (message) => { throw new Error(message); };
const wrap = (fn) => (req, res) =>
  fn(req, res).catch((e) =>
    res.status(400).json({ success: false, message: e.code === 11000 ? 'Slip number already used, please save again' : e.message })
  );


let queue = Promise.resolve();
const locked = (fn) => (req, res) => {
  const run = queue.then(() => fn(req, res));
  queue = run.catch(() => {});
  return run;
};

// Quantity already issued against a requisition, by material
const issuedMap = async (sourceId) => {
  const rows = await MaterialIssue.aggregate([
    { $match: { sourceId, status: 'Confirmed' } },
    { $unwind: '$items' },
    { $group: { _id: '$items.itemName', qty: { $sum: '$items.qty' } } }
  ]);
  return new Map(rows.map((r) => [r._id, r.qty]));
};

// Keeps the requisition status in step with its confirmed slips
const syncRequisition = async (sourceId) => {
  const reqn = await MaterialRequisition.findById(sourceId);
  if (!reqn || ![...OPEN, 'Issued'].includes(reqn.status)) return;
  const issued = await issuedMap(reqn._id);
  const full = reqn.items.every((i) => round(i.qty - (issued.get(i.itemName) || 0)) <= 0);
  const status = full ? 'Issued' : issued.size ? 'Partly Issued' : 'Approved';
  if (status !== reqn.status) {
    reqn.status = status;
    await reqn.save();
  }
};

// Each material with its balance to issue and current stock
const linesFor = async (reqn, stock) => {
  const issued = await issuedMap(reqn._id);
  return reqn.items.map((i) => ({
    itemName: i.itemName,
    requested: i.qty,
    balance: round(i.qty - (issued.get(i.itemName) || 0)),
    available: stock.get(i.itemName) || 0
  }));
};
const stockMap = async () => new Map((await stockList()).map((s) => [s.itemName, s.available]));

const check = async (sourceId, items, confirm) => {
  const reqn = await MaterialRequisition.findById(sourceId);
  if (!reqn || !OPEN.includes(reqn.status)) fail('Select an Approved or Partly Issued requisition');
  if (!items.length) fail('Add at least one raw material');
  if (new Set(items.map((i) => i.itemName)).size !== items.length) fail('The same material is added twice');
  const lines = await linesFor(reqn, await stockMap());
  items.forEach((i) => {
    const line = lines.find((l) => l.itemName === i.itemName) || fail(`${i.itemName} is not in ${reqn.docNo}`);
    if (!(i.qty > 0)) fail(`Enter a quantity for ${i.itemName}`);
    if (i.qty > line.balance) fail(`${i.itemName}: only ${line.balance} left to issue`);
    if (confirm && i.qty > line.available) fail(`${i.itemName}: only ${line.available} in stock`);
  });
  return reqn;
};

const build = async (body) => {
  const items = (body.items || []).map((i) => ({ itemName: i.itemName, qty: Number(i.qty) }));
  const status = body.status === 'Confirmed' ? 'Confirmed' : 'Draft';
  const reqn = await check(body.sourceId, items, status === 'Confirmed');
  return {
    date: body.date, issuedTo: body.issuedTo, remarks: body.remarks, items, status,
    sourceId: reqn._id, sourceNo: reqn.docNo, salesOrderNo: reqn.salesOrderNo
  };
};

const nextNo = async () => {
  const last = await MaterialIssue.findOne().sort({ createdAt: -1 }).select('docNo').lean();
  const n = last ? parseInt(last.docNo.split('-')[1], 10) : 0;
  return `MIS-${String(n + 1).padStart(4, '0')}`;
};
const findDoc = async (id) => (await MaterialIssue.findById(id)) || fail('Issue slip not found');

exports.lookups = wrap(async (req, res) => {
  // Also corrects requisitions that were issued before their status was updated automatically
  const open = await MaterialRequisition.find({ status: { $in: OPEN } }).select('_id').lean();
  for (const r of open) await syncRequisition(r._id);
  const [docs, stock] = await Promise.all([
    MaterialRequisition.find({ status: { $in: OPEN } }).sort({ createdAt: -1 }),
    stockMap()
  ]);
  const requisitions = await Promise.all(docs.map(async (d) => ({
    _id: d._id, docNo: d.docNo, salesOrderNo: d.salesOrderNo, items: await linesFor(d, stock)
  })));
  res.json({ success: true, requisitions });
});

exports.list = wrap(async (req, res) => {
  const requested = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const search = escapeRegex(String(req.query.search || '').trim());
  const filter = {};
  if (req.query.status) filter.status = String(req.query.status);
  if (search) {
    const rx = new RegExp(search, 'i');
    filter.$or = [{ docNo: rx }, { sourceNo: rx }, { salesOrderNo: rx }, { issuedTo: rx }, { 'items.itemName': rx }];
  }
  const total = await MaterialIssue.countDocuments(filter);
  const totalPages = Math.ceil(total / limit) || 1;
  const page = Math.min(requested, totalPages);
  const data = await MaterialIssue.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean();
  res.json({ success: true, data, page, limit, total, totalPages });
});

exports.create = wrap(locked(async (req, res) => {
  const data = await build(req.body);
  const doc = await MaterialIssue.create({ ...data, docNo: await nextNo(), createdBy: req.user?._id });
  await syncRequisition(doc.sourceId);
  res.status(201).json({ success: true, data: doc });
}));

exports.update = wrap(locked(async (req, res) => {
  const doc = await findDoc(req.params.id);
  if (doc.status !== 'Draft') fail('Only a draft slip can be edited');
  doc.set({ ...(await build(req.body)), updatedBy: req.user?._id });
  await doc.save();
  await syncRequisition(doc.sourceId);
  res.json({ success: true, data: doc });
}));

exports.updateStatus = wrap(locked(async (req, res) => {
  const doc = await findDoc(req.params.id);
  const { status } = req.body;
  if (!NEXT[doc.status]?.includes(status)) fail(`Cannot change ${doc.status} to ${status}`);
  if (status === 'Confirmed') await check(doc.sourceId, doc.items, true);
  doc.set({ status, updatedBy: req.user?._id });
  await doc.save();
  await syncRequisition(doc.sourceId);
  res.json({ success: true, data: doc });
}));

exports.remove = wrap(async (req, res) => {
  const doc = await findDoc(req.params.id);
  if (doc.status === 'Confirmed') fail('Cancel the slip before deleting it');
  await doc.deleteOne();
  res.json({ success: true });
});
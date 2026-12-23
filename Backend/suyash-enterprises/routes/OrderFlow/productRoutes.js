const router = require('express').Router();
const Product = require('../../models/OrderFlow/Product');

const wrap = (fn) => (req, res) => fn(req, res).catch((e) =>
  res.status(400).json({ message: e.code === 11000 ? 'Product code already exists' : e.message }));

router.get('/', wrap(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const q = String(req.query.search || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const filter = q ? { $or: [{ code: new RegExp(q, 'i') }, { name: new RegExp(q, 'i') }] } : {};
  if (req.query.category) filter.category = req.query.category;
  const [rows, total] = await Promise.all([
    Product.find(filter).sort({ createdAt: -1 }).skip((page - 1) * 10).limit(10),
    Product.countDocuments(filter),
  ]);
  res.json({ rows, total });
}));

router.post('/', wrap(async (req, res) => res.status(201).json(await Product.create(req.body))));

router.put('/:id', wrap(async (req, res) => {
  const doc = await Product.findById(req.params.id);
  if (!doc) return res.status(404).json({ message: 'Product not found' });
  const { _id, ...data } = req.body;
  doc.set(data);
  res.json(await doc.save());
}));

module.exports = router;
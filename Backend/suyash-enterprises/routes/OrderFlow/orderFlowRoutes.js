// Backend/suyash-enterprises/routes/OrderFlow/orderFlowRoutes.js
const express = require('express');
const router = express.Router();
const master = require('../../controllers/OrderFlow/masterController');
const bom = master.bom;
const Product = require('../../models/OrderFlow/Product');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const wrap = (fn) => (req, res) =>
  fn(req, res).catch((e) =>
    res.status(400).json({
      success: false,
      message: e.code === 11000 ? 'Product code already exists' : e.message
    })
  );

// ===== UOM =====
router.get('/uom', master.uom.list);
router.post('/uom', master.uom.create);
router.put('/uom/:id', master.uom.update);
router.delete('/uom/:id', master.uom.remove);

// ===== Supplier =====
router.get('/supplier', master.supplier.list);
router.post('/supplier', master.supplier.create);
router.put('/supplier/:id', master.supplier.update);
router.delete('/supplier/:id', master.supplier.remove);

// ===== Customer =====
router.get('/customer', master.customer.list);
router.post('/customer', master.customer.create);
router.put('/customer/:id', master.customer.update);
router.delete('/customer/:id', master.customer.remove);

// ===== Warehouse =====
router.get('/warehouse', master.warehouse.list);
router.post('/warehouse', master.warehouse.create);
router.put('/warehouse/:id', master.warehouse.update);
router.delete('/warehouse/:id', master.warehouse.remove);

// ===== Tax Config =====
router.get('/tax-config', master.taxConfig.list);
router.post('/tax-config', master.taxConfig.create);
router.put('/tax-config/:id', master.taxConfig.update);
router.delete('/tax-config/:id', master.taxConfig.remove);

// ===== Raw Material =====
router.get('/raw-material', master.rawMaterial.list);
router.post('/raw-material', master.rawMaterial.create);
router.put('/raw-material/:id', master.rawMaterial.update);
router.delete('/raw-material/:id', master.rawMaterial.remove);

// ===== Product =====
// The response has both formats: { data, pagination } and { rows, total }
router.get('/product', wrap(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 500);
  const search = escapeRegex(String(req.query.search || '').trim());
  const filter = search
    ? { $or: [{ code: new RegExp(search, 'i') }, { name: new RegExp(search, 'i') }] }
    : {};
  if (req.query.category) filter.category = String(req.query.category);

  const [rows, total] = await Promise.all([
    Product.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit),
    Product.countDocuments(filter)
  ]);
  res.json({
    success: true,
    data: rows,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
    rows,
    total
  });
}));

router.post('/product', wrap(async (req, res) => {
  const doc = await Product.create(req.body);
  res.status(201).json({ ...doc.toObject(), success: true, data: doc });
}));

router.put('/product/:id', wrap(async (req, res) => {
  const doc = await Product.findById(req.params.id);
  if (!doc) return res.status(404).json({ message: 'Product not found' });
  const { _id, ...data } = req.body;
  doc.set(data);
  await doc.save();
  res.json({ ...doc.toObject(), success: true, data: doc });
}));

router.delete('/product/:id', master.product.remove);

// ===== BOM =====
router.get('/bom', bom.list);
router.post('/bom', bom.create);
router.put('/bom/:id', bom.update);
router.delete('/bom/:id', bom.remove);

// ===== Process Type =====
router.get('/process-type', master.processType.list);
router.post('/process-type', master.processType.create);
router.put('/process-type/:id', master.processType.update);
router.delete('/process-type/:id', master.processType.remove);

module.exports = router;
const express = require('express');
const router = express.Router();

const master = require('../../controllers/OrderFlow/masterController');
const salesOrder = require('../../controllers/OrderFlow/salesOrderController');
const requisition = require('../../controllers/OrderFlow/purchaseController');
const purchaseOrder = require('../../controllers/OrderFlow/purchaseOrderController');
const rmReceipt = require('../../controllers/OrderFlow/rmReceiptController');
const materialRequisition = require('../../controllers/OrderFlow/materialRequisitionController');
const materialIssue = require('../../controllers/OrderFlow/materialIssueController');
const goods = require('../../controllers/OrderFlow/goodsController');
const jwo = require('../../controllers/OrderFlow/jobWorkController');
const min = require('../../controllers/OrderFlow/materialInController');
const fg = require('../../controllers/OrderFlow/convertToFGController');
const salesInvoice = require('../../controllers/OrderFlow/invoiceController');
const stock = require('../../controllers/OrderFlow/stockController');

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

// list, create, update, delete
const crud = (path, controller) => {
  router.get(`/${path}`, controller.list);
  router.post(`/${path}`, controller.create);
  router.put(`/${path}/:id`, controller.update);
  router.delete(`/${path}/:id`, controller.remove);
};

crud('uom', master.uom);
crud('supplier', master.supplier);
crud('customer', master.customer);
crud('warehouse', master.warehouse);
crud('raw-material', master.rawMaterial);
crud('bom', bom);
crud('process-type', master.processType);

// ===== Tax / Invoice Configuration =====
crud('tax-config', master.taxConfig);
crud('invoice-series', master.invoiceSeries);

// ===== Product =====
router.get('/product', wrap(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 500);
  const search = escapeRegex(String(req.query.search || '').trim());

  const filter = {};
  if (search) {
    const regex = new RegExp(search, 'i');
    // Category is saved as FG / SFG, so match the words shown on screen too
    const categories = Object.entries({ FG: 'Finished Good', SFG: 'Semi Finished Good' })
      .filter(([key, label]) => regex.test(key) || regex.test(label))
      .map(([key]) => key);
    filter.$or = [{ code: regex }, { name: regex }, { category: { $in: categories } }];
  }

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

// ===== Sales Order =====
router.get('/tx/sales-order/lookups', salesOrder.lookups);
router.get('/tx/sales-order', salesOrder.list);
router.get('/tx/sales-order/:id/linked', salesOrder.linked);
router.post('/tx/sales-order', salesOrder.create);
router.put('/tx/sales-order/:id', salesOrder.update);
router.patch('/tx/sales-order/:id/status', salesOrder.updateStatus);
router.delete('/tx/sales-order/:id', salesOrder.remove);

// ===== Purchase Requisition =====
router.get('/tx/purchase-requisition/lookups', requisition.lookups);
router.get('/tx/purchase-requisition', requisition.list);
router.post('/tx/purchase-requisition', requisition.create);
router.put('/tx/purchase-requisition/:id', requisition.update);
router.patch('/tx/purchase-requisition/:id/status', requisition.updateStatus);
router.delete('/tx/purchase-requisition/:id', requisition.remove);

// ===== Purchase Order =====
router.get('/tx/purchase-order/lookups', purchaseOrder.lookups);
router.get('/tx/purchase-order', purchaseOrder.list);
router.post('/tx/purchase-order', purchaseOrder.create);
router.put('/tx/purchase-order/:id', purchaseOrder.update);
router.patch('/tx/purchase-order/:id/status', purchaseOrder.updateStatus);
router.delete('/tx/purchase-order/:id', purchaseOrder.remove);

// ===== Raw Material Receipt =====
router.get('/tx/rm-receipt/lookups', rmReceipt.lookups);
router.get('/tx/rm-receipt', rmReceipt.list);
router.post('/tx/rm-receipt', rmReceipt.create);
router.put('/tx/rm-receipt/:id', rmReceipt.update);
router.patch('/tx/rm-receipt/:id/status', rmReceipt.updateStatus);
router.delete('/tx/rm-receipt/:id', rmReceipt.remove);

// ===== Material Requisition =====
router.get('/tx/material-requisition/lookups', materialRequisition.lookups);
router.get('/tx/material-requisition', materialRequisition.list);
router.post('/tx/material-requisition', materialRequisition.create);
router.put('/tx/material-requisition/:id', materialRequisition.update);
router.patch('/tx/material-requisition/:id/status', materialRequisition.updateStatus);
router.delete('/tx/material-requisition/:id', materialRequisition.remove);

// ===== Material Issue Slip =====
router.get('/tx/material-issue/lookups', materialIssue.lookups);
router.get('/tx/material-issue', materialIssue.list);
router.post('/tx/material-issue', materialIssue.create);
router.put('/tx/material-issue/:id', materialIssue.update);
router.patch('/tx/material-issue/:id/status', materialIssue.updateStatus);
router.delete('/tx/material-issue/:id', materialIssue.remove);

// ===== Goods =====
router.get('/goods/material-issues', goods.issueList);
router.get('/goods', goods.list);
router.post('/goods', goods.create);
router.put('/goods/:id', goods.update);
router.patch('/goods/:id/post', goods.post);
router.patch('/goods/:id/cancel', goods.cancel);

// ===== Job Work Out =====
router.get('/job-work-out/sfg', jwo.sfgList);
router.get('/job-work-out', jwo.list);
router.post('/job-work-out', jwo.create);
router.put('/job-work-out/:id', jwo.update);
router.patch('/job-work-out/:id/cancel', jwo.cancel);
router.patch('/job-work-out/:id/post', jwo.post);

// ===== Material In =====
router.get('/material-in/pending-challans', min.pendingChallans);
router.get('/material-in', min.list);
router.post('/material-in', min.create);
router.put('/material-in/:id', min.update);
router.patch('/material-in/:id/post', min.post);
router.patch('/material-in/:id/cancel', min.cancel);

// ===== Convert to FG =====
router.get('/convert-to-fg/eligible', fg.eligible);
router.get('/convert-to-fg', fg.list);
router.post('/convert-to-fg', fg.create);
router.put('/convert-to-fg/:id', fg.update);
router.patch('/convert-to-fg/:id/post', fg.post);
router.patch('/convert-to-fg/:id/cancel', fg.cancel);

// ===== Sales Invoice =====
router.get('/tx/sales-invoice/lookups', salesInvoice.lookups);
router.get('/tx/sales-invoice', salesInvoice.list);
router.post('/tx/sales-invoice', salesInvoice.create);
router.put('/tx/sales-invoice/:id', salesInvoice.update);
router.patch('/tx/sales-invoice/:id/post', salesInvoice.post);
router.patch('/tx/sales-invoice/:id/cancel', salesInvoice.cancel);

// ===== Stock =====
router.get('/stock/raw-material', stock.rawMaterial);
router.get('/stock/sfg', stock.sfg);
router.get('/stock/fg', stock.fg);

module.exports = router;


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
router.get('/product', wrap(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 500);
  const search = escapeRegex(String(req.query.search || '').trim());

  const filter = search
    ? {
        $or: [
          { code: new RegExp(search, 'i') },
          { name: new RegExp(search, 'i') }
        ]
      }
    : {};

  if (req.query.category) {
    filter.category = String(req.query.category);
  }

  const [rows, total] = await Promise.all([
    Product.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Product.countDocuments(filter)
  ]);

  res.json({
    success: true,
    data: rows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1
    },
    rows,
    total
  });
}));

router.post('/product', wrap(async (req, res) => {
  const doc = await Product.create(req.body);
  res.status(201).json({
    ...doc.toObject(),
    success: true,
    data: doc
  });
}));

router.put('/product/:id', wrap(async (req, res) => {
  const doc = await Product.findById(req.params.id);

  if (!doc) {
    return res.status(404).json({ message: 'Product not found' });
  }

  const { _id, ...data } = req.body;
  doc.set(data);
  await doc.save();

  res.json({
    ...doc.toObject(),
    success: true,
    data: doc
  });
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

module.exports = router;









// // Backend/suyash-enterprises/routes/OrderFlow/orderFlowRoutes.js
// const express = require('express');
// const router = express.Router();
// const master = require('../../controllers/OrderFlow/masterController');
// const salesOrder = require('../../controllers/OrderFlow/salesOrderController');
// const requisition = require('../../controllers/OrderFlow/purchaseController');
// const purchaseOrder = require('../../controllers/OrderFlow/purchaseOrderController');
// const rmReceipt = require('../../controllers/OrderFlow/rmReceiptController');
// const materialRequisition = require('../../controllers/OrderFlow/materialRequisitionController');
// const materialIssue = require('../../controllers/OrderFlow/materialIssueController');
// const bom = master.bom;
// const Product = require('../../models/OrderFlow/Product');

// const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// const wrap = (fn) => (req, res) =>
//   fn(req, res).catch((e) =>
//     res.status(400).json({
//       success: false,
//       message: e.code === 11000 ? 'Product code already exists' : e.message
//     })
//   );

// // ===== UOM =====
// router.get('/uom', master.uom.list);
// router.post('/uom', master.uom.create);
// router.put('/uom/:id', master.uom.update);
// router.delete('/uom/:id', master.uom.remove);

// // ===== Supplier =====
// router.get('/supplier', master.supplier.list);
// router.post('/supplier', master.supplier.create);
// router.put('/supplier/:id', master.supplier.update);
// router.delete('/supplier/:id', master.supplier.remove);

// // ===== Customer =====
// router.get('/customer', master.customer.list);
// router.post('/customer', master.customer.create);
// router.put('/customer/:id', master.customer.update);
// router.delete('/customer/:id', master.customer.remove);

// // ===== Warehouse =====
// router.get('/warehouse', master.warehouse.list);
// router.post('/warehouse', master.warehouse.create);
// router.put('/warehouse/:id', master.warehouse.update);
// router.delete('/warehouse/:id', master.warehouse.remove);

// // ===== Tax Config =====
// router.get('/tax-config', master.taxConfig.list);
// router.post('/tax-config', master.taxConfig.create);
// router.put('/tax-config/:id', master.taxConfig.update);
// router.delete('/tax-config/:id', master.taxConfig.remove);

// // ===== Raw Material =====
// router.get('/raw-material', master.rawMaterial.list);
// router.post('/raw-material', master.rawMaterial.create);
// router.put('/raw-material/:id', master.rawMaterial.update);
// router.delete('/raw-material/:id', master.rawMaterial.remove);

// // ===== Product =====
// // The response has both formats: { data, pagination } and { rows, total }
// router.get('/product', wrap(async (req, res) => {
//   const page = Math.max(1, parseInt(req.query.page, 10) || 1);
//   const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 500);
//   const search = escapeRegex(String(req.query.search || '').trim());
//   const filter = search
//     ? { $or: [{ code: new RegExp(search, 'i') }, { name: new RegExp(search, 'i') }] }
//     : {};
//   if (req.query.category) filter.category = String(req.query.category);

//   const [rows, total] = await Promise.all([
//     Product.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit),
//     Product.countDocuments(filter)
//   ]);
//   res.json({
//     success: true,
//     data: rows,
//     pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
//     rows,
//     total
//   });
// }));

// router.post('/product', wrap(async (req, res) => {
//   const doc = await Product.create(req.body);
//   res.status(201).json({ ...doc.toObject(), success: true, data: doc });
// }));

// router.put('/product/:id', wrap(async (req, res) => {
//   const doc = await Product.findById(req.params.id);
//   if (!doc) return res.status(404).json({ message: 'Product not found' });
//   const { _id, ...data } = req.body;
//   doc.set(data);
//   await doc.save();
//   res.json({ ...doc.toObject(), success: true, data: doc });
// }));

// router.delete('/product/:id', master.product.remove);

// // ===== BOM =====
// router.get('/bom', bom.list);
// router.post('/bom', bom.create);
// router.put('/bom/:id', bom.update);
// router.delete('/bom/:id', bom.remove);

// // ===== Process Type =====
// router.get('/process-type', master.processType.list);
// router.post('/process-type', master.processType.create);
// router.put('/process-type/:id', master.processType.update);
// router.delete('/process-type/:id', master.processType.remove);

// // ===== Sales Order =====
// router.get('/tx/sales-order/lookups', salesOrder.lookups);
// router.get('/tx/sales-order', salesOrder.list);
// router.get('/tx/sales-order/:id/linked', salesOrder.linked);
// router.post('/tx/sales-order', salesOrder.create);
// router.put('/tx/sales-order/:id', salesOrder.update);
// router.patch('/tx/sales-order/:id/status', salesOrder.updateStatus);
// router.delete('/tx/sales-order/:id', salesOrder.remove);

// // ===== Purchase Requisition =====
// router.get('/tx/purchase-requisition/lookups', requisition.lookups);
// router.get('/tx/purchase-requisition', requisition.list);
// router.post('/tx/purchase-requisition', requisition.create);
// router.put('/tx/purchase-requisition/:id', requisition.update);
// router.patch('/tx/purchase-requisition/:id/status', requisition.updateStatus);
// router.delete('/tx/purchase-requisition/:id', requisition.remove);

// // ===== Purchase Order =====
// router.get('/tx/purchase-order/lookups', purchaseOrder.lookups);
// router.get('/tx/purchase-order', purchaseOrder.list);
// router.post('/tx/purchase-order', purchaseOrder.create);
// router.put('/tx/purchase-order/:id', purchaseOrder.update);
// router.patch('/tx/purchase-order/:id/status', purchaseOrder.updateStatus);
// router.delete('/tx/purchase-order/:id', purchaseOrder.remove);

// // ===== Raw Material Receipt =====
// router.get('/tx/rm-receipt/lookups', rmReceipt.lookups);
// router.get('/tx/rm-receipt', rmReceipt.list);
// router.post('/tx/rm-receipt', rmReceipt.create);
// router.put('/tx/rm-receipt/:id', rmReceipt.update);
// router.patch('/tx/rm-receipt/:id/status', rmReceipt.updateStatus);
// router.delete('/tx/rm-receipt/:id', rmReceipt.remove);

// // ===== Material Requisition =====
// router.get('/tx/material-requisition/lookups', materialRequisition.lookups);
// router.get('/tx/material-requisition', materialRequisition.list);
// router.post('/tx/material-requisition', materialRequisition.create);
// router.put('/tx/material-requisition/:id', materialRequisition.update);
// router.patch('/tx/material-requisition/:id/status', materialRequisition.updateStatus);
// router.delete('/tx/material-requisition/:id', materialRequisition.remove);

// // ===== Material Issue Slip =====
// router.get('/tx/material-issue/lookups', materialIssue.lookups);
// router.get('/tx/material-issue', materialIssue.list);
// router.post('/tx/material-issue', materialIssue.create);
// router.put('/tx/material-issue/:id', materialIssue.update);
// router.patch('/tx/material-issue/:id/status', materialIssue.updateStatus);
// router.delete('/tx/material-issue/:id', materialIssue.remove);

// // ===== Goods =====
// const goods = require('../../controllers/OrderFlow/goodsController');
// router.get('/goods/material-issues', goods.issueList);
// router.get('/goods', goods.list);
// router.post('/goods', goods.create);
// router.put('/goods/:id', goods.update);
// router.patch('/goods/:id/post', goods.post);
// router.patch('/goods/:id/cancel', goods.cancel);

// // ===== Job Work Out =====
// const jwo = require('../../controllers/OrderFlow/jobWorkController');
// router.get('/job-work-out/sfg', jwo.sfgList);
// router.get('/job-work-out', jwo.list);
// router.post('/job-work-out', jwo.create);
// router.put('/job-work-out/:id', jwo.update);
// router.patch('/job-work-out/:id/cancel', jwo.cancel);
// router.patch('/job-work-out/:id/post', jwo.post);

// // ===== Material In =====
// const min = require('../../controllers/OrderFlow/materialInController');
// router.get('/material-in/pending-challans', min.pendingChallans);
// router.get('/material-in', min.list);
// router.post('/material-in', min.create);
// router.put('/material-in/:id', min.update);
// router.patch('/material-in/:id/post', min.post);
// router.patch('/material-in/:id/cancel', min.cancel);

// // ===== Convert to FG =====
// const fg = require('../../controllers/OrderFlow/convertToFGController');
// router.get('/convert-to-fg/eligible', fg.eligible);
// router.get('/convert-to-fg', fg.list);
// router.post('/convert-to-fg', fg.create);
// router.put('/convert-to-fg/:id', fg.update);
// router.patch('/convert-to-fg/:id/post', fg.post);
// router.patch('/convert-to-fg/:id/cancel', fg.cancel);

// module.exports = router;














// // Backend/suyash-enterprises/routes/OrderFlow/orderFlowRoutes.js
// const express = require('express');
// const router = express.Router();
// const master = require('../../controllers/OrderFlow/masterController');
// const salesOrder = require('../../controllers/OrderFlow/salesOrderController');
// const requisition = require('../../controllers/OrderFlow/purchaseController');
// const purchaseOrder = require('../../controllers/OrderFlow/purchaseOrderController');
// const rmReceipt = require('../../controllers/OrderFlow/rmReceiptController');
// const bom = master.bom;
// const Product = require('../../models/OrderFlow/Product');

// const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// const wrap = (fn) => (req, res) =>
//   fn(req, res).catch((e) =>
//     res.status(400).json({
//       success: false,
//       message: e.code === 11000 ? 'Product code already exists' : e.message
//     })
//   );

// // ===== UOM =====
// router.get('/uom', master.uom.list);
// router.post('/uom', master.uom.create);
// router.put('/uom/:id', master.uom.update);
// router.delete('/uom/:id', master.uom.remove);

// // ===== Supplier =====
// router.get('/supplier', master.supplier.list);
// router.post('/supplier', master.supplier.create);
// router.put('/supplier/:id', master.supplier.update);
// router.delete('/supplier/:id', master.supplier.remove);

// // ===== Customer =====
// router.get('/customer', master.customer.list);
// router.post('/customer', master.customer.create);
// router.put('/customer/:id', master.customer.update);
// router.delete('/customer/:id', master.customer.remove);

// // ===== Warehouse =====
// router.get('/warehouse', master.warehouse.list);
// router.post('/warehouse', master.warehouse.create);
// router.put('/warehouse/:id', master.warehouse.update);
// router.delete('/warehouse/:id', master.warehouse.remove);

// // ===== Tax Config =====
// router.get('/tax-config', master.taxConfig.list);
// router.post('/tax-config', master.taxConfig.create);
// router.put('/tax-config/:id', master.taxConfig.update);
// router.delete('/tax-config/:id', master.taxConfig.remove);

// // ===== Raw Material =====
// router.get('/raw-material', master.rawMaterial.list);
// router.post('/raw-material', master.rawMaterial.create);
// router.put('/raw-material/:id', master.rawMaterial.update);
// router.delete('/raw-material/:id', master.rawMaterial.remove);

// // ===== Product =====
// // The response has both formats: { data, pagination } and { rows, total }
// router.get('/product', wrap(async (req, res) => {
//   const page = Math.max(1, parseInt(req.query.page, 10) || 1);
//   const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 500);
//   const search = escapeRegex(String(req.query.search || '').trim());
//   const filter = search
//     ? { $or: [{ code: new RegExp(search, 'i') }, { name: new RegExp(search, 'i') }] }
//     : {};
//   if (req.query.category) filter.category = String(req.query.category);

//   const [rows, total] = await Promise.all([
//     Product.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit),
//     Product.countDocuments(filter)
//   ]);
//   res.json({
//     success: true,
//     data: rows,
//     pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
//     rows,
//     total
//   });
// }));

// router.post('/product', wrap(async (req, res) => {
//   const doc = await Product.create(req.body);
//   res.status(201).json({ ...doc.toObject(), success: true, data: doc });
// }));

// router.put('/product/:id', wrap(async (req, res) => {
//   const doc = await Product.findById(req.params.id);
//   if (!doc) return res.status(404).json({ message: 'Product not found' });
//   const { _id, ...data } = req.body;
//   doc.set(data);
//   await doc.save();
//   res.json({ ...doc.toObject(), success: true, data: doc });
// }));

// router.delete('/product/:id', master.product.remove);

// // ===== BOM =====
// router.get('/bom', bom.list);
// router.post('/bom', bom.create);
// router.put('/bom/:id', bom.update);
// router.delete('/bom/:id', bom.remove);

// // ===== Process Type =====
// router.get('/process-type', master.processType.list);
// router.post('/process-type', master.processType.create);
// router.put('/process-type/:id', master.processType.update);
// router.delete('/process-type/:id', master.processType.remove);

// // ===== Sales Order =====
// router.get('/tx/sales-order/lookups', salesOrder.lookups);
// router.get('/tx/sales-order', salesOrder.list);
// router.post('/tx/sales-order', salesOrder.create);
// router.put('/tx/sales-order/:id', salesOrder.update);
// router.patch('/tx/sales-order/:id/status', salesOrder.updateStatus);
// router.delete('/tx/sales-order/:id', salesOrder.remove);

// // ===== Purchase Requisition =====
// router.get('/tx/purchase-requisition/lookups', requisition.lookups);
// router.get('/tx/purchase-requisition', requisition.list);
// router.post('/tx/purchase-requisition', requisition.create);
// router.put('/tx/purchase-requisition/:id', requisition.update);
// router.patch('/tx/purchase-requisition/:id/status', requisition.updateStatus);
// router.delete('/tx/purchase-requisition/:id', requisition.remove);

// // ===== Purchase Order =====
// router.get('/tx/purchase-order/lookups', purchaseOrder.lookups);
// router.get('/tx/purchase-order', purchaseOrder.list);
// router.post('/tx/purchase-order', purchaseOrder.create);
// router.put('/tx/purchase-order/:id', purchaseOrder.update);
// router.patch('/tx/purchase-order/:id/status', purchaseOrder.updateStatus);
// router.delete('/tx/purchase-order/:id', purchaseOrder.remove);

// // ===== Raw Material Receipt =====
// router.get('/tx/rm-receipt/lookups', rmReceipt.lookups);
// router.get('/tx/rm-receipt', rmReceipt.list);
// router.post('/tx/rm-receipt', rmReceipt.create);
// router.put('/tx/rm-receipt/:id', rmReceipt.update);
// router.patch('/tx/rm-receipt/:id/status', rmReceipt.updateStatus);
// router.delete('/tx/rm-receipt/:id', rmReceipt.remove);

// module.exports = router;

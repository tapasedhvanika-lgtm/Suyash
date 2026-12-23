// Backend/suyash-enterprises/routes/OrderFlow/orderFlowRoutes.js
const express = require('express');
const router = express.Router();
const master = require('../../controllers/OrderFlow/masterController');
const bom = require('../../controllers/OrderFlow/bomController');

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
router.get('/product', master.product.list);
router.post('/product', master.product.create);
router.put('/product/:id', master.product.update);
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
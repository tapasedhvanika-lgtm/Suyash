const Receipt = require('../../models/OrderFlow/RMReceipt');
const MaterialIssue = require('../../models/OrderFlow/MaterialIssue');
const RawMaterial = require('../../models/OrderFlow/RawMaterial');
const Goods = require('../../models/OrderFlow/Goods');
const Product = require('../../models/OrderFlow/Product');
const JobWorkOut = require('../../models/OrderFlow/JobWorkOut');
const MaterialIn = require('../../models/OrderFlow/MaterialIn');
const ConvertToFG = require('../../models/OrderFlow/ConvertToFG');
const SalesInvoice = require('../../models/OrderFlow/SalesInvoice');

const round = (n) => Number(n.toFixed(3));

const wrap = (build) => async (req, res) => {
  try {
    const search = String(req.query.search || '').trim().toLowerCase();
    const rows = (await build())
      .filter((r) => r.name.toLowerCase().includes(search))
      .sort((a, b) => a.name.localeCompare(b.name));
    rows.forEach((r) => Object.keys(r).forEach((k) => {
      if (typeof r[k] === 'number') r[k] = round(r[k]);
    }));
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Math.floor(Number(req.query.limit)) || 10));
    // Page range se bahar ho toh aakhri page bhejo
    const current = Math.min(page, Math.max(1, Math.ceil(rows.length / limit)));
    res.json({ success: true, data: rows.slice((current - 1) * limit, current * limit), total: rows.length, page: current });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};

// Raw material stock = opening + received - issued
async function rawMaterialStock() {
  const [materials, receipts, issues] = await Promise.all([
    RawMaterial.find({ openingStock: { $gt: 0 } }).lean(),
    Receipt.find({ status: 'Confirmed' }).lean(),
    MaterialIssue.find({ status: 'Confirmed' }).lean()
  ]);
  const stock = {};
  const row = (itemName) => {
    const name = String(itemName || '').trim();
    const key = name.toLowerCase();
    stock[key] = stock[key] || { id: key, name, opening: 0, received: 0, issued: 0 };
    return stock[key];
  };
  const add = (docs, field) => docs.forEach((d) => (d.items || []).forEach((it) => {
    row(it.itemName)[field] += Number(it.qty || 0);
  }));

  materials.forEach((m) => {
    row(m.name).opening += Number(m.openingStock || 0);
  });
  add(receipts, 'received');
  add(issues, 'issued');
  return Object.values(stock).map((r) => ({ ...r, available: round(r.opening + r.received - r.issued) }));
}

async function goodsStock() {
  const [goods, products, challans, inwards, conversions, invoices] = await Promise.all([
    Goods.find({ status: 'Posted' }).lean(),
    Product.find().lean(),
    JobWorkOut.find({ status: 'Posted' }).lean(),
    MaterialIn.find({ status: 'Posted' }).lean(),
    ConvertToFG.find({ status: 'Posted' }).lean(),
    SalesInvoice.find({ status: 'Posted' }).lean()
  ]);
  const names = Object.fromEntries(products.map((p) => [String(p._id), p.name]));
  const goodsMap = Object.fromEntries(goods.map((g) => [String(g._id), g]));
  const sfg = {};
  const fg = {};

  const row = (map, productId, fields) => {
    const id = String(productId);
    map[id] = map[id] || { id, name: names[id] || 'Unknown', ...fields };
    return map[id];
  };
  const sfgRow = (id) => row(sfg, id, { opening: 0, produced: 0, sent: 0, received: 0, loss: 0, converted: 0 });
  const fgRow = (id) => row(fg, id, { opening: 0, produced: 0, converted: 0, sold: 0 });
  const sfgOf = (goodsId) => {
    const g = goodsMap[String(goodsId)];
    return g ? sfgRow(g.product) : null;
  };

  // Opening stock from Product Master
  products.filter((p) => p.openingStock > 0).forEach((p) => {
    (p.category === 'SFG' ? sfgRow : fgRow)(p._id).opening += p.openingStock;
  });
  goods.forEach((g) => {
    (g.type === 'SFG' ? sfgRow : fgRow)(g.product).produced += g.quantity;
  });
  challans.forEach((c) => c.items.forEach((i) => {
    const r = sfgOf(i.goods);
    if (r) r.sent += i.qty;
  }));
  inwards.forEach((m) => m.items.forEach((i) => {
    const r = sfgOf(i.goods);
    if (!r) return;
    const bad = (i.rejectedQty || 0) + (i.damagedQty || 0);
    r.received += (i.receivedQty || 0) - bad;
    r.loss += bad + (i.shortQty || 0);
  }));
  conversions.forEach((c) => {
    const r = sfgOf(c.goods);
    if (r) r.converted += c.qty;
    fgRow(c.product).converted += c.qty;
  });
  invoices.forEach((inv) => inv.items.forEach((i) => {
    fgRow(i.item).sold += i.qty;
  }));

  return { sfg: Object.values(sfg), fg: Object.values(fg) };
}

const fgAvailable = (r) => r.opening + r.produced + r.converted - r.sold;

exports.rawMaterial = wrap(rawMaterialStock);

exports.sfg = wrap(async () => (await goodsStock()).sfg.map((r) => ({
  ...r,
  inStore: r.opening + r.produced - r.sent,
  atJobWork: r.sent - r.received - r.loss,
  toConvert: r.received - r.converted
})));

exports.fg = wrap(async () => (await goodsStock()).fg.map((r) => ({
  ...r,
  available: fgAvailable(r)
})));

exports.rawStock = rawMaterialStock;

exports.fgStock = async () =>
  Object.fromEntries((await goodsStock()).fg.map((r) => [r.id, round(fgAvailable(r))]));

















// const Receipt = require('../../models/OrderFlow/RMReceipt');
// const MaterialIssue = require('../../models/OrderFlow/MaterialIssue');
// const RawMaterial = require('../../models/OrderFlow/RawMaterial');
// const Goods = require('../../models/OrderFlow/Goods');
// const Product = require('../../models/OrderFlow/Product');
// const JobWorkOut = require('../../models/OrderFlow/JobWorkOut');
// const MaterialIn = require('../../models/OrderFlow/MaterialIn');
// const ConvertToFG = require('../../models/OrderFlow/ConvertToFG');
// const SalesInvoice = require('../../models/OrderFlow/SalesInvoice');

// const round = (n) => Number(n.toFixed(3));

// const wrap = (build) => async (req, res) => {
//   try {
//     const search = String(req.query.search || '').trim().toLowerCase();
//     const rows = (await build())
//       .filter((r) => r.name.toLowerCase().includes(search))
//       .sort((a, b) => a.name.localeCompare(b.name));
//     rows.forEach((r) => Object.keys(r).forEach((k) => {
//       if (typeof r[k] === 'number') r[k] = round(r[k]);
//     }));
//     const page = Math.max(1, Number(req.query.page) || 1);
//     const limit = Math.min(100, Math.max(1, Math.floor(Number(req.query.limit)) || 10));
//     // Page range se bahar ho toh aakhri page bhejo
//     const current = Math.min(page, Math.max(1, Math.ceil(rows.length / limit)));
//     res.json({ success: true, data: rows.slice((current - 1) * limit, current * limit), total: rows.length, page: current });
//   } catch (e) {
//     res.status(500).json({ success: false, message: e.message });
//   }
// };

// exports.rawMaterial = wrap(async () => {
//   const [materials, receipts, issues] = await Promise.all([
//     RawMaterial.find({ openingStock: { $gt: 0 } }).lean(),
//     Receipt.find({ status: 'Confirmed' }).lean(),
//     MaterialIssue.find({ status: 'Confirmed' }).lean()
//   ]);
//   const stock = {};
//   const row = (itemName) => {
//     const name = String(itemName || '').trim();
//     const key = name.toLowerCase();
//     stock[key] = stock[key] || { id: key, name, opening: 0, received: 0, issued: 0 };
//     return stock[key];
//   };
//   const add = (docs, field) => docs.forEach((d) => (d.items || []).forEach((it) => {
//     row(it.itemName)[field] += Number(it.qty || 0);
//   }));

//   materials.forEach((m) => {
//     row(m.name).opening += Number(m.openingStock || 0);
//   });
//   add(receipts, 'received');
//   add(issues, 'issued');
//   return Object.values(stock).map((r) => ({ ...r, available: r.opening + r.received - r.issued }));
// });

// async function goodsStock() {
//   const [goods, products, challans, inwards, conversions, invoices] = await Promise.all([
//     Goods.find({ status: 'Posted' }).lean(),
//     Product.find().lean(),
//     JobWorkOut.find({ status: 'Posted' }).lean(),
//     MaterialIn.find({ status: 'Posted' }).lean(),
//     ConvertToFG.find({ status: 'Posted' }).lean(),
//     SalesInvoice.find({ status: 'Posted' }).lean()
//   ]);
//   const names = Object.fromEntries(products.map((p) => [String(p._id), p.name]));
//   const goodsMap = Object.fromEntries(goods.map((g) => [String(g._id), g]));
//   const sfg = {};
//   const fg = {};

//   const row = (map, productId, fields) => {
//     const id = String(productId);
//     map[id] = map[id] || { id, name: names[id] || 'Unknown', ...fields };
//     return map[id];
//   };
//   const sfgRow = (id) => row(sfg, id, { produced: 0, sent: 0, received: 0, loss: 0, converted: 0 });
//   const fgRow = (id) => row(fg, id, { produced: 0, converted: 0, sold: 0 });
//   const sfgOf = (goodsId) => {
//     const g = goodsMap[String(goodsId)];
//     return g ? sfgRow(g.product) : null;
//   };

//   goods.forEach((g) => {
//     (g.type === 'SFG' ? sfgRow : fgRow)(g.product).produced += g.quantity;
//   });
//   challans.forEach((c) => c.items.forEach((i) => {
//     const r = sfgOf(i.goods);
//     if (r) r.sent += i.qty;
//   }));
//   inwards.forEach((m) => m.items.forEach((i) => {
//     const r = sfgOf(i.goods);
//     if (!r) return;
//     const bad = (i.rejectedQty || 0) + (i.damagedQty || 0);
//     r.received += (i.receivedQty || 0) - bad;
//     r.loss += bad + (i.shortQty || 0);
//   }));
//   conversions.forEach((c) => {
//     const r = sfgOf(c.goods);
//     if (r) r.converted += c.qty;
//     fgRow(c.product).converted += c.qty;
//   });
//   invoices.forEach((inv) => inv.items.forEach((i) => {
//     fgRow(i.item).sold += i.qty;
//   }));

//   return { sfg: Object.values(sfg), fg: Object.values(fg) };
// }

// const fgAvailable = (r) => r.produced + r.converted - r.sold;

// exports.sfg = wrap(async () => (await goodsStock()).sfg.map((r) => ({
//   ...r,
//   inStore: r.produced - r.sent,
//   atJobWork: r.sent - r.received - r.loss,
//   toConvert: r.received - r.converted
// })));

// exports.fg = wrap(async () => (await goodsStock()).fg.map((r) => ({
//   ...r,
//   available: fgAvailable(r)
// })));


// exports.fgStock = async () =>
//   Object.fromEntries((await goodsStock()).fg.map((r) => [r.id, round(fgAvailable(r))]));




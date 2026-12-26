// const Receipt = require('../../models/OrderFlow/RMReceipt');
// const MaterialIssue = require('../../models/OrderFlow/MaterialIssue');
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
//     res.json({ success: true, data: rows.slice((page - 1) * 10, page * 10), total: rows.length });
//   } catch (e) {
//     res.status(500).json({ success: false, message: e.message });
//   }
// };

// exports.rawMaterial = wrap(async () => {
//   const [receipts, issues] = await Promise.all([
//     Receipt.find({ status: 'Confirmed' }).lean(),
//     MaterialIssue.find({ status: 'Confirmed' }).lean()
//   ]);
//   const stock = {};
//   const add = (docs, field) => docs.forEach((d) => (d.items || []).forEach((it) => {
//     const name = String(it.itemName || '').trim();
//     const key = name.toLowerCase();
//     stock[key] = stock[key] || { id: key, name, received: 0, issued: 0 };
//     stock[key][field] += Number(it.qty || 0);
//   }));
//   add(receipts, 'received');
//   add(issues, 'issued');
//   return Object.values(stock).map((r) => ({ ...r, available: r.received - r.issued }));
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







const Receipt = require('../../models/OrderFlow/RMReceipt');
const MaterialIssue = require('../../models/OrderFlow/MaterialIssue');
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

exports.rawMaterial = wrap(async () => {
  const [receipts, issues] = await Promise.all([
    Receipt.find({ status: 'Confirmed' }).lean(),
    MaterialIssue.find({ status: 'Confirmed' }).lean()
  ]);
  const stock = {};
  const add = (docs, field) => docs.forEach((d) => (d.items || []).forEach((it) => {
    const name = String(it.itemName || '').trim();
    const key = name.toLowerCase();
    stock[key] = stock[key] || { id: key, name, received: 0, issued: 0 };
    stock[key][field] += Number(it.qty || 0);
  }));
  add(receipts, 'received');
  add(issues, 'issued');
  return Object.values(stock).map((r) => ({ ...r, available: r.received - r.issued }));
});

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
  const sfgRow = (id) => row(sfg, id, { produced: 0, sent: 0, received: 0, loss: 0, converted: 0 });
  const fgRow = (id) => row(fg, id, { produced: 0, converted: 0, sold: 0 });
  const sfgOf = (goodsId) => {
    const g = goodsMap[String(goodsId)];
    return g ? sfgRow(g.product) : null;
  };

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

const fgAvailable = (r) => r.produced + r.converted - r.sold;

exports.sfg = wrap(async () => (await goodsStock()).sfg.map((r) => ({
  ...r,
  inStore: r.produced - r.sent,
  atJobWork: r.sent - r.received - r.loss,
  toConvert: r.received - r.converted
})));

exports.fg = wrap(async () => (await goodsStock()).fg.map((r) => ({
  ...r,
  available: fgAvailable(r)
})));


exports.fgStock = async () =>
  Object.fromEntries((await goodsStock()).fg.map((r) => [r.id, round(fgAvailable(r))]));
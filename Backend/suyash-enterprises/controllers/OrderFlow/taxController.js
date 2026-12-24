
const TaxConfig = require('../../models/OrderFlow/TaxConfig');
const InvoiceSeries = require('../../models/OrderFlow/InvoiceSeries');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const fail = (res, err, duplicate) =>
  res.status(err.code === 11000 ? 409 : 400).json({ success: false, message: err.code === 11000 ? duplicate : err.message });

const make = (Model, { keys, search, duplicate, check }) => {
  const pick = (body) => Object.fromEntries(keys.filter((k) => body[k] !== undefined).map((k) => [k, body[k]]));
  const save = async (req, res) => {
    try {
      const doc = req.params.id ? await Model.findById(req.params.id) : new Model();
      if (!doc) return res.status(404).json({ success: false, message: 'Record not found' });
      const data = pick(req.body);
      if (check) await check(data, doc);
      doc.set(data);
      await doc.save();
      res.status(req.params.id ? 200 : 201).json({ success: true, data: doc });
    } catch (err) {
      fail(res, err, duplicate);
    }
  };
  return {
    list: async (req, res) => {
      try {
        const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
        const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 500);
        const text = String(req.query.search || '').trim();
        const filter = {};
        if (text) filter.$or = search.map((f) => ({ [f]: new RegExp(escapeRegex(text), 'i') }));
        if (req.query.status) filter.status = String(req.query.status);
        const [total, data] = await Promise.all([
          Model.countDocuments(filter),
          Model.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit)
        ]);
        res.json({ success: true, data, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } });
      } catch (err) {
        fail(res, err, duplicate);
      }
    },
    create: save,
    update: save,
    // No hard delete: the record is only made Inactive
    remove: async (req, res) => {
      try {
        const doc = await Model.findByIdAndUpdate(req.params.id, { status: 'Inactive' }, { new: true });
        if (!doc) return res.status(404).json({ success: false, message: 'Record not found' });
        res.json({ success: true, data: doc });
      } catch (err) {
        fail(res, err, duplicate);
      }
    }
  };
};

module.exports = {
  taxConfig: make(TaxConfig, {
    keys: ['taxName', 'rate', 'status'],
    search: ['taxName'],
    duplicate: 'This tax name already exists',
    check: async (data, doc) => {
      const name = String(data.taxName ?? doc.taxName ?? '').trim();
      const same = await TaxConfig.exists({ _id: { $ne: doc._id }, taxName: new RegExp(`^${escapeRegex(name)}$`, 'i') });
      if (same) throw new Error('This tax name already exists');
    }
  }),
  invoiceSeries: make(InvoiceSeries, {
    keys: ['prefix', 'financialYear', 'nextNumber', 'status'],
    search: ['prefix', 'financialYear'],
    duplicate: 'A series with this prefix and financial year already exists',
    check: async (data, doc) => {
      if (!doc.isNew && data.nextNumber !== undefined && Number(data.nextNumber) < doc.nextNumber) {
        throw new Error(`Next number cannot be less than ${doc.nextNumber}`);
      }
    }
  })
};
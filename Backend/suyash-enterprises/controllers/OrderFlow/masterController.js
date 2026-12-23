
const Uom = require('../../models/OrderFlow/Uom');
const Supplier = require('../../models/OrderFlow/Supplier');
const Customer = require('../../models/OrderFlow/Customer');
const Warehouse = require('../../models/OrderFlow/Warehouse');
const TaxConfig = require('../../models/OrderFlow/TaxConfig');
const RawMaterial = require('../../models/OrderFlow/RawMaterial');
const Product = require('../../models/OrderFlow/Product');
const Bom = require('../../models/OrderFlow/Bom');
const ProcessType = require('../../models/OrderFlow/ProcessType');

const escapeRegex = (s) =>
  s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const SEARCH_FIELDS = [
  'code',
  'name',
  'description',
  'category',
  'type',
  'location',
  'managerName',
  'taxName',
  'invoiceSeries',
  'status'
];

// Centralized error handling
const sendError = (res, err, status = 400) => {
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'Value';

    return res.status(409).json({
      success: false,
      message: `${field} already exists`
    });
  }

  return res.status(status).json({
    success: false,
    message: err.message
  });
};

// Handle missing records
const notFound = (res) => {
  return res.status(404).json({
    success: false,
    message: 'Record not found'
  });
};

const makeCRUD = (Model) => ({

  // GET: List records with search, pagination and status filter
  list: async (req, res) => {
    try {
      const page = Math.max(
        parseInt(req.query.page, 10) || 1,
        1
      );

      // Branch-3 pagination limit preserved
      const limit = Math.min(
        Math.max(parseInt(req.query.limit, 10) || 10, 1),
        500
      );

      const search = String(req.query.search || '').trim();
      const status = String(req.query.status || '').trim();

      const skip = (page - 1) * limit;
      const filter = {};

      // Search only fields available in the model
      if (search) {
        const regex = new RegExp(escapeRegex(search), 'i');

        const fields = SEARCH_FIELDS.filter(
          (field) => Model.schema.path(field)
        );

        if (fields.length) {
          filter.$or = fields.map((field) => ({
            [field]: regex
          }));
        }
      }

      // Branch-2 status filtering included
      if (status && Model.schema.path('status')) {
        filter.status = status;
      }

      const [total, data] = await Promise.all([
        Model.countDocuments(filter),

        // Stable sorting from branch-2
        Model.find(filter)
          .sort({ createdAt: -1, _id: -1 })
          .skip(skip)
          .limit(limit)
      ]);

      return res.json({
        success: true,
        data,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit) || 1
        }
      });

    } catch (err) {
      return sendError(res, err, 500);
    }
  },

  // POST: Create record
  create: async (req, res) => {
    try {
      const data = await Model.create({
        ...req.body,
        createdBy: req.user?._id
      });

      return res.status(201).json({
        success: true,
        data,
        message: 'Created successfully'
      });

    } catch (err) {
      return sendError(res, err);
    }
  },

  // PUT: Update record
  update: async (req, res) => {
    try {
      // Protect system-managed fields
      const {
        _id,
        createdBy,
        createdAt,
        ...body
      } = req.body;

      const data = await Model.findByIdAndUpdate(
        req.params.id,
        {
          ...body,
          updatedBy: req.user?._id
        },
        {
          new: true,
          runValidators: true
        }
      );

      if (!data) {
        return notFound(res);
      }

      return res.json({
        success: true,
        data,
        message: 'Updated successfully'
      });

    } catch (err) {
      return sendError(res, err);
    }
  },

  // DELETE: Soft delete or permanent delete
  remove: async (req, res) => {
    try {
      // Branch-3 soft-delete functionality preserved
      const soft = Model.schema
        .path('status')
        ?.enumValues
        ?.includes('Inactive');

      const data = soft
        ? await Model.findByIdAndUpdate(
            req.params.id,
            {
              status: 'Inactive',
              updatedBy: req.user?._id
            },
            {
              new: true
            }
          )
        : await Model.findByIdAndDelete(req.params.id);

      if (!data) {
        return notFound(res);
      }

      return res.json({
        success: true,
        message: soft
          ? 'Marked inactive'
          : 'Deleted successfully'
      });

    } catch (err) {
      return sendError(res, err);
    }
  }
});

// Export all master CRUD controllers
module.exports = {
  uom: makeCRUD(Uom),
  supplier: makeCRUD(Supplier),
  customer: makeCRUD(Customer),
  warehouse: makeCRUD(Warehouse),
  taxConfig: makeCRUD(TaxConfig),
  rawMaterial: makeCRUD(RawMaterial),
  product: makeCRUD(Product),
  bom: makeCRUD(Bom),
  processType: makeCRUD(ProcessType)
};

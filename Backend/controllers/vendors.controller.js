const Vendor = require('../models/Vendor');
const Contract = require('../models/Contract');
const { emitDataChange } = require('../utils/socket');

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const formatInr = (amount) => {
  const n = Number(amount);
  if (!n || Number.isNaN(n)) return '';
  return `₹ ${n.toLocaleString('en-IN')}`;
};

// Prefix search for tender participant names (vendors + prior contract entries)
exports.searchParticipants = async (req, res, next) => {
  try {
    const q = (req.query.q || '').trim();
    if (q.length < 1) {
      return res.json({ success: true, suggestions: [] });
    }

    const prefix = new RegExp(`^${escapeRegex(q)}`, 'i');
    const byName = new Map();

    const vendors = await Vendor.find({ vendor_name: prefix })
      .limit(12)
      .select('vendor_name contact_person phone email total_business_value')
      .lean();

    vendors.forEach((v) => {
      byName.set(v.vendor_name.toLowerCase(), {
        name: v.vendor_name,
        bid: formatInr(v.total_business_value),
        rate: '',
        contact_person: v.contact_person || '',
        phone: v.phone || '',
        email: v.email || '',
        source: 'vendor'
      });
    });

    const history = await Contract.aggregate([
      { $match: { tender_participants: { $exists: true, $ne: [] } } },
      { $unwind: '$tender_participants' },
      { $match: { 'tender_participants.name': prefix } },
      { $sort: { updatedAt: -1 } },
      {
        $group: {
          _id: '$tender_participants.name',
          bid: { $first: '$tender_participants.bid' },
          rate: { $first: '$tender_participants.rate' }
        }
      },
      { $limit: 12 }
    ]);

    history.forEach((h) => {
      const name = h._id || '';
      const key = name.toLowerCase();
      if (!key) return;
      const existing = byName.get(key);
      if (existing) {
        if (h.bid && h.bid !== '—') existing.bid = h.bid;
        if (h.rate && h.rate !== '—') existing.rate = h.rate;
        existing.source = 'vendor+history';
      } else {
        byName.set(key, {
          name,
          bid: h.bid && h.bid !== '—' ? h.bid : '',
          rate: h.rate && h.rate !== '—' ? h.rate : '',
          contact_person: '',
          phone: '',
          email: '',
          source: 'history'
        });
      }
    });

    const suggestions = Array.from(byName.values())
      .filter((s) => prefix.test(s.name))
      .sort((a, b) => a.name.localeCompare(b.name))
      .slice(0, 10);

    res.json({ success: true, suggestions });
  } catch (error) {
    next(error);
  }
};

// Get all vendors
exports.getVendors = async (req, res, next) => {
  try {
    const vendors = await Vendor.find();

    res.json({
      success: true,
      count: vendors.length,
      vendors
    });
  } catch (error) {
    next(error);
  }
};

// Get single vendor
exports.getVendorById = async (req, res, next) => {
  try {
    const vendor = await Vendor.findById(req.params.id);

    if (!vendor) {
      return res.status(404).json({
        success: false,
        message: 'Vendor not found'
      });
    }
    res.json({
        success: true,
        vendor
      });
    } catch (error) {
      next(error);
    }
  };
  
  // Create vendor
  exports.createVendor = async (req, res, next) => {
    try {
      const vendor = await Vendor.create(req.body);
  
      emitDataChange({ resource: 'vendors', action: 'create' });

      res.status(201).json({
        success: true,
        vendor
      });
    } catch (error) {
      next(error);
    }
  };
  
  // Update vendor
  exports.updateVendor = async (req, res, next) => {
    try {
      const vendor = await Vendor.findByIdAndUpdate(
        req.params.id,
        req.body,
        {
            new: true,
            runValidators: true
          }
        );
    
        emitDataChange({ resource: 'vendors', action: 'update' });

        res.json({
          success: true,
          vendor
        });
      } catch (error) {
        next(error);
      }
    };
    
    // Delete vendor
    exports.deleteVendor = async (req, res, next) => {
      try {
        await Vendor.findByIdAndDelete(req.params.id);
    
        res.json({
          success: true,
          message: 'Vendor deleted successfully'
        });
      } catch (error) {
        next(error);
      }
    };
    // Vendor contracts
exports.getVendorContracts = async (req, res, next) => {
    try {
      const contracts = await Contract.find({
        vendor_name: req.params.id
      });
  
      res.json({
        success: true,
        contracts
      });
    } catch (error) {
      next(error);
    }
  };
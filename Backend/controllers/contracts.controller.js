const Contract = require('../models/Contract');
const { emitDataChange } = require('../utils/socket');

// Get all contracts
exports.getContracts = async (req, res, next) => {
  try {
    const contracts = await Contract.find().sort({ createdAt: -1 });

    res.json({
      success: true,
      count: contracts.length,
      contracts
    });
  } catch (error) {
    next(error);
  }
};

// Get single contract
exports.getContractById = async (req, res, next) => {
  try {
    const contract = await Contract.findById(req.params.id);

    if (!contract) {
      return res.status(404).json({
        success: false,
        message: 'Contract not found'
      });
    }

    res.json({
      success: true,
      contract
    });
  } catch (error) {
    next(error);
  }
};

// Create contract
exports.createContract = async (req, res, next) => {
  try {
    const contract = await Contract.create(req.body);

    emitDataChange({ resource: 'contracts', action: 'create' });

    res.status(201).json({
      success: true,
      contract
    });
  } catch (error) {
    next(error);
  }
};

// Update contract
exports.updateContract = async (req, res, next) => {
  try {
    const contract = await Contract.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true
      }
    );

    if (!contract) {
      return res.status(404).json({
        success: false,
        message: 'Contract not found'
      });
    }

    emitDataChange({ resource: 'contracts', action: 'update' });

    res.json({
      success: true,
      contract
    });
  } catch (error) {
    next(error);
  }
};

// Delete contract
exports.deleteContract = async (req, res, next) => {
  try {
    const contract = await Contract.findByIdAndDelete(req.params.id);

    if (!contract) {
        return res.status(404).json({
            success: false,
            message: 'Contract not found'
          });
        }
    
        res.json({
          success: true,
          message: 'Contract deleted successfully'
        });
      } catch (error) {
        next(error);
      }
    };
    
    // Search contracts
    exports.searchContracts = async (req, res, next) => {
      try {
        const keyword = req.query.keyword || '';
    
        const contracts = await Contract.find({
          $or: [
            { contract_title: { $regex: keyword, $options: 'i' } },
            { vendor_name: { $regex: keyword, $options: 'i' } },
            { contract_number: { $regex: keyword, $options: 'i' } }
          ]
        });
    
        res.json({
            success: true,
            contracts
          });
        } catch (error) {
          next(error);
        }
      };
      
      // Contracts by vendor
      exports.getContractsByVendor = async (req, res, next) => {
        try {
          const contracts = await Contract.find({
            vendor_name: req.params.vendorId
          });
      
          res.json({
            success: true,
            contracts
          });
        } catch (error) {
          next(error);
        }
      };
      
      // Contracts by status
      exports.getContractsByStatus = async (req, res, next) => {
        try {
          const contracts = await Contract.find({
            contract_status: req.params.status
          });
      
          res.json({
            success: true,
      contracts
    });
  } catch (error) {
    next(error);
  }
};
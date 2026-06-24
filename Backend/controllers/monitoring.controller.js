const Contract = require('../models/Contract');
const MonthlyProgress = require('../models/MonthlyProgress');
const { emitDataChange } = require('../utils/socket');

// Dashboard
exports.getMonitoringDashboard = async (req, res, next) => {
  try {
    const totalContracts = await Contract.countDocuments();

    const delayedContracts = await Contract.countDocuments({
      contract_progress_percent: { $lt: 50 }
    });

    const highRiskContracts = await Contract.countDocuments({
      risk_level: 'High'
    });

    res.json({
      success: true,
      totalContracts,
      delayedContracts,
      highRiskContracts
    });
  } catch (error) {
    next(error);
  }
};

// Monthly progress
exports.getMonthlyProgress = async (req, res, next) => {
  try {
    const progress = await MonthlyProgress.find();

    res.json({
      success: true,
      progress
    });
  } catch (error) {
    next(error);
  }
};

// Update monthly progress
exports.updateMonthlyProgress = async (req, res, next) => {
  try {
    const progress = await MonthlyProgress.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    emitDataChange({ resource: 'monitoring', action: 'update' });

    res.json({
      success: true,
      progress
    });
  } catch (error) {
    next(error);
  }
};

exports.createMonthlyProgress = async (req, res, next) => {
  try {
    const progress = await MonthlyProgress.create(req.body);
    emitDataChange({ resource: 'monitoring', action: 'create' });
    res.status(201).json({ success: true, progress });
  } catch (error) {
    next(error);
  }
};

exports.startMonitoring = async (req, res, next) => {
  try {
    const contract = await Contract.findByIdAndUpdate(
      req.params.contractId,
      { contract_status: 'Under Monitoring' },
      { new: true }
    );
    if (!contract) {
      return res.status(404).json({ success: false, message: 'Contract not found' });
    }
    emitDataChange({ resource: 'monitoring', action: 'start' });
    res.json({ success: true, contract });
  } catch (error) {
    next(error);
  }
};

exports.getMonitoringContracts = async (req, res, next) => {
  try {
    const contracts = await Contract.find({ contract_status: 'Under Monitoring' }).sort({ updatedAt: -1 });
    res.json({ success: true, count: contracts.length, contracts });
  } catch (error) {
    next(error);
  }
};

// Delayed contracts
exports.getDelayedContracts = async (req, res, next) => {
    try {
      const contracts = await Contract.find({
        contract_progress_percent: { $lt: 50 }
      });
  
      res.json({
        success: true,
        contracts
      });
    } catch (error) {
      next(error);
    }
  };
  
  // High risk contracts
  exports.getRiskContracts = async (req, res, next) => {
    try {
      const contracts = await Contract.find({
        risk_level: 'High'
      });
  
      res.json({
        success: true,
        contracts
      });
    } catch (error) {
      next(error);
    }
};
const Contract = require('../models/Contract');
const Vendor = require('../models/Vendor');

// Generate overall MIS report
exports.generateMISReport = async (req, res, next) => {
  try {

    const totalContracts = await Contract.countDocuments();

    const activeContracts = await Contract.countDocuments({
      contract_status: 'Active'
    });

    const pendingContracts = await Contract.countDocuments({
      contract_status: 'Pending'
    });

    const closedContracts = await Contract.countDocuments({
      contract_status: 'Closed'
    });

    const totalVendors = await Vendor.countDocuments();

    const financialData = await Contract.aggregate([
      {
        $group: {
          _id: null,
          totalContractValue: { $sum: '$contract_value_inr' },
          totalPaidAmount: { $sum: '$paid_amount_inr' },
          totalBalanceAmount: { $sum: '$balance_amount_inr' }
        }
      }
    ]);

    res.json({
      success: true,
      report: {
        totalContracts,
        activeContracts,
        pendingContracts,
        closedContracts,
        totalVendors,
        financialSummary: financialData[0] || {},
        generatedAt: new Date()
      }
    });

  } catch (error) {
    next(error);
  }
};

// Monthly MIS report
exports.getMonthlyMIS = async (req, res, next) => {
  try {

    const monthlyMIS = await Contract.aggregate([
      {
        $group: {
          _id: {
            year: { $year: '$contract_date' },
            month: { $month: '$contract_date' }
          },
          totalContracts: { $sum: 1 },
          totalValue: { $sum: '$contract_value_inr' },
          totalPaid: { $sum: '$paid_amount_inr' }
        }
      },
      {
        $sort: {
          '_id.year': 1,
          '_id.month': 1
        }
      }
    ]);

    res.json({
      success: true,
      monthlyMIS
    });

  } catch (error) {
    next(error);
  }
};

// Export contracts report
exports.exportContractsReport = async (req, res, next) => {
  try {

    const contracts = await Contract.find().sort({
      contract_date: -1
    });

    res.json({
      success: true,
      total: contracts.length,
      contracts
    });

  } catch (error) {
    next(error);
  }
};

// Export vendors report
exports.exportVendorReport = async (req, res, next) => {
  try {

    const vendors = await Vendor.find();

    res.json({
      success: true,
      total: vendors.length,
      vendors
    });

  } catch (error) {
    next(error);
  }
};

// Export monitoring report
exports.exportMonitoringReport = async (req, res, next) => {
  try {

    const monitoringData = await Contract.find({
      risk_level: 'High'
    });

    res.json({
      success: true,
      total: monitoringData.length,
      monitoringData
    });

  } catch (error) {
    next(error);
  }
};
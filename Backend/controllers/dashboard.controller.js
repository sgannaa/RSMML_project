const Contract = require('../models/Contract');


// =============================
// Dashboard Summary
// =============================
const getDashboardStats = async (req, res) => {

  try {

    const totalContracts = await Contract.countDocuments();

    const activeContracts = await Contract.countDocuments({
      contract_status: 'Active'
    });

    const completedContracts = await Contract.countDocuments({
      contract_status: 'Closed'
    });

    const totalValueData = await Contract.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: '$contract_value_inr' }
        }
      }
    ]);

    const totalValue =
      totalValueData.length > 0
        ? totalValueData[0].total
        : 0;

    res.json({
      success: true,
      data: {
        totalContracts,
        activeContracts,
        completedContracts,
        totalValue
      }
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message
    });

  }

};


// =============================
// Contract Status Chart
// =============================
const getContractStatusChart = async (req, res) => {

  try {

    const data = await Contract.aggregate([
      {
        $group: {
          _id: '$contract_status',
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      success: true,
      data
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message
    });

  }

};


// =============================
// Vendor Performance
// =============================
const getVendorPerformance = async (req, res) => {

  try {

    const data = await Contract.aggregate([
      {
        $group: {
          _id: '$vendor_name',
          totalContracts: { $sum: 1 },
          totalValue: {
            $sum: '$contract_value_inr'
          }
        }
      },
      {
        $sort: {
          totalValue: -1
        }
      },
      {
        $limit: 10
      }
    ]);

    res.json({
      success: true,
      data
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message
    });

  }

};


// =============================
// Monthly Progress
// =============================
const getMonthlyProgress = async (req, res) => {

  try {

    const data = await Contract.aggregate([
      {
        $group: {
          _id: {
            month: {
              $month: '$contract_date'
            }
          },
          totalContracts: { $sum: 1 },
          totalValue: {
            $sum: '$contract_value_inr'
          }
        }
      },
      {
        $sort: {
          '_id.month': 1
        }
      }
    ]);

    res.json({
      success: true,
      data
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message
    });

  }

};


module.exports = {
  getDashboardStats,
  getContractStatusChart,
  getVendorPerformance,
  getMonthlyProgress
};
const express = require('express');

const router = express.Router();

const {
  getDashboardStats,
  getContractStatusChart,
  getVendorPerformance,
  getMonthlyProgress
} = require('../controllers/dashboard.controller');

// Dashboard summary
router.get('/', getDashboardStats);

// Contract status chart
router.get('/contract-status', getContractStatusChart);

// Vendor performance
router.get('/vendor-performance', getVendorPerformance);

// Monthly progress
router.get('/monthly-progress', getMonthlyProgress);

module.exports = router;
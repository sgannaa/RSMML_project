const express = require('express');
const router = express.Router();

const {
  generateMISReport,
  exportContractsReport,
  exportVendorReport,
  exportMonitoringReport,
  getMonthlyMIS
} = require('../controllers/mis.controller');

const authMiddleware = require('../middleware/auth');

// Generate MIS
router.get('/', authMiddleware, generateMISReport);

// Monthly MIS
router.get('/monthly', authMiddleware, getMonthlyMIS);

// Export contracts report
router.get('/export/contracts', authMiddleware, exportContractsReport);

// Export vendor report
router.get('/export/vendors', authMiddleware, exportVendorReport);

// Export monitoring report
router.get('/export/monitoring', authMiddleware, exportMonitoringReport);

module.exports = router;
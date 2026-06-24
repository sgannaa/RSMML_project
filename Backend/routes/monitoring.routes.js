const express = require('express');
const router = express.Router();

const {
  getMonitoringDashboard,
  getMonthlyProgress,
  createMonthlyProgress,
  updateMonthlyProgress,
  startMonitoring,
  getMonitoringContracts,
  getDelayedContracts,
  getRiskContracts
} = require('../controllers/monitoring.controller');

router.get('/', getMonitoringDashboard);
router.get('/contracts', getMonitoringContracts);
router.get('/monthly-progress', getMonthlyProgress);
router.post('/monthly-progress', createMonthlyProgress);
router.put('/monthly-progress/:id', updateMonthlyProgress);
router.post('/start/:contractId', startMonitoring);
router.get('/delayed-contracts', getDelayedContracts);
router.get('/risk-contracts', getRiskContracts);

module.exports = router;
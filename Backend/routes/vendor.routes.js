const express = require('express');
const router = express.Router();

const {
  getVendors,
  searchParticipants,
  getVendorById,
  createVendor,
  updateVendor,
  deleteVendor,
  getVendorContracts
} = require('../controllers/vendors.controller');

router.get('/', getVendors);
router.get('/search/participants', searchParticipants);
router.get('/:id/contracts', getVendorContracts);
router.get('/:id', getVendorById);
router.post('/', createVendor);
router.put('/:id', updateVendor);
router.delete('/:id', deleteVendor);

module.exports = router;
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure multer storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

const {
  getContracts,
  getContractById,
  createContract,
  updateContract,
  deleteContract,
  searchContracts,
  getContractsByVendor,
  getContractsByStatus
} = require('../controllers/contracts.controller');

const authMiddleware = require('../middleware/auth');

router.get('/', getContracts);

router.get('/search', searchContracts);

router.get('/vendor/:vendorId', getContractsByVendor);

router.get('/status/:status', getContractsByStatus);

router.get('/:id', getContractById);

router.post('/', createContract);

router.put('/:id', updateContract);

router.delete('/:id', deleteContract);

// File upload route
router.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No file uploaded' });
  }
  const fileUrl = `/uploads/${req.file.filename}`;
  res.json({
    success: true,
    fileUrl: fileUrl,
    fileName: req.file.originalname
  });
});

module.exports = router;
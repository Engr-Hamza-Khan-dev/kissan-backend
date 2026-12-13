const express = require('express');
const router = express.Router();
const vendorController = require('../controllers/vendor.controller');
const { authMiddleware } = require('../middleware/auth');

router.get('/', authMiddleware, vendorController.getVendors);
router.patch('/:id', authMiddleware, vendorController.updateVendorStatus);

module.exports = router;

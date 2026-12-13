const Vendor = require('../models/Vendor');

exports.getVendors = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = status ? { status } : {};
    const vendors = await Vendor.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, vendors });
  } catch (error) {
    next(error);
  }
};

exports.updateVendorStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const vendor = await Vendor.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    );
    if (!vendor) {
      return res.status(404).json({ error: 'Vendor not found' });
    }
    res.json({ success: true, vendor });
  } catch (error) {
    next(error);
  }
};

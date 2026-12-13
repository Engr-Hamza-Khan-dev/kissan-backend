const Product = require('../models/Product');
const Category = require('../models/Category');

// Create product
exports.createProduct = async (req, res) => {
  try {
    const { name, description, price, categoryId, stock, images } = req.body;

    // Verify category exists
    const category = await Category.findById(categoryId);
    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }

    const product = new Product({
      name,
      description,
      price,
      categoryId,
      stock: stock || 0,
      images: images || []
    });

    await product.save();

    // Update category product count
    category.productCount += 1;
    await category.save();

    res.status(201).json({ success: true, product });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get all products
exports.getAllProducts = async (req, res) => {
  try {
    const {
      categoryId,
      page = 1,
      limit = 12,
      search,
      minPrice,
      maxPrice,
      inStock,
      minRating,
      sortBy = 'newest',
    } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 12));
    const skip = (pageNum - 1) * limitNum;

    const filter = { isActive: true };
    if (categoryId) filter.categoryId = categoryId;
    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== undefined && minPrice !== '') filter.price.$gte = Number(minPrice);
      if (maxPrice !== undefined && maxPrice !== '') filter.price.$lte = Number(maxPrice);
    }
    if (inStock === 'true') filter.stock = { $gt: 0 };
    else if (inStock === 'false') filter.stock = 0;
    if (minRating !== undefined && minRating !== '') {
      filter.rating = { $gte: Number(minRating) };
    }
    if (search && search.trim()) {
      const q = search.trim();
      filter.$or = [
        { name: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } }
      ];
    }

    const sortMap = {
      'price-low': { price: 1 },
      'price-high': { price: -1 },
      rating: { rating: -1 },
      featured: { totalSales: -1, createdAt: -1 },
      newest: { createdAt: -1 },
    };
    const sort = sortMap[sortBy] || { createdAt: -1 };

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate('categoryId', 'name')
        .sort(sort)
        .skip(skip)
        .limit(limitNum),
      Product.countDocuments(filter),
    ]);

    res.json({
      success: true,
      products,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get product by ID
exports.getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('categoryId');

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    res.json({ success: true, product });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Update product
exports.updateProduct = async (req, res) => {
  try {
    const { name, description, price, categoryId, stock, images, isActive } = req.body;

    const product = await Product.findByIdAndUpdate(
      req.params.id,
      {
        name,
        description,
        price,
        categoryId,
        stock,
        images,
        isActive,
        updatedAt: new Date()
      },
      { new: true }
    ).populate('categoryId');

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    res.json({ success: true, product });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Delete product
exports.deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Update category product count
    await Category.findByIdAndUpdate(
      product.categoryId,
      { $inc: { productCount: -1 } }
    );

    res.json({ success: true, message: 'Product deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

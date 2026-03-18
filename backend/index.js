const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
require('dotenv').config();

const { MasterData, Pricing, Inventory, Sales, Purchase, Supplier } = require('./models');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch((err) => console.error('MongoDB connection error:', err));

const toNumber = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const toDate = (value) => {
  if (!value) {
    return new Date();
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
};

const nextSequence = async (Model, field) => {
  const last = await Model.findOne().sort({ [field]: -1 }).lean();
  return (last?.[field] || 0) + 1;
};

const computeStockStatus = (currentStock, reorderLevel, maxCapacity) => {
  if (currentStock <= 0) return 'Out of Stock';
  if (currentStock <= reorderLevel) return 'Low Stock';
  if (maxCapacity > 0 && currentStock >= maxCapacity) return 'Overstock';
  return 'Normal';
};

const buildDashboardPayload = async () => {
  const [salesAgg, purchaseAgg, lowStockCount, lowStockRows] = await Promise.all([
    Sales.aggregate([{ $group: { _id: null, revenue: { $sum: '$revenue' }, total_sold: { $sum: '$quantity_sold' } } }]),
    Purchase.aggregate([{ $group: { _id: null, total_cost: { $sum: '$total_cost' } } }]),
    Inventory.countDocuments({ stock_status: { $in: ['Low Stock', 'Out of Stock'] } }),
    Inventory.find({ stock_status: { $in: ['Low Stock', 'Out of Stock'] } }).sort({ current_stock: 1 }).limit(5).lean(),
  ]);

  const revenue = salesAgg[0]?.revenue || 0;
  const totalSold = salesAgg[0]?.total_sold || 0;
  const totalCost = purchaseAgg[0]?.total_cost || 0;

  const aiInsights = lowStockRows.map((row) => (
    `Product ${row.product_id} is at ${row.current_stock} units with reorder level ${row.reorder_level}.`
  ));

  if (aiInsights.length === 0) {
    aiInsights.push('Inventory levels are currently stable across monitored products.');
  }

  return {
    revenue,
    total_sold: totalSold,
    profit: revenue - totalCost,
    low_stock_count: lowStockCount,
    ai_insights: aiInsights,
  };
};

const getProductIntelligenceRows = async () => MasterData.aggregate([
  { $lookup: { from: 'pricing', localField: 'product_id', foreignField: 'product_id', as: 'pricing_docs' } },
  { $lookup: { from: 'inventory', localField: 'product_id', foreignField: 'product_id', as: 'inventory_docs' } },
  {
    $addFields: {
      pricing_doc: { $arrayElemAt: ['$pricing_docs', 0] },
      inventory_doc: { $arrayElemAt: ['$inventory_docs', 0] },
    }
  },
  {
    $project: {
      _id: 0,
      product_id: 1,
      product_name: 1,
      category: 1,
      sub_category: 1,
      brand: 1,
      unit_type: 1,
      unit_size: 1,
      base_price: { $ifNull: ['$pricing_doc.base_price', '$price'] },
      discount_pct: { $ifNull: ['$pricing_doc.discount_percentage', 0] },
      final_price: { $ifNull: ['$pricing_doc.final_price', '$price'] },
      pricing_reason: { $ifNull: ['$pricing_doc.pricing_reason', 'Standard'] },
      current_stock: { $ifNull: ['$inventory_doc.current_stock', 0] },
      reorder_level: { $ifNull: ['$inventory_doc.reorder_level', 0] },
      max_capacity: { $ifNull: ['$inventory_doc.max_capacity', 0] },
      stock_status: { $ifNull: ['$inventory_doc.stock_status', 'Normal'] },
    }
  },
  { $sort: { product_id: 1 } },
]);

const getPerformanceAnalyticsRows = async () => MasterData.aggregate([
  { $lookup: { from: 'sales', localField: 'product_id', foreignField: 'product_id', as: 'sales_docs' } },
  { $lookup: { from: 'purchase', localField: 'product_id', foreignField: 'product_id', as: 'purchase_docs' } },
  {
    $project: {
      _id: 0,
      product_id: 1,
      product_name: 1,
      category: 1,
      total_qty_sold: { $sum: '$sales_docs.quantity_sold' },
      total_revenue: { $sum: '$sales_docs.revenue' },
      last_sale_date: { $max: '$sales_docs.date' },
      total_purchased: { $sum: '$purchase_docs.quantity_purchased' },
      total_cost: { $sum: '$purchase_docs.total_cost' },
      last_purchase_date: { $max: '$purchase_docs.purchase_date' },
      sale_count: { $size: '$sales_docs' },
      purchase_count: { $size: '$purchase_docs' },
    }
  },
  {
    $addFields: {
      profit_estimate: { $subtract: ['$total_revenue', '$total_cost'] },
    }
  },
  { $sort: { total_revenue: -1, product_id: 1 } },
]);

const getSupplyChainRows = async () => Purchase.aggregate([
  { $lookup: { from: 'supplier', localField: 'supplier_name', foreignField: 'supplier_name', as: 'supplier_docs' } },
  { $lookup: { from: 'master_data', localField: 'product_id', foreignField: 'product_id', as: 'product_docs' } },
  { $lookup: { from: 'inventory', localField: 'product_id', foreignField: 'product_id', as: 'inventory_docs' } },
  {
    $addFields: {
      supplier_doc: { $arrayElemAt: ['$supplier_docs', 0] },
      product_doc: { $arrayElemAt: ['$product_docs', 0] },
      inventory_doc: { $arrayElemAt: ['$inventory_docs', 0] },
    }
  },
  {
    $project: {
      _id: 0,
      purchase_id: 1,
      product_id: 1,
      product_name: { $ifNull: ['$product_doc.product_name', 'Unknown Product'] },
      category: { $ifNull: ['$product_doc.category', 'Unassigned'] },
      supplier_name: 1,
      supplier_type: { $ifNull: ['$supplier_doc.supplier_type', 'Unknown'] },
      city: { $ifNull: ['$supplier_doc.city', 'Unknown'] },
      state: { $ifNull: ['$supplier_doc.state', 'Unknown'] },
      reliability_score: { $ifNull: ['$supplier_doc.reliability_score', 0] },
      avg_delivery_days: { $ifNull: ['$supplier_doc.average_delivery_time_days', 0] },
      qty_purchased: '$quantity_purchased',
      purchase_price: '$purchase_price_per_unit',
      total_cost: 1,
      purchase_date: 1,
      current_stock: { $ifNull: ['$inventory_doc.current_stock', 0] },
      stock_status: { $ifNull: ['$inventory_doc.stock_status', 'Normal'] },
    }
  },
  { $sort: { purchase_date: -1, purchase_id: -1 } },
]);

app.get('/api/dashboard', async (req, res) => {
  try {
    res.json(await buildDashboardPayload());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/product-intelligence', async (req, res) => {
  try {
    res.json(await getProductIntelligenceRows());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/product-intelligence', async (req, res) => {
  try {
    const productId = req.body.product_id ? toNumber(req.body.product_id) : await nextSequence(MasterData, 'product_id');
    const basePrice = toNumber(req.body.base_price);
    const discountPct = toNumber(req.body.discount_pct);
    const finalPrice = req.body.final_price !== undefined
      ? toNumber(req.body.final_price)
      : Math.round(basePrice * (100 - discountPct)) / 100;
    const currentStock = toNumber(req.body.current_stock);
    const reorderLevel = toNumber(req.body.reorder_level);
    const maxCapacity = toNumber(req.body.max_capacity);

    const product = await MasterData.create({
      product_id: productId,
      product_name: req.body.product_name,
      category: req.body.category,
      sub_category: req.body.sub_category,
      brand: req.body.brand,
      unit_type: req.body.unit_type,
      unit_size: req.body.unit_size,
      price: basePrice,
    });

    await Pricing.create({
      pricing_id: await nextSequence(Pricing, 'pricing_id'),
      store_id: toNumber(req.body.store_id, 1),
      product_id: productId,
      date: toDate(req.body.pricing_date),
      base_price: basePrice,
      discount_percentage: discountPct,
      final_price: finalPrice,
      pricing_reason: req.body.pricing_reason || 'Standard',
    });

    await Inventory.create({
      inventory_id: await nextSequence(Inventory, 'inventory_id'),
      store_id: toNumber(req.body.store_id, 1),
      product_id: productId,
      current_stock: currentStock,
      reorder_level: reorderLevel,
      max_capacity: maxCapacity,
      stock_status: req.body.stock_status || computeStockStatus(currentStock, reorderLevel, maxCapacity),
    });

    res.status(201).json(product);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/product-intelligence/:productId', async (req, res) => {
  try {
    const productId = toNumber(req.params.productId);
    const basePrice = toNumber(req.body.base_price);
    const discountPct = toNumber(req.body.discount_pct);
    const finalPrice = req.body.final_price !== undefined
      ? toNumber(req.body.final_price)
      : Math.round(basePrice * (100 - discountPct)) / 100;
    const currentStock = toNumber(req.body.current_stock);
    const reorderLevel = toNumber(req.body.reorder_level);
    const maxCapacity = toNumber(req.body.max_capacity);

    const product = await MasterData.findOneAndUpdate(
      { product_id: productId },
      {
        product_name: req.body.product_name,
        category: req.body.category,
        sub_category: req.body.sub_category,
        brand: req.body.brand,
        unit_type: req.body.unit_type,
        unit_size: req.body.unit_size,
        price: basePrice,
      },
      { new: true }
    );

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    await Pricing.findOneAndUpdate(
      { product_id: productId },
      {
        store_id: toNumber(req.body.store_id, 1),
        date: toDate(req.body.pricing_date),
        base_price: basePrice,
        discount_percentage: discountPct,
        final_price: finalPrice,
        pricing_reason: req.body.pricing_reason || 'Standard',
      },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
      }
    );

    await Inventory.findOneAndUpdate(
      { product_id: productId },
      {
        store_id: toNumber(req.body.store_id, 1),
        current_stock: currentStock,
        reorder_level: reorderLevel,
        max_capacity: maxCapacity,
        stock_status: req.body.stock_status || computeStockStatus(currentStock, reorderLevel, maxCapacity),
      },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
      }
    );

    res.json(product);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/product-intelligence/:productId', async (req, res) => {
  try {
    const productId = toNumber(req.params.productId);
    await Promise.all([
      MasterData.deleteOne({ product_id: productId }),
      Pricing.deleteMany({ product_id: productId }),
      Inventory.deleteMany({ product_id: productId }),
      Sales.deleteMany({ product_id: productId }),
      Purchase.deleteMany({ product_id: productId }),
    ]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/performance-analytics', async (req, res) => {
  try {
    res.json(await getPerformanceAnalyticsRows());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/performance-analytics', async (req, res) => {
  try {
    const productId = toNumber(req.body.product_id);
    const exists = await MasterData.exists({ product_id: productId });
    if (!exists) {
      return res.status(400).json({ error: 'Product does not exist for this performance record' });
    }

    const quantitySold = toNumber(req.body.total_qty_sold);
    const totalRevenue = toNumber(req.body.total_revenue);
    const quantityPurchased = toNumber(req.body.total_purchased);
    const totalCost = toNumber(req.body.total_cost);

    const [sale, purchase] = await Promise.all([
      Sales.create({
        sales_id: await nextSequence(Sales, 'sales_id'),
        store_id: toNumber(req.body.store_id, 1),
        product_id: productId,
        date: toDate(req.body.last_sale_date),
        quantity_sold: quantitySold,
        revenue: totalRevenue,
        sales_channel: req.body.sales_channel || 'In-Store',
      }),
      Purchase.create({
        purchase_id: await nextSequence(Purchase, 'purchase_id'),
        product_id: productId,
        supplier_name: req.body.supplier_name || 'Unassigned Supplier',
        purchase_date: toDate(req.body.last_purchase_date),
        quantity_purchased: quantityPurchased,
        purchase_price_per_unit: quantityPurchased > 0 ? totalCost / quantityPurchased : 0,
        total_cost: totalCost,
      }),
    ]);

    res.status(201).json({ sale, purchase });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/performance-analytics/:productId', async (req, res) => {
  try {
    const productId = toNumber(req.params.productId);
    const quantitySold = toNumber(req.body.total_qty_sold);
    const totalRevenue = toNumber(req.body.total_revenue);
    const quantityPurchased = toNumber(req.body.total_purchased);
    const totalCost = toNumber(req.body.total_cost);

    const [sale, purchase] = await Promise.all([
      Sales.findOneAndUpdate(
        { product_id: productId },
        {
          store_id: toNumber(req.body.store_id, 1),
          date: toDate(req.body.last_sale_date),
          quantity_sold: quantitySold,
          revenue: totalRevenue,
          sales_channel: req.body.sales_channel || 'In-Store',
        },
        { new: true, upsert: true, setDefaultsOnInsert: true }
      ),
      Purchase.findOneAndUpdate(
        { product_id: productId },
        {
          supplier_name: req.body.supplier_name || 'Unassigned Supplier',
          purchase_date: toDate(req.body.last_purchase_date),
          quantity_purchased: quantityPurchased,
          purchase_price_per_unit: quantityPurchased > 0 ? totalCost / quantityPurchased : 0,
          total_cost: totalCost,
        },
        { new: true, upsert: true, setDefaultsOnInsert: true }
      ),
    ]);

    res.json({ sale, purchase });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/performance-analytics/:productId', async (req, res) => {
  try {
    const productId = toNumber(req.params.productId);
    await Promise.all([
      Sales.deleteMany({ product_id: productId }),
      Purchase.deleteMany({ product_id: productId }),
    ]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/supply-chain', async (req, res) => {
  try {
    res.json(await getSupplyChainRows());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/supply-chain', async (req, res) => {
  try {
    const productId = toNumber(req.body.product_id);
    const qtyPurchased = toNumber(req.body.qty_purchased);
    const purchasePrice = toNumber(req.body.purchase_price);
    const totalCost = req.body.total_cost !== undefined
      ? toNumber(req.body.total_cost)
      : qtyPurchased * purchasePrice;

    const existingSupplier = await Supplier.findOne({ supplier_name: req.body.supplier_name });
    if (existingSupplier) {
      await Supplier.updateOne(
        { supplier_name: req.body.supplier_name },
        {
          supplier_type: req.body.supplier_type,
          city: req.body.city,
          state: req.body.state,
          average_delivery_time_days: toNumber(req.body.avg_delivery_days),
          reliability_score: toNumber(req.body.reliability_score),
          products_supplied: req.body.product_name || req.body.products_supplied || '',
        }
      );
    } else {
      await Supplier.create({
        supplier_id: await nextSequence(Supplier, 'supplier_id'),
        supplier_name: req.body.supplier_name,
        supplier_type: req.body.supplier_type,
        city: req.body.city,
        state: req.body.state,
        contact_person: req.body.contact_person || '',
        contact_phone: req.body.contact_phone || '',
        average_delivery_time_days: toNumber(req.body.avg_delivery_days),
        reliability_score: toNumber(req.body.reliability_score),
        products_supplied: req.body.product_name || req.body.products_supplied || '',
      });
    }

    const purchase = await Purchase.create({
      purchase_id: await nextSequence(Purchase, 'purchase_id'),
      product_id: productId,
      supplier_name: req.body.supplier_name,
      purchase_date: toDate(req.body.purchase_date),
      quantity_purchased: qtyPurchased,
      purchase_price_per_unit: purchasePrice,
      total_cost: totalCost,
    });

    res.status(201).json(purchase);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/supply-chain/:purchaseId', async (req, res) => {
  try {
    const purchaseId = toNumber(req.params.purchaseId);
    const qtyPurchased = toNumber(req.body.qty_purchased);
    const purchasePrice = toNumber(req.body.purchase_price);
    const totalCost = req.body.total_cost !== undefined
      ? toNumber(req.body.total_cost)
      : qtyPurchased * purchasePrice;

    const purchase = await Purchase.findOneAndUpdate(
      { purchase_id: purchaseId },
      {
        product_id: toNumber(req.body.product_id),
        supplier_name: req.body.supplier_name,
        purchase_date: toDate(req.body.purchase_date),
        quantity_purchased: qtyPurchased,
        purchase_price_per_unit: purchasePrice,
        total_cost: totalCost,
      },
      { new: true }
    );

    if (!purchase) {
      return res.status(404).json({ error: 'Purchase not found' });
    }

    await Supplier.findOneAndUpdate(
      { supplier_name: req.body.supplier_name },
      {
        supplier_type: req.body.supplier_type,
        city: req.body.city,
        state: req.body.state,
        average_delivery_time_days: toNumber(req.body.avg_delivery_days),
        reliability_score: toNumber(req.body.reliability_score),
        products_supplied: req.body.product_name || req.body.products_supplied || '',
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.json(purchase);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/supply-chain/:purchaseId', async (req, res) => {
  try {
    const purchaseId = toNumber(req.params.purchaseId);
    await Purchase.deleteOne({ purchase_id: purchaseId });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/health', (req, res) => {
  res.status(200).send('OK');
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

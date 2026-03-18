const mongoose = require('mongoose');

const MasterDataSchema = new mongoose.Schema({
  product_id: Number,
  product_name: String,
  category: String,
  sub_category: String,
  brand: String,
  unit_type: String,
  unit_size: String,
  price: Number
}, { collection: 'master_data' });

const PricingSchema = new mongoose.Schema({
  pricing_id: Number,
  store_id: Number,
  product_id: Number,
  date: Date,
  base_price: Number,
  discount_percentage: Number,
  final_price: Number,
  pricing_reason: String
}, { collection: 'pricing' });

const InventorySchema = new mongoose.Schema({
  inventory_id: Number,
  store_id: Number,
  product_id: Number,
  current_stock: Number,
  reorder_level: Number,
  max_capacity: Number,
  stock_status: String
}, { collection: 'inventory' });

const SalesSchema = new mongoose.Schema({
  sales_id: Number,
  store_id: Number,
  product_id: Number,
  date: Date,
  quantity_sold: Number,
  revenue: Number,
  sales_channel: String
}, { collection: 'sales' });

const PurchaseSchema = new mongoose.Schema({
  purchase_id: Number,
  product_id: Number,
  supplier_name: String,
  purchase_date: Date,
  quantity_purchased: Number,
  purchase_price_per_unit: Number,
  total_cost: Number
}, { collection: 'purchase' });

const SupplierSchema = new mongoose.Schema({
  supplier_id: Number,
  supplier_name: String,
  supplier_type: String,
  city: String,
  state: String,
  contact_person: String,
  contact_phone: String,
  average_delivery_time_days: Number,
  reliability_score: Number,
  products_supplied: String
}, { collection: 'supplier' });

module.exports = {
  MasterData: mongoose.model('MasterData', MasterDataSchema),
  Pricing: mongoose.model('Pricing', PricingSchema),
  Inventory: mongoose.model('Inventory', InventorySchema),
  Sales: mongoose.model('Sales', SalesSchema),
  Purchase: mongoose.model('Purchase', PurchaseSchema),
  Supplier: mongoose.model('Supplier', SupplierSchema)
};

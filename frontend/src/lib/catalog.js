import { apiFetch, apiUrl, errorMessage } from './api';

export const formatMoney = (amount, currency = 'usd') => {
  const value = Number(amount) || 0;

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: (currency || 'usd').toUpperCase()
  }).format(value);
};

export const productImageUrl = (path) => {
  if (!path) return null;
  if (/^(https?:|data:|blob:)/i.test(path)) return path;

  return apiUrl(path);
};

export const normalizeMongoProduct = (product) => {
  const price = Number(product.price) || 0;
  const populatedCategory = product.category && typeof product.category === 'object';
  const images = Array.isArray(product.images) ? product.images : [];

  return {
    id: String(product._id || product.id),
    source: 'mongo',
    name: product.name || 'Untitled product',
    description: product.description || '',
    price,
    priceCents: Math.round(price * 100),
    currency: product.currency || 'usd',
    image: productImageUrl(images[0]),
    images: images.map(productImageUrl).filter(Boolean),
    emoji: '✨',
    category: populatedCategory ? product.category.name : product.category || 'Essentials',
    categoryId: populatedCategory ? product.category._id : product.category || null,
    stock: Number.isFinite(Number(product.stock)) ? Number(product.stock) : 100,
    lowStockThreshold: Number.isFinite(Number(product.lowStockThreshold)) ? Number(product.lowStockThreshold) : 5,
    badge: 'New'
  };
};

const normalizeStripeProduct = (product) => {
  const priceCents = Number(product.price) || 0;

  return {
    id: String(product.id),
    source: 'stripe',
    name: product.name || 'Untitled product',
    description: product.description || '',
    price: priceCents / 100,
    priceCents,
    currency: product.currency || 'usd',
    image: null,
    images: [],
    emoji: product.emoji || '🛍️',
    category: product.category || 'Essentials',
    categoryId: null,
    stock: 100,
    lowStockThreshold: 5,
    badge: 'Popular'
  };
};

export const normalizeCategories = (data) => {
  const list = Array.isArray(data) ? data : data?.Categorydata || data?.data || [];

  return (Array.isArray(list) ? list : []).map((category) => ({
    id: String(category._id || category.id || ''),
    name: category.name || 'Uncategorized',
    description: category.description || ''
  }));
};

export const loadCatalog = async () => {
  const [productResult, categoryResult, stripeResult] = await Promise.allSettled([
    apiFetch('/api/product'),
    apiFetch('/api/category'),
    apiFetch('/api/stripe/products')
  ]);

  let products = [];
  let categories = [];
  let message = '';

  if (productResult.status === 'fulfilled' && productResult.value.ok) {
    const data = productResult.value.data;
    const list = Array.isArray(data) ? data : data?.data || [];

    if (Array.isArray(list)) {
      products = list.map(normalizeMongoProduct);
    }
  }

  if (categoryResult.status === 'fulfilled' && categoryResult.value.ok) {
    categories = normalizeCategories(categoryResult.value.data);
  }

  if (stripeResult.status === 'fulfilled' && stripeResult.value.ok) {
    const list = stripeResult.value.data?.products || [];

    if (Array.isArray(list)) {
      products = [...products, ...list.map(normalizeStripeProduct)];
    }
  }

  if (products.length === 0) {
    const failed = [productResult, stripeResult].find(
      (result) => result.status === 'fulfilled' && !result.value.ok
    );

    if (failed?.status === 'fulfilled') {
      message = errorMessage(failed.value.data, 'Unable to load products right now.');
    } else {
      message = 'No products are available yet. Add some from the dashboard.';
    }
  }

  return { products, categories, message };
};

export const toStripeItem = (item, quantity = item.quantity) => {
  if (item.source === 'stripe') {
    return { id: item.id, quantity };
  }

  return {
    id: item.id,
    name: item.name,
    description: item.description,
    price: item.price,
    currency: item.currency,
    quantity
  };
};

'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { SlidersHorizontal, X } from 'lucide-react';
import ProductCard from '../../../components/store/ProductCard';
import { loadCatalog } from '@/lib/catalog';

const sortOptions = [
  ['featured', 'Featured'],
  ['newest', 'Newest first'],
  ['price-low', 'Price: low to high'],
  ['price-high', 'Price: high to low'],
  ['name', 'Name: A to Z']
];

function ShopContent() {
  const searchParams = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [sort, setSort] = useState(searchParams.get('sort') || 'featured');
  const [maxPrice, setMaxPrice] = useState(1000);
  const [priceLimit, setPriceLimit] = useState(1000);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQuery(searchParams.get('q') || '');
      setCategory(searchParams.get('category') || 'All');
      setSort(searchParams.get('sort') || 'featured');
    }, 0);

    return () => window.clearTimeout(timer);
  }, [searchParams]);

  useEffect(() => {
    let active = true;

    const load = async () => {
      const result = await loadCatalog();

      if (!active) return;

      const ceiling = Math.max(
        100,
        Math.ceil(Math.max(0, ...result.products.map((product) => product.price)) / 10) * 10
      );

      setProducts(result.products);
      setCategories(result.categories);
      setMessage(result.message);
      setMaxPrice(ceiling);
      setPriceLimit(ceiling);
      setLoading(false);
    };

    void load();

    return () => {
      active = false;
    };
  }, []);

  const filteredProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    const list = products.filter((product) => {
      const haystack = `${product.name} ${product.description} ${product.category}`.toLowerCase();
      const matchesQuery = !normalizedQuery || haystack.includes(normalizedQuery);
      const matchesCategory = category === 'All' || product.category === category;
      const matchesPrice = Number(product.price) <= priceLimit;

      return matchesQuery && matchesCategory && matchesPrice;
    });

    const sorted = [...list];

    if (sort === 'price-low') sorted.sort((a, b) => a.price - b.price);
    if (sort === 'price-high') sorted.sort((a, b) => b.price - a.price);
    if (sort === 'name') sorted.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'newest') sorted.reverse();

    return sorted;
  }, [products, query, category, priceLimit, sort]);

  const clearFilters = () => {
    setQuery('');
    setCategory('All');
    setPriceLimit(maxPrice);
    setSort('featured');
  };

  const filterPanel = (
    <div className="space-y-7">
      <div>
        <h3 className="text-xs font-bold uppercase tracking-widest text-slate-900">Search</h3>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="What are you looking for?"
          className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-50"
        />
      </div>

      <div>
        <h3 className="text-xs font-bold uppercase tracking-widest text-slate-900">Category</h3>
        <div className="mt-3 space-y-1">
          {['All', ...categories.map((item) => item.name)].map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setCategory(name)}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition ${
                category === name
                  ? 'bg-indigo-50 font-semibold text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {name}
              <span className="text-xs text-slate-400">
                {name === 'All'
                  ? products.length
                  : products.filter((product) => product.category === name).length}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-widest text-slate-900">Max price</h3>
          <span className="text-sm font-bold text-indigo-600">${priceLimit}</span>
        </div>
        <input
          type="range"
          min="0"
          max={maxPrice}
          value={priceLimit}
          onChange={(event) => setPriceLimit(Number(event.target.value))}
          className="mt-4 w-full accent-indigo-600"
        />
        <div className="mt-1 flex justify-between text-[11px] text-slate-400">
          <span>$0</span>
          <span>${maxPrice}</span>
        </div>
      </div>

      <div>
        <h3 className="text-xs font-bold uppercase tracking-widest text-slate-900">Sort by</h3>
        <div className="mt-3 space-y-2">
          {sortOptions.map(([value, label]) => (
            <label key={value} className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-600">
              <input
                type="radio"
                name="sort"
                value={value}
                checked={sort === value}
                onChange={() => setSort(value)}
                className="h-4 w-4 accent-indigo-600"
              />
              {label}
            </label>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={clearFilters}
        className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50"
      >
        Clear all filters
      </button>
    </div>
  );

  return (
    <main className="bg-slate-50/60">
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <nav className="text-xs font-medium text-slate-400" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-indigo-600">
              Home
            </Link>
            <span className="mx-2">/</span>
            <span className="text-slate-700">Shop</span>
          </nav>
          <h1 className="mt-4 text-4xl font-black tracking-tight text-slate-950 sm:text-5xl">
            {category === 'All' ? 'Shop all products' : category}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-500 sm:text-base">
            Every item in our collection, loaded directly from the store backend. Filter, sort, and
            add your favorites to the bag.
          </p>
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[260px_1fr] lg:px-8 lg:py-14">
        <aside className="hidden lg:block">
          <div className="sticky top-28 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            {filterPanel}
          </div>
        </aside>

        <section>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-500">
              <span className="font-bold text-slate-900">{filteredProducts.length}</span> products
            </p>
            <button
              type="button"
              onClick={() => setFiltersOpen(true)}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 lg:hidden"
            >
              <SlidersHorizontal className="h-4 w-4" /> Filters
            </button>
            <div className="hidden items-center gap-2 text-sm text-slate-500 sm:flex">
              <span>Sort:</span>
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 outline-none focus:border-indigo-400"
              >
                {sortOptions.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {[0, 1, 2, 3, 4, 5].map((item) => (
                <div
                  key={item}
                  className="h-[420px] animate-pulse rounded-3xl border border-slate-200 bg-white"
                />
              ))}
            </div>
          ) : filteredProducts.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-20 text-center">
              <h2 className="text-xl font-bold text-slate-900">No matching products</h2>
              <p className="mt-2 text-sm text-slate-500">
                {message || 'Try a different search, category, or price range.'}
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-6 rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white"
              >
                Reset filters
              </button>
            </div>
          )}
        </section>
      </div>

      {filtersOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <button
            type="button"
            aria-label="Close filters"
            onClick={() => setFiltersOpen(false)}
            className="absolute inset-0 bg-slate-950/45 backdrop-blur-sm"
          />
          <div className="relative ml-auto h-full w-full max-w-sm overflow-y-auto bg-white p-6 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-950">Filters</h2>
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                aria-label="Close filters"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {filterPanel}
          </div>
        </div>
      )}
    </main>
  );
}

export default function ShopPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-[60vh] bg-slate-50/60 px-4 py-16 text-center text-sm text-slate-500">
          Loading shop...
        </main>
      }
    >
      <ShopContent />
    </Suspense>
  );
}

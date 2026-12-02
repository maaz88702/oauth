'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BadgeCheck,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Truck
} from 'lucide-react';
import ProductCard from '../../components/store/ProductCard';
import { formatMoney, loadCatalog } from '@/lib/catalog';

const promises = [
  {
    icon: Truck,
    title: 'Fast delivery',
    text: 'Free shipping on orders over $75.'
  },
  {
    icon: ShieldCheck,
    title: 'Secure checkout',
    text: 'Payments protected by Stripe.'
  },
  {
    icon: RotateCcw,
    title: 'Easy returns',
    text: 'Changed your mind? 30 days to return.'
  }
];

export default function HomePage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const load = async () => {
      const result = await loadCatalog();

      if (!active) return;

      setProducts(result.products);
      setCategories(result.categories);
      setMessage(result.message);
      setLoading(false);
    };

    void load();

    return () => {
      active = false;
    };
  }, []);

  const heroProduct = products[0];

  return (
    <main className="bg-white">
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <div className="absolute -left-24 top-0 h-96 w-96 rounded-full bg-indigo-600/20 blur-3xl" />
        <div className="absolute -right-20 bottom-0 h-96 w-96 rounded-full bg-fuchsia-500/10 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:px-8 lg:py-24">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-indigo-200">
              <Sparkles className="h-3.5 w-3.5" /> New season edit
            </span>
            <h1 className="mt-6 text-balance text-5xl font-black leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
              Everyday essentials, <span className="text-indigo-400">elevated.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-8 text-slate-300 sm:text-lg">
              Discover a curated collection of thoughtfully made products. Beautiful quality,
              honest prices, and a checkout experience that just works.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/shop"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-7 py-4 text-sm font-bold text-slate-950 shadow-lg shadow-slate-950/20 transition hover:-translate-y-0.5 hover:bg-indigo-50"
              >
                Shop the collection <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/about"
                className="inline-flex items-center justify-center rounded-full border border-white/20 px-7 py-4 text-sm font-bold text-white transition hover:border-white/50 hover:bg-white/5"
              >
                Our story
              </Link>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-3 text-xs text-slate-400">
              <span className="flex items-center gap-2">
                <BadgeCheck className="h-4 w-4 text-indigo-400" /> Curated quality
              </span>
              <span className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-indigo-400" /> Secure payments
              </span>
              <span className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-indigo-400" /> Worldwide delivery
              </span>
            </div>
          </div>

          <div className="animate-fade-in relative">
            <div className="absolute -inset-6 rounded-[3rem] bg-gradient-to-tr from-indigo-500/20 to-fuchsia-500/20 blur-2xl" />
            <div className="relative overflow-hidden rounded-[2.5rem] border border-white/10 bg-white/5 p-4 shadow-2xl backdrop-blur">
              <div className="grid aspect-[4/3] place-items-center overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-100 via-white to-indigo-100 text-[10rem]">
                {heroProduct?.image ? (
                  <img
                    src={heroProduct.image}
                    alt={heroProduct.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span aria-hidden="true">{heroProduct?.emoji || '✨'}</span>
                )}
              </div>
              {heroProduct && (
                <div className="flex items-center justify-between gap-4 px-3 pb-2 pt-5 text-slate-900">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">
                      Featured pick
                    </p>
                    <p className="mt-1 text-lg font-bold">{heroProduct.name}</p>
                  </div>
                  <p className="text-lg font-black">{formatMoney(heroProduct.price, heroProduct.currency)}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-slate-100 bg-white">
        <div className="mx-auto grid max-w-7xl gap-4 px-4 py-8 sm:grid-cols-3 sm:px-6 lg:px-8">
          {promises.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex items-center gap-4 rounded-2xl p-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-slate-900">{title}</p>
                <p className="text-xs text-slate-500">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600">Browse</p>
            <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
              Shop by category
            </h2>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 text-sm font-bold text-slate-700 transition hover:text-indigo-600"
          >
            View all products <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.length > 0 ? (
            categories.slice(0, 4).map((category, index) => (
              <Link
                key={category.id}
                href={`/shop?category=${encodeURIComponent(category.name)}`}
                className="group relative overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-slate-50 to-indigo-50/60 p-6 transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg"
              >
                <span className="text-xs font-bold uppercase tracking-widest text-indigo-500">
                  0{index + 1}
                </span>
                <h3 className="mt-8 text-xl font-black text-slate-950">{category.name}</h3>
                <p className="mt-2 line-clamp-2 text-sm text-slate-500">
                  {category.description || 'Explore our selected range.'}
                </p>
                <ArrowRight className="absolute bottom-5 right-5 h-5 w-5 text-slate-400 transition group-hover:translate-x-1 group-hover:text-indigo-600" />
              </Link>
            ))
          ) : (
            ['Essentials', 'Apparel', 'Accessories', 'Home'].map((name, index) => (
              <Link
                key={name}
                href={`/shop?category=${encodeURIComponent(name)}`}
                className="group relative overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-slate-50 to-indigo-50/60 p-6 transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg"
              >
                <span className="text-xs font-bold uppercase tracking-widest text-indigo-500">
                  0{index + 1}
                </span>
                <h3 className="mt-8 text-xl font-black text-slate-950">{name}</h3>
                <p className="mt-2 text-sm text-slate-500">Explore our selected range.</p>
                <ArrowRight className="absolute bottom-5 right-5 h-5 w-5 text-slate-400 transition group-hover:translate-x-1 group-hover:text-indigo-600" />
              </Link>
            ))
          )}
        </div>
      </section>

      <section className="bg-slate-50">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600">
                Customer favorites
              </p>
              <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
                Trending right now
              </h2>
            </div>
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 text-sm font-bold text-slate-700 transition hover:text-indigo-600"
            >
              See everything <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[0, 1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-96 animate-pulse rounded-3xl border border-slate-200 bg-white"
                />
              ))}
            </div>
          ) : products.length > 0 ? (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {products.slice(0, 8).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <p className="text-lg font-bold text-slate-900">No products yet</p>
              <p className="mt-2 text-sm text-slate-500">{message}</p>
              <Link
                href="/dashboard"
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white"
              >
                Add products in dashboard <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 px-6 py-14 text-center text-white sm:px-12 sm:py-16">
          <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
          <Sparkles className="mx-auto h-8 w-8 text-indigo-200" />
          <h2 className="mt-5 text-balance text-3xl font-black tracking-tight sm:text-4xl">
            Ready to find your next favorite?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-indigo-100 sm:text-base">
            Browse the full collection, build your bag, and check out securely in minutes.
          </p>
          <Link
            href="/shop"
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-bold text-indigo-700 shadow-lg transition hover:-translate-y-0.5"
          >
            Explore the shop <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </main>
  );
}

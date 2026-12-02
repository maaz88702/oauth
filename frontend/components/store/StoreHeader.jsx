'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Menu,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Truck,
  UserRound,
  X
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { normalizeCategories } from '@/lib/catalog';
import { useStore } from '@/components/providers/StoreProvider';

const mainLinks = [
  ['Shop all', '/shop'],
  ['New arrivals', '/shop?sort=newest'],
  ['Our story', '/about']
];

export default function StoreHeader() {
  const router = useRouter();
  const { cartCount, setCartOpen, user, authLoading } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    let active = true;

    const loadCategories = async () => {
      try {
        const { ok, data } = await apiFetch('/api/category');

        if (active && ok) {
          setCategories(normalizeCategories(data).slice(0, 4));
        }
      } catch {
        return;
      }
    };

    void loadCategories();

    return () => {
      active = false;
    };
  }, []);

  const submitSearch = (event) => {
    event.preventDefault();
    const query = search.trim();

    router.push(query ? `/shop?q=${encodeURIComponent(query)}` : '/shop');
    setMobileOpen(false);
  };

  const closeMenu = () => setMobileOpen(false);

  return (
    <>
      <div className="bg-slate-950 text-slate-200">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-6 gap-y-1 px-4 py-2 text-[11px] font-medium tracking-wide sm:px-6 lg:px-8">
          <span className="flex items-center gap-1.5">
            <Truck className="h-3.5 w-3.5" /> Free delivery over $75
          </span>
          <span className="hidden items-center gap-1.5 sm:flex">
            <ShieldCheck className="h-3.5 w-3.5" /> Secure Stripe checkout
          </span>
          <span className="flex items-center gap-1.5">
            <RotateCcw className="h-3.5 w-3.5" /> 30-day returns
          </span>
        </div>
      </div>

      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-lg">
        <div className="mx-auto flex h-[76px] max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <Link href="/" onClick={closeMenu} className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-slate-950 text-lg font-black text-white shadow-lg shadow-slate-900/10">
              L
            </span>
            <span className="text-xl font-black tracking-tight text-slate-950">
              LUMA<span className="text-indigo-600">.</span>
            </span>
          </Link>

          <nav aria-label="Main navigation" className="ml-4 hidden items-center gap-1 lg:flex">
            {mainLinks.map(([label, href]) => (
              <Link
                key={href}
                href={href}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-950"
              >
                {label}
              </Link>
            ))}
            {categories.slice(0, 2).map((category) => (
              <Link
                key={category.id}
                href={`/shop?category=${encodeURIComponent(category.name)}`}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-950"
              >
                {category.name}
              </Link>
            ))}
          </nav>

          <form onSubmit={submitSearch} className="relative ml-auto hidden w-full max-w-xs md:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              name="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search products"
              aria-label="Search products"
              className="w-full rounded-full border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-50"
            />
          </form>

          <div className="ml-auto flex items-center gap-1 md:ml-0">
            {user?.role === 'admin' && (
              <Link
                href="/dashboard"
                aria-label="Admin dashboard"
                title="Admin dashboard"
                className="rounded-xl p-2.5 text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700"
              >
                <LayoutDashboard className="h-5 w-5" />
              </Link>
            )}
            <Link
              href={user ? '/account' : '/login'}
              aria-label={user ? 'My account' : 'Sign in'}
              className="rounded-xl p-2.5 text-slate-600 transition hover:bg-slate-100 hover:text-slate-950"
            >
              <UserRound className="h-5 w-5" />
            </Link>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Open shopping bag with ${cartCount} items`}
              className="relative rounded-xl p-2.5 text-slate-600 transition hover:bg-slate-100 hover:text-slate-950"
            >
              <ShoppingBag className="h-5 w-5" />
              {cartCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white">
                  {cartCount > 99 ? '99+' : cartCount}
                </span>
              )}
            </button>
            {!authLoading && !user && (
              <Link
                href="/login"
                className="ml-1 hidden rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 sm:inline-flex"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden sm:px-6">
            <form onSubmit={submitSearch} className="relative mb-4">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                name="mobile-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search products"
                aria-label="Search products"
                className="w-full rounded-full border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-indigo-400 focus:bg-white"
              />
            </form>
            <nav className="grid gap-1 text-sm font-medium text-slate-700">
              {[
                ...mainLinks,
                ['Categories', '/shop#categories'],
                ['My account', '/account'],
                ...(user?.role === 'admin' ? [['Admin dashboard', '/dashboard']] : [])
              ].map(
                ([label, href]) => (
                  <Link
                    key={href}
                    href={href}
                    onClick={closeMenu}
                    className="rounded-lg px-3 py-2.5 transition hover:bg-slate-100"
                  >
                    {label}
                  </Link>
                )
              )}
              {categories.map((category) => (
                <Link
                  key={category.id}
                  href={`/shop?category=${encodeURIComponent(category.name)}`}
                  onClick={closeMenu}
                  className="rounded-lg px-3 py-2.5 text-slate-500 transition hover:bg-slate-100"
                >
                  {category.name}
                </Link>
              ))}
            </nav>
          </div>
        )}
      </header>
    </>
  );
}

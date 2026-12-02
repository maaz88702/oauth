'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  CreditCard,
  Database,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Package,
  ShoppingBag,
  ShoppingCart,
  Tags,
  UsersRound,
  TicketPercent
} from 'lucide-react';
import AdminGuard from '@/components/admin/AdminGuard';
import { useStore } from '@/components/providers/StoreProvider';

const navigation = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/dashboard/products', label: 'Products', icon: Package },
  { href: '/dashboard/orders', label: 'Orders', icon: ShoppingCart },
  { href: '/dashboard/customers', label: 'Customers', icon: UsersRound },
  { href: '/dashboard/categories', label: 'Categories', icon: Tags },
  { href: '/dashboard/payments', label: 'Payments', icon: CreditCard },
  { href: '/dashboard/features', label: 'Features', icon: TicketPercent },
  { href: '/dashboard/records', label: 'Other records', icon: Database }
];

export default function DashboardLayout({ children }) {
  const pathname = usePathname();
  const { user, signOut } = useStore();

  const activeLabel =
    navigation.find((item) => item.href === pathname)?.label ||
    navigation.find((item) => item.href !== '/dashboard' && pathname.startsWith(item.href))?.label ||
    'Overview';

  return (
    <AdminGuard>
      <div className="min-h-[70vh] bg-slate-50/80">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="lg:grid lg:grid-cols-[220px_1fr] lg:gap-8">
            <aside className="mb-7 lg:mb-0">
              <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm lg:sticky lg:top-24">
                <div className="mb-5 flex items-center gap-3 rounded-2xl bg-slate-950 px-3 py-3 text-white">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/10 font-black">
                    A
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-black">Admin panel</p>
                    <p className="truncate text-[11px] text-slate-300">{user?.email}</p>
                  </div>
                </div>

                <nav aria-label="Admin navigation" className="space-y-1">
                  {navigation.map(({ href, label, icon: Icon }) => {
                    const active = href === '/dashboard' ? pathname === href : pathname.startsWith(href);

                    return (
                      <Link
                        key={href}
                        href={href}
                        className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                          active
                            ? 'bg-indigo-50 text-indigo-700'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
                        }`}
                      >
                        <Icon className="h-4 w-4" /> {label}
                      </Link>
                    );
                  })}
                </nav>

                <div className="mt-5 space-y-1 border-t border-slate-100 pt-4">
                  <Link
                    href="/shop"
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
                  >
                    <ExternalLink className="h-4 w-4" /> View storefront
                  </Link>
                  <button
                    type="button"
                    onClick={() => void signOut()}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-rose-50 hover:text-rose-700"
                  >
                    <LogOut className="h-4 w-4" /> Sign out
                  </button>
                </div>
              </div>
            </aside>

            <div className="min-w-0">
              <div className="mb-5 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-400">
                <ShoppingBag className="h-3.5 w-3.5" /> Admin / {activeLabel}
              </div>
              {children}
            </div>
          </div>
        </div>
      </div>
    </AdminGuard>
  );
}

import Link from 'next/link';
import { CreditCard } from 'lucide-react';

const columns = [
  {
    title: 'Shop',
    links: [
      ['All products', '/shop'],
      ['New arrivals', '/shop?sort=newest'],
      ['Categories', '/shop#categories'],
      ['Your bag', '/cart']
    ]
  },
  {
    title: 'Account',
    links: [
      ['Sign in', '/login'],
      ['Create account', '/signup'],
      ['My orders', '/account#orders'],
      ['Admin dashboard', '/dashboard']
    ]
  },
  {
    title: 'Company',
    links: [
      ['Our story', '/about'],
      ['Contact', '/contact'],
      ['Shipping', '/about#shipping'],
      ['Returns', '/about#returns']
    ]
  }
];

export default function StoreFooter() {
  return (
    <footer className="border-t border-slate-800 bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-lg font-black text-slate-950">
                L
              </span>
              <span className="text-xl font-black tracking-tight text-white">
                LUMA<span className="text-indigo-400">.</span>
              </span>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-7 text-slate-400">
              Thoughtfully chosen essentials for everyday life. Secure checkout, fast delivery, and
              support that actually answers.
            </p>
            <div className="mt-5 flex items-center gap-2">
              {['ig', 'f', 'X'].map((label) => (
                <span
                  key={label}
                  className="grid h-9 w-9 place-items-center rounded-full border border-slate-800 text-xs font-bold text-slate-400 transition hover:border-slate-600 hover:text-white"
                >
                  {label}
                </span>
              ))}
            </div>
          </div>

          {columns.map((column) => (
            <div key={column.title}>
              <h3 className="text-sm font-bold uppercase tracking-widest text-white">{column.title}</h3>
              <ul className="mt-4 space-y-3 text-sm">
                {column.links.map(([label, href]) => (
                  <li key={href}>
                    <Link href={href} className="text-slate-400 transition hover:text-white">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-slate-800 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} LUMA Store. All rights reserved.</p>
          <p className="flex items-center gap-2">
            <CreditCard className="h-4 w-4" /> Secure payments by Stripe
          </p>
        </div>
      </div>
    </footer>
  );
}

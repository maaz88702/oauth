'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Boxes,
  CreditCard,
  Package,
  ShoppingCart,
  Tags,
  TrendingUp,
  UsersRound
} from 'lucide-react';
import { readAdmin, formatDate, formatNumber, idOf, labelOf, statusTone } from '@/lib/admin';
import { formatMoney } from '@/lib/catalog';
import { Badge, Card, EmptyState, PageHeader, Table, primaryButtonClass } from '@/components/admin/ui';

const statCards = [
  { key: 'revenue', label: 'Revenue', icon: TrendingUp, money: true },
  { key: 'orders', label: 'Orders', icon: ShoppingCart },
  { key: 'products', label: 'Products', icon: Package },
  { key: 'users', label: 'Customers', icon: UsersRound }
];

const smallStats = [
  { key: 'payments', label: 'Payments', icon: CreditCard },
  { key: 'categories', label: 'Categories', icon: Tags },
  { key: 'carts', label: 'Cart items', icon: Boxes },
  { key: 'orderItems', label: 'Order items', icon: Package }
];

const lastSevenDays = () => {
  const days = [];

  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - offset);
    days.push(date.toISOString().slice(0, 10));
  }

  return days;
};

export default function AdminOverviewPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setData(await readAdmin('/overview', 'Unable to load dashboard data.'));
      setError('');
    } catch (loadError) {
      setError(loadError.message);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const days = lastSevenDays();
  const sales = days.map((day) => {
    const entry = data?.salesByDay?.find((row) => row._id === day);
    return { day, total: Number(entry?.total) || 0, orders: Number(entry?.orders) || 0 };
  });
  const maxSale = Math.max(1, ...sales.map((row) => row.total));

  return (
    <main>
      <PageHeader
        title="Store overview"
        description="A live snapshot of catalog activity, orders and revenue."
        action={
          <Link href="/dashboard/products" className={primaryButtonClass}>
            Manage products
          </Link>
        }
      />

      {error && <div className="mb-5 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

      {!data ? (
        <div className="h-64 animate-pulse rounded-3xl bg-white" />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {statCards.map(({ key, label, icon: Icon, money }) => (
              <div key={key} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wide text-slate-500">{label}</span>
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <p className="mt-4 text-3xl font-black tracking-tight text-slate-950">
                  {money ? formatMoney(data.revenue) : formatNumber(data.stats?.[key])}
                </p>
              </div>
            ))}
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
            <Card title="Sales this week" description="Order totals grouped by day.">
              <div className="flex h-48 items-end gap-3 border-b border-slate-100 pb-2">
                {sales.map((row) => (
                  <div key={row.day} className="flex h-full flex-1 flex-col justify-end gap-2 text-center">
                    <span className="text-[10px] font-bold text-slate-500">
                      {row.total ? formatMoney(row.total) : ''}
                    </span>
                    <div
                      className="mx-auto w-full max-w-10 rounded-t-lg bg-indigo-500 transition-all"
                      style={{ height: `${Math.max(4, (row.total / maxSale) * 100)}%` }}
                      title={`${row.orders} order(s)`}
                    />
                    <span className="text-[10px] font-semibold text-slate-400">
                      {new Date(`${row.day}T00:00:00`).toLocaleDateString(undefined, { weekday: 'short' })}
                    </span>
                  </div>
                ))}
              </div>
            </Card>

            <Card title="Order status" description="Current fulfilment breakdown.">
              <div className="space-y-3">
                {['pending', 'shipped', 'delivered', 'cancelled'].map((status) => (
                  <div key={status} className="flex items-center justify-between gap-3">
                    <Badge tone={statusTone(status)}>{status}</Badge>
                    <strong className="text-sm text-slate-900">
                      {formatNumber(data.ordersByStatus?.[status])}
                    </strong>
                  </div>
                ))}
              </div>
              <div className="mt-5 border-t border-slate-100 pt-4">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Payments</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {['success', 'pending', 'failed'].map((status) => (
                    <Badge key={status} tone={statusTone(status)}>
                      {status}: {formatNumber(data.paymentsByStatus?.[status])}
                    </Badge>
                  ))}
                </div>
              </div>
            </Card>
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
            <Card
              title="Recent orders"
              action={
                <Link href="/dashboard/orders" className="text-xs font-bold text-indigo-600 hover:underline">
                  View all
                </Link>
              }
            >
              <Table
                columns={[
                  {
                    key: '_id',
                    label: 'Order',
                    render: (order) => <span className="font-mono text-xs">#{idOf(order).slice(-8)}</span>
                  },
                  { key: 'user_id', label: 'Customer', render: (order) => labelOf(order.user_id) },
                  { key: 'total_amount', label: 'Total', render: (order) => formatMoney(order.total_amount) },
                  {
                    key: 'status',
                    label: 'Status',
                    render: (order) => <Badge tone={statusTone(order.status)}>{order.status}</Badge>
                  },
                  {
                    key: 'created_at',
                    label: 'Date',
                    render: (order) => formatDate(order.created_at)
                  }
                ]}
                rows={data.recentOrders || []}
                empty={<EmptyState title="No orders yet" description="New store orders will appear here." />}
              />
            </Card>

            <Card
              title="New customers"
              action={
                <Link href="/dashboard/customers" className="text-xs font-bold text-indigo-600 hover:underline">
                  View all
                </Link>
              }
            >
              {data.recentUsers?.length ? (
                <ul className="space-y-3">
                  {data.recentUsers.map((user) => (
                    <li key={idOf(user)} className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 p-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900">{user.name}</p>
                        <p className="truncate text-xs text-slate-500">{user.email}</p>
                      </div>
                      <Badge tone={statusTone(user.role)}>{user.role}</Badge>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState title="No customers yet" />
              )}
            </Card>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {smallStats.map(({ key, label, icon: Icon }) => (
              <div key={key} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-slate-100 text-slate-600">
                  <Icon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs text-slate-500">{label}</p>
                  <p className="text-lg font-black text-slate-950">{formatNumber(data.stats?.[key])}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </main>
  );
}

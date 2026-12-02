'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { PageHeader, Card, Table, Badge, Field, inputClass, primaryButtonClass, Alert } from '@/components/admin/ui';

export default function AdminFeaturesPage() {
  const [coupons, setCoupons] = useState([]);
  const [report, setReport] = useState(null);
  const [logs, setLogs] = useState([]);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ code: '', type: 'percent', value: '', minOrder: '', expiresAt: '' });

  const load = useCallback(async () => {
    try {
      const [couponResult, reportResult, auditResult] = await Promise.all([
        apiFetch('/api/features/coupons'),
        apiFetch('/api/features/reports/sales'),
        apiFetch('/api/features/audit')
      ]);
      if (couponResult.ok) setCoupons(couponResult.data.items || []);
      if (reportResult.ok) setReport(reportResult.data);
      if (auditResult.ok) setLogs(auditResult.data.items || []);
    } catch (loadError) {
      setError(loadError.message);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const createCoupon = async (event) => {
    event.preventDefault();
    setError('');
    const result = await apiFetch('/api/features/coupons', {
      method: 'POST',
      body: JSON.stringify(form)
    });
    if (!result.ok) {
      setError(result.data?.message || 'Unable to create coupon.');
      return;
    }
    setForm({ code: '', type: 'percent', value: '', minOrder: '', expiresAt: '' });
    await load();
  };

  const exportCsv = () => {
    const rows = (report?.orders || []).map((order) => [
      String(order._id), order.user_id?.email || '', String(order.total_amount), order.status, order.payment_status
    ]);
    const csv = [['Order', 'Customer', 'Total', 'Status', 'Payment'], ...rows]
      .map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sales-report.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main>
      <PageHeader title="Features" description="Coupons, sales reports, low-stock alerts and audit activity." />
      <Alert message={error} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Create coupon">
          <form onSubmit={createCoupon} className="space-y-3">
            <Field label="Code">
              <input value={form.code} onChange={(event) => setForm((current) => ({ ...current, code: event.target.value }))} required className={inputClass} placeholder="SAVE20" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Type">
                <select value={form.type} onChange={(event) => setForm((current) => ({ ...current, type: event.target.value }))} className={inputClass}>
                  <option value="percent">Percent</option>
                  <option value="fixed">Fixed amount</option>
                </select>
              </Field>
              <Field label="Value">
                <input type="number" min="0" value={form.value} onChange={(event) => setForm((current) => ({ ...current, value: event.target.value }))} required className={inputClass} />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Minimum order">
                <input type="number" min="0" value={form.minOrder} onChange={(event) => setForm((current) => ({ ...current, minOrder: event.target.value }))} className={inputClass} />
              </Field>
              <Field label="Expiry">
                <input type="datetime-local" value={form.expiresAt} onChange={(event) => setForm((current) => ({ ...current, expiresAt: event.target.value }))} className={inputClass} />
              </Field>
            </div>
            <button type="submit" className={primaryButtonClass}>Create coupon</button>
          </form>
        </Card>

        <Card title="Sales report" action={<button type="button" onClick={exportCsv} className="text-xs font-bold text-indigo-600">Export CSV</button>}>
          {report ? (
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Paid revenue</p><p className="mt-2 text-2xl font-black">${Number(report.revenue.paid || 0).toFixed(2)}</p></div>
              <div className="rounded-2xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Orders</p><p className="mt-2 text-2xl font-black">{report.orders.length}</p></div>
              <div className="col-span-2 rounded-2xl bg-rose-50 p-4"><p className="text-xs text-rose-700">Low stock</p><p className="mt-2 text-sm font-bold">{report.lowStock.map((item) => `${item.name} (${item.stock})`).join(', ') || 'No low-stock products'}</p></div>
            </div>
          ) : <p className="text-sm text-slate-500">Loading report...</p>}
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Coupons">
          <Table
            columns={[
              { key: 'code', label: 'Code' },
              { key: 'value', label: 'Value', render: (coupon) => `${coupon.value}${coupon.type === 'percent' ? '%' : ' USD'}` },
              { key: 'active', label: 'Status', render: (coupon) => <Badge tone={coupon.active ? 'emerald' : 'rose'}>{coupon.active ? 'active' : 'disabled'}</Badge> }
            ]}
            rows={coupons}
          />
        </Card>
        <Card title="Audit log">
          <Table
            columns={[
              { key: 'action', label: 'Action' },
              { key: 'entity', label: 'Entity' },
              { key: 'actorId', label: 'Actor', render: (log) => log.actorId?.email || 'System' }
            ]}
            rows={logs}
          />
        </Card>
      </div>
    </main>
  );
}

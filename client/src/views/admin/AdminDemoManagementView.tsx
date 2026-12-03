import React, { useState, useEffect } from 'react';
import { request, formatPaise } from '../../api/client';
import {
  Database,
  Store,
  Package,
  Users,
  Bike,
  ShoppingBag,
  RotateCcw,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';

export const AdminDemoManagementView: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [resetting, setResetting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadDemoOverview = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await request<any>('/admin/demo/overview');
      setData(res);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to load DEMO environment overview');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDemoOverview();
  }, []);

  const handleResetDemo = async () => {
    if (!window.confirm('Reset DEMO sandbox orders, cart items, and demo stock? LIVE data will NOT be touched.')) {
      return;
    }
    setResetting(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const res = await request<any>('/admin/demo/reset', { method: 'POST', body: '{}' });
      setStatusMsg(res.message || 'DEMO sandbox reset completed safely without touching LIVE records.');
      await loadDemoOverview();
    } catch (err: any) {
      setErrorMsg(err?.message || 'DEMO reset failed');
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Database className="w-5 h-5 text-amber-600" />
            <h2 className="text-lg font-black text-slate-900">DEMO Marketplace Management</h2>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                data?.demoEnabled
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                  : 'bg-rose-100 text-rose-800 border border-rose-200'
              }`}
            >
              {data?.demoEnabled ? 'DEMO ENABLED (STAGING)' : 'DEMO DISABLED'}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Monitor synthetic demo merchants, stores, 500 demo products, demo customers, riders, and reset sandbox state safely.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadDemoOverview}
            className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <button
            onClick={handleResetDemo}
            disabled={resetting || !data?.demoEnabled}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 text-xs font-black flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" /> {resetting ? 'Resetting...' : 'Reset DEMO Sandbox'}
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" /> {errorMsg}
        </div>
      )}

      {/* Counts Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Demo Merchants', value: data?.counts?.merchants ?? 0, icon: <Users className="w-4 h-4 text-indigo-600" /> },
          { label: 'Demo Stores', value: data?.counts?.stores ?? 0, icon: <Store className="w-4 h-4 text-emerald-600" /> },
          { label: 'Demo Products', value: data?.counts?.products ?? 0, icon: <Package className="w-4 h-4 text-amber-600" /> },
          { label: 'Demo Orders', value: data?.counts?.orders ?? 0, icon: <ShoppingBag className="w-4 h-4 text-sky-600" /> },
          { label: 'Demo Customers', value: data?.counts?.customers ?? 0, icon: <Users className="w-4 h-4 text-purple-600" /> },
          { label: 'Demo Riders', value: data?.counts?.riders ?? 0, icon: <Bike className="w-4 h-4 text-teal-600" /> },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase text-slate-400">{kpi.label}</span>
              {kpi.icon}
            </div>
            <div className="text-2xl font-black text-slate-900">{kpi.value}</div>
          </div>
        ))}
      </div>

      {/* Isolation Health Banner */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center justify-between text-xs text-emerald-900">
        <div className="flex items-center gap-2 font-bold">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>LIVE Catalogue Protection Active: {data?.counts?.liveProductsProtected ?? 0} non-DEMO records isolated from DEMO reset.</span>
        </div>
        <span className="font-mono text-[11px] font-bold">ENV: {data?.environment || 'staging'}</span>
      </div>

      {/* Demo Stores Table */}
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 font-black text-sm text-slate-900">
          Demo Indore Stores ({data?.stores?.length || 0})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 uppercase font-black">
              <tr>
                <th className="px-5 py-3">Store ID</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Products</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data?.stores || []).map((s: any) => (
                <tr key={s.id}>
                  <td className="px-5 py-3 font-mono text-[11px] text-slate-500">{s.id}</td>
                  <td className="px-4 py-3 font-bold text-slate-900">{s.name}</td>
                  <td className="px-4 py-3 font-bold">{s._count?.products ?? 0}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black">
                      {s.isOpen ? 'OPEN' : 'CLOSED'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Demo Orders */}
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 font-black text-sm text-slate-900">
          Recent Demo Orders ({data?.recentOrders?.length || 0})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 uppercase font-black">
              <tr>
                <th className="px-5 py-3">Order Number</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data?.recentOrders || []).map((o: any) => (
                <tr key={o.id}>
                  <td className="px-5 py-3 font-mono font-bold text-slate-900">{o.orderNumber}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-black">
                      {o.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold">{o.paymentMethod} ({o.paymentStatus})</td>
                  <td className="px-4 py-3 font-black">{formatPaise(o.totalPaidPaise)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

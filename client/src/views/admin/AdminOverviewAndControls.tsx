import React, { useEffect, useState } from 'react';
import { formatPaise, request } from '../../api/client';
import {
  ShoppingBag,
  Store,
  Users,
  Package,
  TrendingUp,
  DollarSign,
  AlertCircle,
  Bike,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Tag,
  Boxes,
  Ticket,
  Settings,
  Shield,
  FileText,
  Plus
} from 'lucide-react';

export const AdminOverviewView: React.FC<{
  onNavigate: (section: string) => void;
  onApproveMerchant: (storeId: string, isVerified: boolean) => Promise<void>;
}> = ({ onNavigate, onApproveMerchant }) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const loadOverview = () => {
    setLoading(true);
    request<any>('/admin/console/overview')
      .then((res) => setData(res))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOverview();
  }, []);

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const kpis = data?.kpis || {};
  const cards = [
    { label: 'Total Orders', value: kpis.totalOrders ?? 0, icon: <ShoppingBag className="w-4 h-4 text-amber-600" />, onClick: () => onNavigate('orders') },
    { label: 'Total Merchants', value: kpis.totalMerchants ?? 0, icon: <Store className="w-4 h-4 text-emerald-600" />, onClick: () => onNavigate('merchant_directory') },
    { label: 'Active Customers', value: kpis.activeCustomers ?? 0, icon: <Users className="w-4 h-4 text-sky-600" />, onClick: () => onNavigate('customer_directory') },
    { label: 'Total Products', value: kpis.totalProducts ?? 0, icon: <Package className="w-4 h-4 text-indigo-600" />, onClick: () => onNavigate('catalogue_environments') },
    { label: 'Gross Merchandise Value', value: formatPaise(kpis.gmvPaise ?? 0), icon: <TrendingUp className="w-4 h-4 text-forest-700" />, onClick: () => onNavigate('revenue_dashboard') },
    { label: 'Platform Revenue', value: formatPaise(kpis.platformRevenuePaise ?? 0), icon: <DollarSign className="w-4 h-4 text-emerald-700" />, onClick: () => onNavigate('ledger') },
    { label: 'Pending Merchant Approvals', value: kpis.pendingApprovals ?? 0, icon: <AlertCircle className="w-4 h-4 text-rose-600" />, onClick: () => onNavigate('merchant_approvals') },
    { label: 'Active Delivery Partners', value: kpis.activeDeliveryPartners ?? 0, icon: <Bike className="w-4 h-4 text-blue-600" />, onClick: () => onNavigate('control_tower') },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
            Marketplace Overview
            {kpis.isDemoMode && (
              <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                Demo Data Active
              </span>
            )}
          </h2>
          <p className="text-xs text-slate-500">Live operational telemetry from D1 across Indore</p>
        </div>
        <button
          type="button"
          onClick={loadOverview}
          className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {/* 8 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <button
            key={c.label}
            type="button"
            onClick={c.onClick}
            className="text-left bg-white p-5 rounded-2xl border border-slate-200/90 hover:border-amber-400 shadow-2xs transition cursor-pointer space-y-2"
          >
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <span>{c.label}</span>
              {c.icon}
            </div>
            <div className="text-2xl font-black text-slate-900">{c.value}</div>
          </button>
        ))}
      </div>

      {/* Operational Sections Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Approvals */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900">Pending Merchant Approvals</h3>
            <button onClick={() => onNavigate('merchant_approvals')} className="text-xs font-bold text-forest-800 hover:underline cursor-pointer">View All</button>
          </div>
          {(data?.pendingMerchants || []).length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">No pending merchant approvals.</p>
          ) : (
            <div className="space-y-2">
              {(data?.pendingMerchants || []).map((m: any) => (
                <div key={m.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-bold text-slate-900">{m.name}</p>
                    <p className="text-[11px] text-slate-500">{m.category} • {m.city}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => { if (confirm(`Approve ${m.name}?`)) onApproveMerchant(m.id, true).then(loadOverview); }}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => { if (confirm(`Reject ${m.name}?`)) onApproveMerchant(m.id, false).then(loadOverview); }}
                      className="px-2.5 py-1 rounded-lg bg-rose-100 text-rose-700 font-bold cursor-pointer"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Orders */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900">Recent Orders</h3>
            <button onClick={() => onNavigate('orders')} className="text-xs font-bold text-forest-800 hover:underline cursor-pointer">Manage Orders</button>
          </div>
          {(data?.recentOrders || []).length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">No orders recorded yet.</p>
          ) : (
            <div className="space-y-2">
              {(data?.recentOrders || []).slice(0, 5).map((o: any) => (
                <div key={o.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-bold text-slate-900">{o.orderNumber}</p>
                    <p className="text-[11px] text-slate-500">{o.storeName || 'EveryBazaar Store'}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-black text-slate-900">{formatPaise(o.totalPaise)}</p>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">{o.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Low Inventory Alerts */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900">Low Inventory Alerts (≤ 15 units)</h3>
            <button onClick={() => onNavigate('inventory')} className="text-xs font-bold text-forest-800 hover:underline cursor-pointer">Manage Stock</button>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {(data?.lowInventoryAlerts || []).map((p: any) => (
              <div key={p.id} className="p-2.5 rounded-xl bg-rose-50/60 border border-rose-100 flex items-center justify-between text-xs">
                <div className="min-w-0">
                  <p className="font-bold text-slate-900 truncate">{p.name}</p>
                  <p className="text-[11px] text-slate-500">{p.category} • {p.storeName}</p>
                </div>
                <span className="px-2 py-0.5 rounded-lg bg-rose-100 text-rose-800 font-black shrink-0">{p.stock} left</span>
              </div>
            ))}
          </div>
        </div>

        {/* Merchant Performance & Platform Activity */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900">Merchant Performance &amp; Audit Activity</h3>
            <button onClick={() => onNavigate('audit_logs')} className="text-xs font-bold text-forest-800 hover:underline cursor-pointer">Audit Logs</button>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {(data?.merchantPerformance || []).slice(0, 5).map((mp: any) => (
              <div key={mp.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                <div>
                  <p className="font-bold text-slate-900">{mp.name}</p>
                  <p className="text-[11px] text-slate-500">{mp.category} • {mp.orderCount} orders</p>
                </div>
                <span className="font-black text-forest-800">{formatPaise(mp.gmvPaise)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const AdminBrandsView: React.FC = () => {
  const [brands, setBrands] = useState<any[]>([]);
  useEffect(() => {
    request<{ brands: any[] }>('/admin/console/brands').then((r) => setBrands(r.brands || [])).catch(() => {});
  }, []);
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
      <div className="flex items-center gap-2">
        <Tag className="w-5 h-5 text-amber-600" />
        <h2 className="text-lg font-black text-slate-900">Brands Management ({brands.length})</h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {brands.map((b) => (
          <div key={b.brandName} className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between text-xs">
            <div>
              <p className="font-black text-slate-900">{b.brandName}</p>
              <p className="text-slate-500">{b.productCount} products • {b.totalStock} units</p>
            </div>
            <span className="font-bold text-forest-800">Avg {formatPaise(b.avgPricePaise || 0)}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AdminInventoryView: React.FC = () => {
  const [products, setProducts] = useState<any[]>([]);
  const load = () => request<{ products: any[] }>('/admin/console/inventory').then((r) => setProducts(r.products || [])).catch(() => {});
  useEffect(() => { load(); }, []);

  const updateStock = async (p: any, nextStock: number, nextAvail: boolean) => {
    await request(`/admin/console/inventory/${p.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ stock: nextStock, isAvailable: nextAvail }),
    });
    load();
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Boxes className="w-5 h-5 text-indigo-600" />
          <h2 className="text-lg font-black text-slate-900">Inventory Management</h2>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 uppercase font-bold">
            <tr>
              <th className="p-3">Product</th>
              <th className="p-3">Category</th>
              <th className="p-3">Merchant</th>
              <th className="p-3">Stock</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {products.map((p) => (
              <tr key={p.id}>
                <td className="p-3 font-bold text-slate-900">{p.name}</td>
                <td className="p-3 text-slate-500">{p.category}</td>
                <td className="p-3 text-slate-600">{p.storeName}</td>
                <td className="p-3 font-black">{p.stock}</td>
                <td className="p-3 flex items-center gap-2">
                  <button onClick={() => updateStock(p, Number(p.stock) + 20, true)} className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 font-bold cursor-pointer">+20 Stock</button>
                  <button onClick={() => updateStock(p, p.stock, !p.isAvailable)} className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold cursor-pointer">
                    {p.isAvailable ? 'Disable' : 'Enable'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AdminCouponsView: React.FC = () => {
  const [coupons, setCoupons] = useState<any[]>([]);
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [discountValue, setDiscountValue] = useState(10);

  const load = () => request<{ coupons: any[] }>('/admin/console/coupons').then((r) => setCoupons(r.coupons || [])).catch(() => {});
  useEffect(() => { load(); }, []);

  const createCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code || !title) return;
    await request('/admin/console/coupons', {
      method: 'POST',
      body: JSON.stringify({ code, title, discountType: 'PERCENT', discountValue }),
    });
    setCode('');
    setTitle('');
    load();
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
      <div className="flex items-center gap-2">
        <Ticket className="w-5 h-5 text-amber-600" />
        <h2 className="text-lg font-black text-slate-900">Pricing, Promotions &amp; Coupons</h2>
      </div>
      <form onSubmit={createCoupon} className="flex flex-wrap gap-2 bg-slate-50 p-4 rounded-xl border border-slate-200">
        <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Code (e.g. INDORE20)" className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs" />
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Promotion title" className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs flex-1 min-w-[200px]" />
        <input type="number" value={discountValue} onChange={(e) => setDiscountValue(Number(e.target.value))} className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs w-24" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-forest-900 text-white text-xs font-black flex items-center gap-1 cursor-pointer">
          <Plus className="w-3.5 h-3.5" /> Create Coupon
        </button>
      </form>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {coupons.map((c) => (
          <div key={c.id} className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 flex items-center justify-between text-xs">
            <div>
              <span className="font-black text-amber-950 bg-amber-200 px-2 py-0.5 rounded-md">{c.code}</span>
              <p className="font-bold text-slate-800 mt-1">{c.title}</p>
            </div>
            <span className="font-black text-forest-800">
              {c.discountType === 'FLAT' ? formatPaise(c.discountValue) : `${c.discountValue}% OFF`}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AdminCustomersView: React.FC<{ title?: string }> = ({ title = 'Customer Management' }) => {
  const [customers, setCustomers] = useState<any[]>([]);
  useEffect(() => {
    request<{ customers: any[] }>('/admin/console/customers').then((r) => setCustomers(r.customers || [])).catch(() => {});
  }, []);
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
      <div className="flex items-center gap-2">
        <Users className="w-5 h-5 text-sky-600" />
        <h2 className="text-lg font-black text-slate-900">{title} ({customers.length})</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 uppercase font-bold">
            <tr>
              <th className="p-3">Customer</th>
              <th className="p-3">Contact</th>
              <th className="p-3">Orders</th>
              <th className="p-3">Total Spend</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {customers.map((c) => (
              <tr key={c.id}>
                <td className="p-3 font-bold text-slate-900">{c.name}</td>
                <td className="p-3 text-slate-600">{c.phone || c.email}</td>
                <td className="p-3 font-bold">{c.orderCount}</td>
                <td className="p-3 font-black text-forest-800">{formatPaise(c.totalSpendPaise || 0)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AdminSystemControlsView: React.FC<{ section: string }> = ({ section }) => {
  const [adminUsers, setAdminUsers] = useState<any[]>([]);
  const [settings, setSettings] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);

  const load = () => {
    request<{ adminUsers: any[] }>('/admin/console/admin-users').then((r) => setAdminUsers(r.adminUsers || [])).catch(() => {});
    request<{ settings: any[] }>('/admin/console/settings').then((r) => setSettings(r.settings || [])).catch(() => {});
    request<{ logs: any[] }>('/admin/console/audit-logs').then((r) => setLogs(r.logs || [])).catch(() => {});
  };
  useEffect(() => { load(); }, []);

  const updateSetting = async (key: string, value: string) => {
    if (!confirm(`Update system setting "${key}" to "${value}"?`)) return;
    await request('/admin/console/settings', { method: 'PUT', body: JSON.stringify({ key, value }) });
    load();
  };

  const changeRole = async (id: string, role: string) => {
    if (!confirm(`Change admin role to ${role}?`)) return;
    await request(`/admin/console/admin-users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) });
    load();
  };

  return (
    <div className="space-y-6">
      {(section === 'admin_users' || section === 'roles_permissions') && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-amber-600" />
            <h2 className="text-lg font-black text-slate-900">Admin Users &amp; Role-Based Access Control</h2>
          </div>
          <div className="space-y-2">
            {adminUsers.map((u) => (
              <div key={u.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-black text-slate-900">{u.name}</p>
                  <p className="text-slate-500">{u.email} • {u.phone}</p>
                </div>
                <select
                  value={u.role}
                  onChange={(e) => changeRole(u.id, e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white font-bold"
                >
                  <option value="ADMIN">SUPER_ADMIN (ADMIN)</option>
                  <option value="OPERATIONS_ADMIN">OPERATIONS_ADMIN</option>
                  <option value="CATALOGUE_ADMIN">CATALOGUE_ADMIN</option>
                  <option value="FINANCE_ADMIN">FINANCE_ADMIN</option>
                </select>
              </div>
            ))}
          </div>
        </div>
      )}

      {(section === 'system_settings' || section === 'notifications_admin') && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-slate-700" />
            <h2 className="text-lg font-black text-slate-900">Marketplace System Settings</h2>
          </div>
          <div className="space-y-3">
            {settings.map((s) => (
              <div key={s.key} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-black text-slate-900">{s.key}</p>
                  <p className="text-slate-500">{s.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = prompt(`New value for ${s.key}:`, s.value);
                    if (next !== null) updateSetting(s.key, next);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-white border border-slate-300 font-bold cursor-pointer"
                >
                  {s.value} (Edit)
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {(section === 'audit_logs' || section === 'activity_logs') && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-forest-700" />
            <h2 className="text-lg font-black text-slate-900">Admin Audit History ({logs.length})</h2>
          </div>
          <div className="space-y-2 max-h-[500px] overflow-y-auto">
            {logs.map((l) => (
              <div key={l.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                <div>
                  <span className="font-black text-slate-900">{l.action}</span>
                  <span className="text-slate-500 ml-2">{l.targetType}: {l.targetId}</span>
                  {l.details && <p className="text-[11px] text-slate-500 mt-0.5">{l.details}</p>}
                </div>
                <div className="text-right text-[11px] text-slate-400">
                  <p>{l.actorEmail}</p>
                  <p>{new Date(l.createdAt).toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

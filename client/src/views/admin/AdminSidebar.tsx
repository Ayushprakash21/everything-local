import React from 'react';
import {
  LayoutDashboard,
  TrendingUp,
  Activity,
  ShoppingBag,
  Package,
  Layers,
  Tag,
  Sparkles,
  Boxes,
  Percent,
  Ticket,
  Store,
  Building2,
  Shield,
  ShieldCheck,
  CheckSquare,
  Award,
  Sliders,
  Users,
  UserCheck,
  Headphones,
  Star,
  AlertTriangle,
  Radio,
  Bike,
  Route,
  MapPin,
  DollarSign,
  Clock,
  Wallet,
  CreditCard,
  RotateCcw,
  Landmark,
  FileSpreadsheet,
  ShoppingCart,
  UtensilsCrossed,
  HeartPulse,
  Milk,
  Cake,
  Wrench,
  Briefcase,
  UserCog,
  KeyRound,
  Settings,
  Plug,
  Bell,
  FileText,
  Database,
  ChevronDown,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  X
} from 'lucide-react';

export interface AdminNavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: string | number;
  requiredRole?: 'SUPER_ADMIN' | 'OPERATIONS_ADMIN' | 'CATALOGUE_ADMIN' | 'FINANCE_ADMIN';
}

export interface AdminNavGroup {
  id: string;
  label: string;
  items: AdminNavItem[];
}

export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    id: 'dashboard',
    label: 'DASHBOARD',
    items: [
      { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4 shrink-0" /> },
      { id: 'analytics', label: 'Analytics', icon: <TrendingUp className="w-4 h-4 shrink-0" /> },
      { id: 'activity_logs', label: 'Activity Logs', icon: <Activity className="w-4 h-4 shrink-0" /> },
    ],
  },
  {
    id: 'marketplace',
    label: 'MARKETPLACE MANAGEMENT',
    items: [
      { id: 'orders', label: 'Orders Management', icon: <ShoppingBag className="w-4 h-4 shrink-0" />, requiredRole: 'OPERATIONS_ADMIN' },
      { id: 'catalogue_environments', label: 'Product Catalogue', icon: <Package className="w-4 h-4 shrink-0" />, requiredRole: 'CATALOGUE_ADMIN' },
      { id: 'categories', label: 'Categories & Subcategories', icon: <Layers className="w-4 h-4 shrink-0" />, requiredRole: 'CATALOGUE_ADMIN' },
      { id: 'food_categories', label: 'Food Categories (48)', icon: <Sparkles className="w-4 h-4 shrink-0" />, requiredRole: 'CATALOGUE_ADMIN' },
      { id: 'healthcare_management', label: 'Healthcare & Doctors', icon: <Shield className="w-4 h-4 shrink-0" />, requiredRole: 'OPERATIONS_ADMIN' },
      { id: 'brands', label: 'Brands Management', icon: <Tag className="w-4 h-4 shrink-0" />, requiredRole: 'CATALOGUE_ADMIN' },
      { id: 'product_imagery', label: 'Product Image Studio', icon: <Sparkles className="w-4 h-4 shrink-0" />, requiredRole: 'CATALOGUE_ADMIN' },
      { id: 'inventory', label: 'Inventory Management', icon: <Boxes className="w-4 h-4 shrink-0" />, requiredRole: 'CATALOGUE_ADMIN' },
      { id: 'pricing_promotions', label: 'Pricing & Promotions', icon: <Percent className="w-4 h-4 shrink-0" />, requiredRole: 'CATALOGUE_ADMIN' },
      { id: 'coupons', label: 'Coupons & Offers', icon: <Ticket className="w-4 h-4 shrink-0" />, requiredRole: 'CATALOGUE_ADMIN' },
    ],
  },
  {
    id: 'merchants',
    label: 'MERCHANT MANAGEMENT',
    items: [
      { id: 'merchant_directory', label: 'Merchant Directory', icon: <Store className="w-4 h-4 shrink-0" />, requiredRole: 'OPERATIONS_ADMIN' },
      { id: 'onboarding', label: 'Merchant Onboarding', icon: <Building2 className="w-4 h-4 shrink-0" />, requiredRole: 'OPERATIONS_ADMIN' },
      { id: 'merchant_verification', label: 'Merchant Verification', icon: <ShieldCheck className="w-4 h-4 shrink-0" />, requiredRole: 'OPERATIONS_ADMIN' },
      { id: 'merchant_approvals', label: 'Merchant Approvals', icon: <CheckSquare className="w-4 h-4 shrink-0" />, requiredRole: 'OPERATIONS_ADMIN' },
      { id: 'merchant_performance', label: 'Merchant Performance', icon: <Award className="w-4 h-4 shrink-0" />, requiredRole: 'OPERATIONS_ADMIN' },
      { id: 'merchant_commissions', label: 'Merchant Commission Config', icon: <Sliders className="w-4 h-4 shrink-0" />, requiredRole: 'FINANCE_ADMIN' },
    ],
  },
  {
    id: 'customers',
    label: 'CUSTOMER MANAGEMENT',
    items: [
      { id: 'customer_directory', label: 'Customer Directory', icon: <Users className="w-4 h-4 shrink-0" />, requiredRole: 'OPERATIONS_ADMIN' },
      { id: 'customer_accounts', label: 'Customer Accounts', icon: <UserCheck className="w-4 h-4 shrink-0" />, requiredRole: 'OPERATIONS_ADMIN' },
      { id: 'customer_support', label: 'Customer Support', icon: <Headphones className="w-4 h-4 shrink-0" />, requiredRole: 'OPERATIONS_ADMIN' },
      { id: 'reviews_ratings', label: 'Reviews & Ratings', icon: <Star className="w-4 h-4 shrink-0" />, requiredRole: 'OPERATIONS_ADMIN' },
      { id: 'complaints_disputes', label: 'Complaints & Disputes', icon: <AlertTriangle className="w-4 h-4 shrink-0" />, requiredRole: 'OPERATIONS_ADMIN' },
    ],
  },
  {
    id: 'delivery',
    label: 'DELIVERY OPERATIONS',
    items: [
      { id: 'control_tower', label: 'Dispatch Control Tower', icon: <Radio className="w-4 h-4 shrink-0" />, requiredRole: 'OPERATIONS_ADMIN' },
      { id: 'delivery_partners', label: 'Delivery Partners', icon: <Bike className="w-4 h-4 shrink-0" />, requiredRole: 'OPERATIONS_ADMIN' },
      { id: 'delivery_assignments', label: 'Delivery Assignments', icon: <Route className="w-4 h-4 shrink-0" />, requiredRole: 'OPERATIONS_ADMIN' },
      { id: 'delivery_operations', label: 'Serviceable Areas', icon: <MapPin className="w-4 h-4 shrink-0" />, requiredRole: 'OPERATIONS_ADMIN' },
      { id: 'delivery_pricing', label: 'Delivery Pricing', icon: <DollarSign className="w-4 h-4 shrink-0" />, requiredRole: 'FINANCE_ADMIN' },
      { id: 'delivery_sla', label: 'Delivery SLA Config', icon: <Clock className="w-4 h-4 shrink-0" />, requiredRole: 'OPERATIONS_ADMIN' },
    ],
  },
  {
    id: 'financial',
    label: 'FINANCIAL MANAGEMENT',
    items: [
      { id: 'revenue_dashboard', label: 'Revenue Dashboard', icon: <Wallet className="w-4 h-4 shrink-0" />, requiredRole: 'FINANCE_ADMIN' },
      { id: 'settlements', label: 'Commission Management', icon: <Percent className="w-4 h-4 shrink-0" />, requiredRole: 'FINANCE_ADMIN' },
      { id: 'ledger', label: 'Payment Transactions', icon: <CreditCard className="w-4 h-4 shrink-0" />, requiredRole: 'FINANCE_ADMIN' },
      { id: 'refund_management', label: 'Refund Management', icon: <RotateCcw className="w-4 h-4 shrink-0" />, requiredRole: 'FINANCE_ADMIN' },
      { id: 'settlements_payouts', label: 'Settlements & Payouts', icon: <Landmark className="w-4 h-4 shrink-0" />, requiredRole: 'FINANCE_ADMIN' },
      { id: 'financial_reports', label: 'Financial Reports', icon: <FileSpreadsheet className="w-4 h-4 shrink-0" />, requiredRole: 'FINANCE_ADMIN' },
    ],
  },
  {
    id: 'verticals',
    label: 'BUSINESS VERTICALS',
    items: [
      { id: 'vertical_retail', label: 'Retail', icon: <ShoppingCart className="w-4 h-4 shrink-0" /> },
      { id: 'vertical_food', label: 'Food & Restaurants', icon: <UtensilsCrossed className="w-4 h-4 shrink-0" /> },
      { id: 'pharmacies', label: 'Pharmacy', icon: <HeartPulse className="w-4 h-4 shrink-0" /> },
      { id: 'vertical_dairy', label: 'Local Dairy', icon: <Milk className="w-4 h-4 shrink-0" /> },
      { id: 'vertical_sweets', label: 'Sweet Shops & Bakeries', icon: <Cake className="w-4 h-4 shrink-0" /> },
      { id: 'services', label: 'Services', icon: <Wrench className="w-4 h-4 shrink-0" /> },
      { id: 'wholesale', label: 'Wholesale', icon: <Briefcase className="w-4 h-4 shrink-0" /> },
    ],
  },
  {
    id: 'system',
    label: 'SYSTEM ADMINISTRATION',
    items: [
      { id: 'admin_users', label: 'Admin Users', icon: <UserCog className="w-4 h-4 shrink-0" />, requiredRole: 'SUPER_ADMIN' },
      { id: 'roles_permissions', label: 'Roles & Permissions', icon: <KeyRound className="w-4 h-4 shrink-0" />, requiredRole: 'SUPER_ADMIN' },
      { id: 'system_settings', label: 'System Settings', icon: <Settings className="w-4 h-4 shrink-0" />, requiredRole: 'SUPER_ADMIN' },
      { id: 'app_releases', label: 'API & App Releases', icon: <Plug className="w-4 h-4 shrink-0" />, requiredRole: 'SUPER_ADMIN' },
      { id: 'notifications_admin', label: 'Notifications', icon: <Bell className="w-4 h-4 shrink-0" /> },
      { id: 'audit_logs', label: 'Audit Logs', icon: <FileText className="w-4 h-4 shrink-0" /> },
      { id: 'demo_environment', label: 'Demo Environment Mgmt', icon: <Database className="w-4 h-4 shrink-0" />, requiredRole: 'SUPER_ADMIN' },
    ],
  },
];

interface AdminSidebarProps {
  activeSection: string;
  onSelectSection: (id: string) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  expandedGroups: Record<string, boolean>;
  onToggleGroup: (groupId: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  user: { name?: string; email?: string; role?: string } | null;
  onLogout: () => void;
  badges?: Record<string, number>;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  activeSection,
  onSelectSection,
  collapsed,
  onToggleCollapse,
  expandedGroups,
  onToggleGroup,
  mobileOpen,
  onCloseMobile,
  user,
  onLogout,
  badges = {},
}) => {
  const sidebarBody = (isMobile: boolean) => (
    <div className="flex flex-col h-full bg-slate-950 text-slate-200 select-none">
      {/* Sidebar Top Brand & Collapse Toggle */}
      <div className="h-14 px-3 border-b border-slate-800/90 flex items-center justify-between shrink-0">
        {(!collapsed || isMobile) && (
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-amber-400 text-slate-950 flex items-center justify-center font-black text-xs shrink-0">
              EB
            </div>
            <div className="min-w-0">
              <p className="text-xs font-black text-white truncate leading-tight">Admin Console</p>
              <p className="text-[10px] text-amber-400 font-bold truncate">INDORE HUB</p>
            </div>
          </div>
        )}
        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close admin sidebar"
            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="w-8 h-8 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 flex items-center justify-center text-slate-300 cursor-pointer mx-auto"
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* Independent Vertically Scrolling Nav Groups */}
      <nav aria-label="Admin sidebar navigation" className="flex-1 overflow-y-auto py-3 px-2 space-y-2">
        {ADMIN_NAV_GROUPS.map((group) => {
          const isOpen = expandedGroups[group.id] !== false;
          return (
            <div key={group.id} className="space-y-0.5">
              {(!collapsed || isMobile) ? (
                <button
                  type="button"
                  onClick={() => onToggleGroup(group.id)}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400 hover:text-white cursor-pointer"
                >
                  <span className="truncate">{group.label}</span>
                  {isOpen ? <ChevronDown className="w-3.5 h-3.5 shrink-0" /> : <ChevronRight className="w-3.5 h-3.5 shrink-0" />}
                </button>
              ) : (
                <div className="h-px bg-slate-800 my-1.5" />
              )}

              {(isOpen || (collapsed && !isMobile)) && (
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const active = activeSection === item.id;
                    const badgeVal = badges[item.id] ?? item.badge;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelectSection(item.id);
                          if (isMobile) onCloseMobile();
                        }}
                        title={collapsed && !isMobile ? item.label : undefined}
                        aria-current={active ? 'page' : undefined}
                        className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                          active
                            ? 'bg-amber-400 text-slate-950 font-black shadow-xs'
                            : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                        } ${collapsed && !isMobile ? 'justify-center px-0' : ''}`}
                      >
                        {item.icon}
                        {(!collapsed || isMobile) && (
                          <>
                            <span className="truncate flex-1 text-left">{item.label}</span>
                            {badgeVal !== undefined && badgeVal !== 0 && (
                              <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${
                                active ? 'bg-slate-950 text-amber-300' : 'bg-slate-800 text-amber-300'
                              }`}>
                                {badgeVal}
                              </span>
                            )}
                          </>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Admin Identity & Logout Footer */}
      <div className="p-3 border-t border-slate-800/90 bg-slate-900/70 shrink-0">
        {(!collapsed || isMobile) ? (
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-full bg-forest-800 text-amber-300 flex items-center justify-center font-black text-xs shrink-0">
                {user?.name ? user.name.charAt(0).toUpperCase() : 'A'}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate">{user?.name || 'Admin'}</p>
                <p className="text-[10px] text-emerald-400 font-bold uppercase truncate">
                  {user?.role === 'ADMIN' ? 'SUPER_ADMIN' : user?.role || 'ADMIN'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              title="Sign Out"
              aria-label="Sign Out"
              className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white flex items-center justify-center transition cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onLogout}
            title="Sign Out"
            aria-label="Sign Out"
            className="w-9 h-9 mx-auto rounded-lg bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white flex items-center justify-center transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop & Tablet Fixed/Sticky Left Sidebar */}
      <aside
        aria-label="Admin navigation sidebar"
        className={`hidden md:block shrink-0 sticky top-[68px] h-[calc(100vh-68px)] border-r border-slate-800 transition-all duration-200 ${
          collapsed ? 'w-[68px]' : 'w-[250px]'
        }`}
      >
        {sidebarBody(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={onCloseMobile} />
          <aside className="relative w-[260px] max-w-[85vw] h-full z-10 shadow-2xl">
            {sidebarBody(true)}
          </aside>
        </div>
      )}
    </>
  );
};

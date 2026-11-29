import React, { useState, useEffect, useCallback } from 'react';
import { request } from '../../api/client';
import {
  Smartphone,
  Download,
  CheckCircle2,
  ShieldCheck,
  Clock,
  HardDrive,
  FileCode2,
  ArrowLeft,
  RefreshCw,
  AlertCircle,
  ShieldAlert,
  Zap,
  Bell,
  Cpu,
  Layers,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  HelpCircle,
  ExternalLink,
  Store,
  Bike,
  Building2,
  ShoppingBag
} from 'lucide-react';

export type AppType = 'CUSTOMER' | 'SELLER' | 'DELIVERY_PARTNER' | 'WHOLESALER';

export interface AppStaticMeta {
  appType: AppType;
  appName: string;
  badge: string;
  packageId: string;
  tagline: string;
  description: string;
  features: string[];
  ctaLabel: string;
  iconPath: string;
  accentBg: string;
  badgeBg: string;
  badgeText: string;
}

export interface AppReleaseData {
  id: string;
  appType: AppType;
  appName: string;
  versionName: string;
  versionCode: number;
  releaseNotes?: string;
  fileSizeBytes: number;
  sha256Checksum?: string;
  minAndroidVersion?: string;
  publishedAt?: string;
  downloadCount?: number;
  downloadUrl: string;
}

export interface CombinedAppItem extends AppStaticMeta {
  platform: string;
  latestRelease: AppReleaseData | null;
}

export const APP_CATALOGUE_FALLBACK: AppStaticMeta[] = [
  {
    appType: 'CUSTOMER',
    appName: 'EveryBazaar Customer App',
    badge: 'Shopper & Local Essentials',
    packageId: 'com.everybazaar.customer',
    tagline: 'Hyperlocal shopping, Malwa produce & instant deliveries',
    description: 'Shop farm-fresh vegetables, daily groceries, and local store essentials with 15-20 min Indore delivery, live GPS tracking, and household deals.',
    features: [
      'Shop products & fresh groceries',
      'Discover verified local Indore stores',
      'Live GPS order & rider tracking',
      'Manage shopping & household deals',
      'Pharmacy & home services booking',
      'Multi-store single basket checkout'
    ],
    ctaLabel: 'Download Customer APK',
    iconPath: '/brand/apps/EveryBazaar-Customer-App-Icon.png',
    accentBg: 'bg-blue-500/10 text-blue-600 border-blue-200',
    badgeBg: 'bg-blue-100',
    badgeText: 'text-blue-900'
  },
  {
    appType: 'SELLER',
    appName: 'EveryBazaar Seller App',
    badge: 'Merchant & Store Partner',
    packageId: 'com.everybazaar.seller',
    tagline: 'Complete retail management, catalogue & order fulfillment',
    description: 'Manage your retail or kirana store on the go. Upload products, update prices, manage stock, receive live order notifications, and track sales revenue.',
    features: [
      'Manage store & digital storefront',
      'Upload & update product catalogue',
      'Manage inventory & stock levels',
      'Process & dispatch incoming orders',
      'Track sales & daily settlements',
      'Instant store open/close toggle'
    ],
    ctaLabel: 'Download Seller APK',
    iconPath: '/brand/apps/EveryBazaar-Seller-App.png',
    accentBg: 'bg-purple-500/10 text-purple-600 border-purple-200',
    badgeBg: 'bg-purple-100',
    badgeText: 'text-purple-900'
  },
  {
    appType: 'DELIVERY_PARTNER',
    appName: 'EveryBazaar Delivery Partner App',
    badge: 'Rider & Fleet Partner',
    packageId: 'com.everybazaar.delivery',
    tagline: 'On-demand local dispatches, routing & instant earnings',
    description: 'Accept neighbourhood delivery assignments in Indore. Get turn-by-turn navigation, order pickup OTPs, flexible shifts, and weekly bank payouts.',
    features: [
      'Accept delivery assignments instantly',
      'Manage pickups & door deliveries',
      'Turn-by-turn route navigation',
      'Track per-order earnings & tips',
      'View delivery history & ratings',
      '24/7 dedicated partner helpline'
    ],
    ctaLabel: 'Download Delivery APK',
    iconPath: '/brand/apps/EveryBazaar-Delivery-Partner-App.png',
    accentBg: 'bg-emerald-500/10 text-emerald-600 border-emerald-200',
    badgeBg: 'bg-emerald-100',
    badgeText: 'text-emerald-900'
  },
  {
    appType: 'WHOLESALER',
    appName: 'EveryBazaar Wholesaler App',
    badge: 'B2B Trade & Bulk Supply',
    packageId: 'com.everybazaar.wholesale',
    tagline: 'B2B bulk catalogue, tiered pricing & wholesale RFQs',
    description: 'Connect with retail merchants across Indore and India. Manage bulk product listings, configure MOQs, send quotations, and fulfill volume orders.',
    features: [
      'Manage wholesale product listings',
      'Set MOQ & custom tier pricing',
      'Configure bulk inventory & lead times',
      'Manage bulk orders & dispatch slips',
      'Track wholesale revenue & RFQs',
      'GST invoicing & escrow settlements'
    ],
    ctaLabel: 'Download Wholesaler APK',
    iconPath: '/brand/apps/EveryBazaar-Wholesaler-App.png',
    accentBg: 'bg-amber-500/10 text-amber-600 border-amber-200',
    badgeBg: 'bg-amber-100',
    badgeText: 'text-amber-900'
  }
];

interface AppsPortalViewProps {
  onBackHome: () => void;
}

function resolveDownloadUrl(path: string): string {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  if (typeof window !== 'undefined') {
    const host = window.location.hostname.toLowerCase();
    if (host.includes('localhost') || host.includes('127.0.0.1')) {
      return path;
    }
    return `https://everything-local-api.everything-local.workers.dev${path}`;
  }
  return path;
}

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '0 MB';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  return `${(bytes / 1024).toFixed(0)} KB`;
}

function formatDate(isoString?: string): string {
  if (!isoString) return 'Official Release';
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return 'Official Release';
    return d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  } catch {
    return 'Official Release';
  }
}

export const AppsPortalView: React.FC<AppsPortalViewProps> = ({ onBackHome }) => {
  const [apps, setApps] = useState<CombinedAppItem[]>(() =>
    APP_CATALOGUE_FALLBACK.map((meta) => ({
      ...meta,
      platform: 'Android',
      latestRelease: null
    }))
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedNotes, setExpandedNotes] = useState<Record<string, boolean>>({});
  const [copiedLink, setCopiedLink] = useState<string | null>(null);
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  const fetchApps = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await request<{ apps: any[] }>('/apps');
      if (res && Array.isArray(res.apps) && res.apps.length > 0) {
        // Map fetched releases against our guaranteed static catalogue
        const fetchedMap = new Map<string, any>();
        for (const remoteApp of res.apps) {
          if (remoteApp && remoteApp.appType) {
            fetchedMap.set(remoteApp.appType, remoteApp);
          }
        }

        const merged: CombinedAppItem[] = APP_CATALOGUE_FALLBACK.map((meta) => {
          const remote = fetchedMap.get(meta.appType);
          return {
            ...meta,
            appName: remote?.appName || meta.appName,
            description: remote?.description || meta.description,
            features: remote?.features && remote.features.length > 0 ? remote.features : meta.features,
            packageId: remote?.packageId || meta.packageId,
            platform: remote?.platform || 'Android',
            latestRelease: remote?.latestRelease || null
          };
        });
        setApps(merged);
      } else {
        // If API returned empty array, preserve our complete 4 fallback apps with null releases
        setApps(
          APP_CATALOGUE_FALLBACK.map((meta) => ({
            ...meta,
            platform: 'Android',
            latestRelease: null
          }))
        );
      }
    } catch (err: any) {
      console.warn('AppsPortalView: Failed to load dynamic releases, using static catalogue fallback', err);
      setError('Live release feed currently unavailable. Displaying official verified catalogue.');
      // Keep static catalogue cards visible even on error
      setApps(
        APP_CATALOGUE_FALLBACK.map((meta) => ({
          ...meta,
          platform: 'Android',
          latestRelease: null
        }))
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchApps();
  }, [fetchApps]);

  const handleCopyLink = (url: string, id: string) => {
    const fullUrl = resolveDownloadUrl(url);
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(fullUrl).then(() => {
        setCopiedLink(id);
        setTimeout(() => setCopiedLink(null), 2500);
      }).catch(() => {
        // Fallback prompt
        window.prompt('Direct APK Download URL:', fullUrl);
      });
    } else {
      window.prompt('Direct APK Download URL:', fullUrl);
    }
  };

  const toggleFaq = (index: number) => {
    setActiveFaq(activeFaq === index ? null : index);
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* 1. Header Hero */}
      <section className="bg-[#0B1F3B] text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <button
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-white mb-6 transition"
            aria-label="Back to EveryBazaar Marketplace"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to EveryBazaar Marketplace</span>
          </button>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800/90 border border-slate-700 text-[11px] font-bold text-amber-300 mb-3.5 shadow-xs">
                <Smartphone className="w-3.5 h-3.5" />
                <span>EveryBazaar App Download Centre • Official Android Builds</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white leading-tight">
                EveryBazaar in Your Pocket
              </h1>
              <p className="text-sm sm:text-base text-slate-300 mt-3 max-w-2xl leading-relaxed">
                Choose your official EveryBazaar application. Streamline customer shopping, merchant store operations, rider fleet deliveries, or B2B wholesale trade directly from your Android phone.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="flex items-center gap-3 bg-slate-900/90 border border-slate-700/80 rounded-2xl px-4 py-3 text-xs shadow-xs">
                <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
                <div>
                  <p className="font-black text-white">Verified Signed APKs</p>
                  <p className="text-[11px] text-slate-400">SHA-256 verified & served directly from Cloudflare R2</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
        {/* Error notification banner if API is unreachable */}
        {error && (
          <div
            role="alert"
            className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-amber-900 text-xs"
          >
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span className="font-semibold">{error}</span>
            </div>
            <button
              onClick={() => fetchApps()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 text-white font-bold hover:bg-amber-700 transition shrink-0 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Retry Sync</span>
            </button>
          </div>
        )}

        {/* SECTION: App Ecosystem Showcase */}
        <section aria-labelledby="ecosystem-heading" className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-10 shadow-2xs space-y-8">
          <div className="text-center max-w-3xl mx-auto space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 font-bold text-[11px]">
              <Layers className="w-3.5 h-3.5" />
              <span>Dedicated Role Architectures</span>
            </div>
            <h2 id="ecosystem-heading" className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Meet the EveryBazaar App Ecosystem
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              One marketplace. Four dedicated experiences — engineered specifically for shoppers, retail kiranas, delivery fleets, and wholesale mandis.
            </p>
          </div>

          {/* Embedded Full Showcase Artwork */}
          <div className="rounded-2xl overflow-hidden border border-slate-200/80 bg-slate-50 shadow-sm max-w-4xl mx-auto">
            <img
              src="/brand/apps/app-identity-showcase.png"
              alt="EveryBazaar App Identity Ecosystem — Wholesaler, Delivery Partner, and Seller Dedicated Apps"
              className="w-full h-auto object-contain block mx-auto"
              loading="lazy"
            />
          </div>

          {/* 3 Dedicated Role Identity Cards (Desktop: 3-col, Tablet: 2-col, Mobile: 1-col) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
            {/* Wholesaler Card - Orange Identity */}
            <div className="bg-gradient-to-b from-amber-500/5 to-white rounded-2xl border border-amber-200/80 p-6 flex flex-col justify-between space-y-4 shadow-2xs hover:border-amber-300 transition">
              <div className="space-y-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-14 h-14 rounded-2xl bg-[#0B1F3B] p-1.5 flex items-center justify-center shrink-0 border border-amber-200 shadow-xs overflow-hidden">
                    <img
                      src="/brand/apps/EveryBazaar-Wholesaler-App.png"
                      alt="EveryBazaar Wholesaler App Icon"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div>
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#F59E0B] text-white text-[10px] font-black uppercase tracking-wider shadow-2xs">
                      WHOLESALER
                    </span>
                    <h3 className="text-base font-black text-slate-900 mt-1">Wholesaler App</h3>
                  </div>
                </div>
                <div className="text-[11px] font-bold text-amber-800 bg-amber-100/70 px-2.5 py-1 rounded-lg">
                  Bulk Purchase • MOQ • Wholesale Orders
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Engineered for manufacturers, mandis, and bulk distributors. Set custom tiered quantity rates, manage high-volume RFQs, and automate bulk dispatches.
                </p>
              </div>
              <div className="pt-3 border-t border-amber-100 text-[11px] font-semibold text-slate-600 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-amber-600" />
                <span>B2B Multi-Tier Supply Engine</span>
              </div>
            </div>

            {/* Delivery Partner Card - Green Identity */}
            <div className="bg-gradient-to-b from-emerald-500/5 to-white rounded-2xl border border-emerald-200/80 p-6 flex flex-col justify-between space-y-4 shadow-2xs hover:border-emerald-300 transition">
              <div className="space-y-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-14 h-14 rounded-2xl bg-[#0B1F3B] p-1.5 flex items-center justify-center shrink-0 border border-emerald-200 shadow-xs overflow-hidden">
                    <img
                      src="/brand/apps/EveryBazaar-Delivery-Partner-App.png"
                      alt="EveryBazaar Delivery Partner App Icon"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div>
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#10B981] text-white text-[10px] font-black uppercase tracking-wider shadow-2xs">
                      DELIVERY PARTNER
                    </span>
                    <h3 className="text-base font-black text-slate-900 mt-1">Delivery Partner App</h3>
                  </div>
                </div>
                <div className="text-[11px] font-bold text-emerald-800 bg-emerald-100/70 px-2.5 py-1 rounded-lg">
                  Pickups • Deliveries • Earnings • Live Tracking
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Tailored for neighbourhood fleet riders. Enjoy battery-efficient route navigation, instant pickup and delivery OTP confirmations, and weekly settlements.
                </p>
              </div>
              <div className="pt-3 border-t border-emerald-100 text-[11px] font-semibold text-slate-600 flex items-center gap-1.5">
                <Bike className="w-3.5 h-3.5 text-emerald-600" />
                <span>15-20 Min Hyperlocal Dispatch</span>
              </div>
            </div>

            {/* Seller Card - Purple Identity */}
            <div className="bg-gradient-to-b from-purple-500/5 to-white rounded-2xl border border-purple-200/80 p-6 flex flex-col justify-between space-y-4 shadow-2xs hover:border-purple-300 transition sm:col-span-2 lg:col-span-1">
              <div className="space-y-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-14 h-14 rounded-2xl bg-[#0B1F3B] p-1.5 flex items-center justify-center shrink-0 border border-purple-200 shadow-xs overflow-hidden">
                    <img
                      src="/brand/apps/EveryBazaar-Seller-App.png"
                      alt="EveryBazaar Seller App Icon"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div>
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#8B5CF6] text-white text-[10px] font-black uppercase tracking-wider shadow-2xs">
                      SELLER
                    </span>
                    <h3 className="text-base font-black text-slate-900 mt-1">Seller App</h3>
                  </div>
                </div>
                <div className="text-[11px] font-bold text-purple-800 bg-purple-100/70 px-2.5 py-1 rounded-lg">
                  Manage Store • Products • Orders • Sales
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Created for retail shopkeepers and kirana partners. Update prices on the fly, upload product catalogs, process incoming orders, and track daily sales revenue.
                </p>
              </div>
              <div className="pt-3 border-t border-purple-100 text-[11px] font-semibold text-slate-600 flex items-center gap-1.5">
                <Store className="w-3.5 h-3.5 text-purple-600" />
                <span>Live Digital Storefront Control</span>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION A: Four Application Cards */}
        <section aria-labelledby="apps-heading">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <h2 id="apps-heading" className="text-2xl font-black text-slate-900 tracking-tight">
                Official EveryBazaar Applications
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Select your required app below to download the latest signed APK directly to your phone.
              </p>
            </div>
            {!loading && (
              <span className="text-xs font-bold text-slate-500 bg-white border border-slate-200 px-3 py-1 rounded-full shadow-2xs self-start sm:self-auto">
                4 Dedicated Apps Available
              </span>
            )}
          </div>

          {/* Loading Skeleton Grid */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6" aria-busy="true" aria-label="Loading application builds">
              {[1, 2, 3, 4].map((skeletonIdx) => (
                <div
                  key={skeletonIdx}
                  className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-7 shadow-2xs space-y-6 animate-pulse"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-slate-200 shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-5 bg-slate-200 rounded-md w-3/4" />
                      <div className="h-3.5 bg-slate-100 rounded-md w-1/2" />
                      <div className="h-3 bg-slate-100 rounded-md w-full" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {[1, 2, 3, 4].map((f) => (
                      <div key={f} className="h-4 bg-slate-100 rounded-md w-4/5" />
                    ))}
                  </div>
                  <div className="h-20 bg-slate-100 rounded-2xl w-full" />
                  <div className="h-12 bg-slate-200 rounded-2xl w-full" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {apps.map((app) => {
                const rel = app.latestRelease;
                const isPublished = Boolean(rel && rel.downloadUrl);

                return (
                  <article
                    key={app.appType}
                    className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-7 shadow-2xs flex flex-col justify-between space-y-6 hover:border-slate-300 transition"
                  >
                    <div className="space-y-5">
                      {/* Top: Icon + App Name + Badges */}
                      <div className="flex items-start gap-4">
                        <div className="w-16 h-16 rounded-2xl bg-[#0B1F3B] p-2 flex items-center justify-center shrink-0 border border-slate-200 shadow-xs overflow-hidden">
                          <img
                            src={app.iconPath || '/brand/everybazaar-official-logo.png'}
                            alt={`${app.appName} logo icon`}
                            className="w-full h-full object-contain"
                            loading="lazy"
                            onError={(e) => {
                              // Safe fallback to official logo if asset path fails
                              (e.target as HTMLImageElement).src = '/brand/everybazaar-official-logo.png';
                            }}
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                            <h3 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                              {app.appName}
                            </h3>
                            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-black uppercase tracking-wider">
                              {app.platform}
                            </span>
                          </div>
                          <span className={`inline-block px-2 py-0.5 mt-1 rounded-md text-[10px] font-bold ${app.badgeBg} ${app.badgeText}`}>
                            {app.badge}
                          </span>
                          <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                            {app.description}
                          </p>
                        </div>
                      </div>

                      {/* Key Features List */}
                      <div className="border-t border-slate-100 pt-3">
                        <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                          Key Capabilities
                        </h4>
                        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700 font-medium">
                          {(app.features || []).map((feat: string) => (
                            <li key={feat} className="flex items-center gap-1.5">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              <span className="truncate" title={feat}>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Release State Box */}
                      {isPublished && rel ? (
                        <div className="bg-slate-50 rounded-2xl border border-slate-200/80 p-4 space-y-3">
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                            <div>
                              <span className="text-[10px] font-bold uppercase text-slate-400 block">Version</span>
                              <span className="font-black text-slate-900">
                                v{rel.versionName} <span className="text-[10px] text-slate-500 font-normal">({rel.versionCode})</span>
                              </span>
                            </div>
                            <div>
                              <span className="text-[10px] font-bold uppercase text-slate-400 block">File Size</span>
                              <span className="font-black text-slate-900 flex items-center gap-1">
                                <HardDrive className="w-3 h-3 text-slate-500 shrink-0" />
                                {formatBytes(rel.fileSizeBytes)}
                              </span>
                            </div>
                            <div>
                              <span className="text-[10px] font-bold uppercase text-slate-400 block">Updated</span>
                              <span className="font-bold text-slate-800 flex items-center gap-1">
                                <Clock className="w-3 h-3 text-slate-500 shrink-0" />
                                {formatDate(rel.publishedAt)}
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70 text-[11px] text-slate-600">
                            <div>
                              Compatibility: <strong className="text-slate-800">{rel.minAndroidVersion || 'Android 7.0+'}</strong>
                            </div>
                            {rel.sha256Checksum && (
                              <div
                                title={`Full SHA-256 Checksum: ${rel.sha256Checksum}`}
                                className="font-mono text-[10px] bg-slate-200/70 text-slate-700 px-2 py-0.5 rounded cursor-help"
                              >
                                SHA-256: {rel.sha256Checksum.slice(0, 8)}...
                              </div>
                            )}
                          </div>

                          {/* Release notes expander */}
                          {rel.releaseNotes && (
                            <div className="pt-2 border-t border-slate-200/70">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedNotes((prev) => ({ ...prev, [app.appType]: !prev[app.appType] }))
                                }
                                aria-expanded={Boolean(expandedNotes[app.appType])}
                                className="text-[11px] font-bold text-[#0B1F3B] hover:text-blue-700 flex items-center gap-1 transition"
                              >
                                <FileCode2 className="w-3.5 h-3.5" />
                                <span>{expandedNotes[app.appType] ? 'Hide Release Notes' : 'View Release Notes'}</span>
                                {expandedNotes[app.appType] ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                              </button>
                              {expandedNotes[app.appType] && (
                                <p className="text-xs text-slate-600 mt-2 whitespace-pre-line leading-relaxed bg-white p-3 rounded-xl border border-slate-200">
                                  {rel.releaseNotes}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      ) : (
                        /* Coming Soon State (No published release yet) */
                        <div className="bg-slate-50/80 rounded-2xl border border-dashed border-slate-300 p-4 text-xs space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-700">Official Android Build Status</span>
                            <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 font-black text-[10px] uppercase tracking-wider">
                              Coming Soon
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 leading-relaxed">
                            The signed release package for {app.appName} is undergoing pre-distribution quality assurance. Direct download will be unlocked once approved.
                          </p>
                          <div className="text-[10px] font-mono text-slate-400 pt-1 border-t border-slate-200/60">
                            Package ID: {app.packageId}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Download Call-to-Action */}
                    <div className="space-y-2 pt-2">
                      {isPublished && rel ? (
                        <div className="flex flex-col sm:flex-row items-center gap-2">
                          <a
                            href={resolveDownloadUrl(rel.downloadUrl)}
                            download
                            className="w-full sm:flex-1 py-3.5 px-5 rounded-2xl bg-[#0B1F3B] hover:bg-slate-800 text-white text-sm font-black flex items-center justify-center gap-2 transition shadow-xs active:scale-[0.99]"
                            aria-label={`Download ${app.appName} APK`}
                          >
                            <Download className="w-4 h-4 text-amber-400" />
                            <span>{app.ctaLabel}</span>
                          </a>

                          <button
                            type="button"
                            onClick={() => handleCopyLink(rel.downloadUrl, app.appType)}
                            title="Copy Direct Download Link"
                            aria-label={`Copy direct link for ${app.appName}`}
                            className="w-full sm:w-auto p-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition flex items-center justify-center gap-1.5 text-xs font-bold border border-slate-200 shrink-0"
                          >
                            {copiedLink === app.appType ? (
                              <>
                                <Check className="w-4 h-4 text-emerald-600" />
                                <span className="sm:hidden">Copied Link!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-4 h-4 text-slate-600" />
                                <span className="sm:hidden">Copy Link</span>
                              </>
                            )}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled
                          className="w-full py-3.5 px-5 rounded-2xl bg-slate-100 text-slate-400 text-sm font-bold cursor-not-allowed flex items-center justify-center gap-2 border border-slate-200"
                        >
                          <Clock className="w-4 h-4 text-slate-400" />
                          <span>Build Under Review • Coming Soon</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* SECTION B: Why use EveryBazaar Apps? */}
        <section aria-labelledby="why-apps-heading" className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-10 shadow-2xs">
          <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-12">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 font-bold text-[11px] mb-3">
              <Zap className="w-3.5 h-3.5" />
              <span>Native Performance</span>
            </div>
            <h2 id="why-apps-heading" className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Why Use EveryBazaar Mobile Apps?
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-2">
              Designed specifically for merchants, shoppers, riders, and wholesalers across Indore with dedicated mobile capabilities.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200/70 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
                  <Zap className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-black text-slate-900">Ultra-Fast & Offline Ready</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Optimized local caching and swift page rendering deliver zero lag, even on 3G connections in busy markets.
                </p>
              </div>
            </div>

            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200/70 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center">
                  <Bell className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-black text-slate-900">Instant Push Notifications</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Instant audible alerts for fresh customer orders, rider assignments, price changes, and daily bank payouts.
                </p>
              </div>
            </div>

            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200/70 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-black text-slate-900">Cryptographically Signed</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Every build is signed with official keystores, validated via SHA-256 checksums, and stored securely on Cloudflare R2.
                </p>
              </div>
            </div>

            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200/70 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center">
                  <HardDrive className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-black text-slate-900">Lightweight Footprint</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Compact package sizes engineered for low battery consumption and smooth multitasking on budget Android phones.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION C: Installation Guide & Security Advisory */}
        <section aria-labelledby="guide-heading" className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-10 shadow-2xs space-y-8">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[11px] mb-3">
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Easy 5-Step Sideloading</span>
            </div>
            <h2 id="guide-heading" className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Android Installation & Sideloading Guide
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-2">
              Follow these simple steps to install any official EveryBazaar APK directly on your Android phone.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-2">
              <div className="w-7 h-7 rounded-full bg-[#0B1F3B] text-white flex items-center justify-center font-black text-xs">
                1
              </div>
              <h3 className="text-xs font-black text-slate-900">Download APK</h3>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Tap the "Download APK" button for your chosen application above to begin the direct download.
              </p>
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-2">
              <div className="w-7 h-7 rounded-full bg-[#0B1F3B] text-white flex items-center justify-center font-black text-xs">
                2
              </div>
              <h3 className="text-xs font-black text-slate-900">Allow Unknown Apps</h3>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                If prompted, open Android Settings &gt; Security and enable "Allow from this source" for your browser.
              </p>
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-2">
              <div className="w-7 h-7 rounded-full bg-[#0B1F3B] text-white flex items-center justify-center font-black text-xs">
                3
              </div>
              <h3 className="text-xs font-black text-slate-900">Open APK File</h3>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Tap the completed download alert in your notification drawer or locate the file in Downloads.
              </p>
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-2">
              <div className="w-7 h-7 rounded-full bg-[#0B1F3B] text-white flex items-center justify-center font-black text-xs">
                4
              </div>
              <h3 className="text-xs font-black text-slate-900">Confirm Install</h3>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Tap "Install" on the Android system prompt. Google Play Protect will verify package authenticity.
              </p>
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-2">
              <div className="w-7 h-7 rounded-full bg-[#0B1F3B] text-white flex items-center justify-center font-black text-xs">
                5
              </div>
              <h3 className="text-xs font-black text-slate-900">Sign In & Trade</h3>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Open the app, grant necessary notification/location permissions, and sign in to get started!
              </p>
            </div>
          </div>

          {/* Security Advisory Warning */}
          <div className="bg-amber-500/10 border border-amber-300/80 rounded-2xl p-5 flex items-start gap-4 text-amber-950">
            <ShieldAlert className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-xs font-black text-amber-900 uppercase tracking-wide">
                Official Security Advisory
              </h4>
              <p className="text-xs text-amber-800 leading-relaxed">
                Always ensure you are downloading EveryBazaar apps exclusively from this official URL (<code>everybazar.everything-local.workers.dev/apps</code>). EveryBazaar will never distribute APK files via personal WhatsApp numbers, Telegram channels, or unauthorized download mirrors. Check the SHA-256 fingerprint before installing unverified files.
              </p>
            </div>
          </div>
        </section>

        {/* SECTION D: Frequently Asked Questions (FAQ) */}
        <section aria-labelledby="faq-heading" className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-10 shadow-2xs space-y-6">
          <div>
            <h2 id="faq-heading" className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Frequently Asked Questions
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Need help installing or updating your EveryBazaar applications?
            </p>
          </div>

          <div className="divide-y divide-slate-100">
            {[
              {
                q: 'Why are EveryBazaar apps distributed as direct APK downloads?',
                a: 'Direct APK releases enable EveryBazaar to quickly push Indore-specific features, merchant improvements, and rider route updates directly without multi-day app store approval delays. Google Play Store listings are also in progress.'
              },
              {
                q: 'Is it safe to install APKs from this website?',
                a: 'Yes, completely safe. Every APK build is compiled directly from audited repository code, signed with official EveryBazaar cryptographic keys, scanned for security vulnerabilities, and hosted on Cloudflare R2.'
              },
              {
                q: 'What Android version is required to run EveryBazaar apps?',
                a: 'All EveryBazaar Android applications require Android 7.0 (Nougat / API 24) or higher. They are fully compatible with Android 7 through Android 15.'
              },
              {
                q: 'How do I update to the newest version when a release comes out?',
                a: 'Your EveryBazaar application will automatically display an update prompt when a newer release is published. You can also revisit this page anytime to download and install the latest build over your existing app without losing data.'
              }
            ].map((faq, i) => (
              <div key={i} className="py-4">
                <button
                  type="button"
                  onClick={() => toggleFaq(i)}
                  aria-expanded={activeFaq === i}
                  className="w-full text-left flex items-center justify-between gap-4 text-xs sm:text-sm font-black text-slate-800 hover:text-[#0B1F3B] transition"
                >
                  <span>{faq.q}</span>
                  {activeFaq === i ? (
                    <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                  )}
                </button>
                {activeFaq === i && (
                  <p className="text-xs text-slate-600 mt-2.5 leading-relaxed pr-6">
                    {faq.a}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* SECTION E: Footer Support / Return Home */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-4 px-2 text-xs text-slate-500">
          <p>
            © {new Date().getFullYear()} EveryBazaar Technologies. Hyperlocal Commerce Platform, Indore.
          </p>
          <div className="flex items-center gap-4">
            <button
              onClick={onBackHome}
              className="font-bold text-[#0B1F3B] hover:underline"
            >
              Return to Marketplace
            </button>
            <span>•</span>
            <a
              href="mailto:support@everybazaar.com"
              className="hover:underline"
            >
              Contact App Support
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

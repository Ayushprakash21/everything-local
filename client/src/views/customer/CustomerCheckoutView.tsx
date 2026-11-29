import React, { useState } from 'react';
import { request, formatPaise } from '../../api/client';
import { BrandLogo } from '../../components/BrandLogo';
import {
  ArrowLeft,
  ShieldCheck,
  CheckCircle2,
  Clock,
  MapPin,
  Store,
  CreditCard,
  QrCode,
  Banknote,
  Building,
  AlertCircle,
  Lock,
  Sparkles,
  Zap,
  Layers,
  ChevronRight
} from 'lucide-react';

interface CustomerCheckoutViewProps {
  order: any;
  onPaymentSuccess: (confirmedOrder: any) => void;
  onModifyCart: () => void;
  onBack: () => void;
}

export const CustomerCheckoutView: React.FC<CustomerCheckoutViewProps> = ({
  order: initialOrder,
  onPaymentSuccess,
  onModifyCart,
  onBack
}) => {
  const [order, setOrder] = useState<any>(initialOrder);
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'CARD' | 'NET_BANKING' | 'COD'>('UPI');
  const [upiId, setUpiId] = useState<string>('');
  const [processing, setProcessing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const subtotalPaise = order.totalItemSubtotalPaise || order.itemSubtotalPaise || 0;
  const deliveryFeePaise = order.totalDeliveryFeePaise || order.deliveryFeePaise || 0;
  const totalPayablePaise = order.totalPaidPaise || order.totalAmountPaise || subtotalPaise + deliveryFeePaise;

  const childOrders = order.childOrders || [];
  const distinctStoreCount = childOrders.length || 1;

  const handleConfirmPayment = async () => {
    setProcessing(true);
    setError(null);

    try {
      const res = await request<{
        success: boolean;
        message: string;
        order: any;
      }>(`/customer/orders/${order.id}/pay`, {
        method: 'POST',
        body: JSON.stringify({
          paymentMethod,
          upiId: paymentMethod === 'UPI' ? upiId : undefined
        })
      });

      if (res.success && res.order) {
        onPaymentSuccess(res.order);
      } else {
        throw new Error(res.message || 'Payment confirmation failed');
      }
    } catch (err: any) {
      console.error('[CheckoutView] Payment error:', err);
      setError(err.message || 'Failed to complete payment. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  const getTierBadge = (tier: string) => {
    switch (tier) {
      case 'EXPRESS_20':
        return { label: '15-20 Min Express', icon: Zap, color: 'bg-amber-100 text-amber-900 border-amber-300' };
      case 'PRIORITY_40':
        return { label: '30-40 Min Priority', icon: Clock, color: 'bg-emerald-100 text-emerald-900 border-emerald-300' };
      case 'SCHEDULED_120':
        return { label: '2 Hours Eco Slotted', icon: Store, color: 'bg-blue-100 text-blue-900 border-blue-300' };
      default:
        return { label: '45-60 Min Standard', icon: Clock, color: 'bg-slate-100 text-slate-800 border-slate-300' };
    }
  };

  const tierInfo = getTierBadge(order.deliveryTier || 'STANDARD_60');
  const TierIcon = tierInfo.icon;

  return (
    <div className="min-h-screen bg-slate-50/70 py-6 sm:py-10 animate-in fade-in duration-200">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        {/* Navigation Breadcrumb / Header */}
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={onModifyCart}
            className="flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3.5 py-2 rounded-xl border border-slate-200 shadow-2xs transition active:scale-95 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-slate-500" />
            <span>Modify Cart / Return to Shop</span>
          </button>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Order Ref:
            </span>
            <span className="text-xs font-mono font-bold text-slate-700 bg-slate-200/80 px-2 py-0.5 rounded-lg">
              {order.orderNumber}
            </span>
          </div>
        </div>

        {/* Page Title */}
        <div className="mb-6">
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <span>Review &amp; Secure Payment</span>
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Review your consolidated order summary, choose your preferred payment method, and complete your order.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Order Summary & Stores */}
          <div className="lg:col-span-7 space-y-5">
            {/* Delivery Destination Card */}
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0 mt-0.5">
                    <MapPin className="w-4 h-4 text-amber-600" />
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">
                      Delivering To
                    </span>
                    <h3 className="font-bold text-slate-900 text-sm mt-0.5">
                      {order.deliveryAddress || 'Selected Address, Indore'}
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Guaranteed Hyperlocal Service Coverage • 3 km Store Radius
                    </p>
                  </div>
                </div>

                <div className={`px-2.5 py-1 rounded-full border text-[11px] font-black flex items-center gap-1 shrink-0 ${tierInfo.color}`}>
                  <TierIcon className="w-3.5 h-3.5" />
                  <span>{tierInfo.label}</span>
                </div>
              </div>
            </div>

            {/* Multi-Store Consolidated Order Breakdown */}
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-amber-600" />
                  <h3 className="font-black text-slate-900 text-sm">
                    Consolidated Basket ({distinctStoreCount} {distinctStoreCount > 1 ? 'Merchants' : 'Merchant'})
                  </h3>
                </div>
                <span className="text-xs font-bold text-slate-500">
                  {distinctStoreCount > 1 ? 'Multi-Stop Delivery Route' : 'Direct Dispatch'}
                </span>
              </div>

              {childOrders.length > 0 ? (
                childOrders.map((child: any, idx: number) => (
                  <div key={child.id || idx} className="p-3.5 bg-slate-50/80 rounded-xl border border-slate-200/70 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-black text-slate-800 flex items-center gap-1.5">
                        <Store className="w-3.5 h-3.5 text-amber-600" />
                        {child.store?.name || `Store #${idx + 1}`}
                      </span>
                      <span className="font-bold text-slate-600">
                        {formatPaise(child.subtotalPaise)}
                      </span>
                    </div>

                    <div className="space-y-1.5 pl-5">
                      {(child.items || []).map((item: any, iIdx: number) => (
                        <div key={item.id || iIdx} className="flex justify-between text-xs text-slate-600">
                          <span className="truncate max-w-[240px]">
                            {item.quantity}x {item.productName || item.product?.name || 'Product'}
                          </span>
                          <span className="font-semibold text-slate-900 shrink-0">
                            {formatPaise(item.totalPricePaise || item.unitPricePaise * item.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-xs text-slate-500 italic py-2">
                  Items grouped and verified from neighbourhood Indore stores.
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Dynamic Pricing & Payment Selection */}
          <div className="lg:col-span-5 space-y-5">
            {/* Dynamic Pricing Breakdown */}
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-3">
              <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">
                Payment Summary
              </span>

              <div className="flex justify-between text-xs text-slate-600 font-medium">
                <span>Items Subtotal</span>
                <span className="font-bold text-slate-900">{formatPaise(subtotalPaise)}</span>
              </div>

              <div className="flex justify-between text-xs text-slate-600 font-medium">
                <span>Delivery &amp; Logistics ({tierInfo.label})</span>
                <span className="font-bold text-slate-900">{formatPaise(deliveryFeeFeePaise(order))}</span>
              </div>

              {distinctStoreCount > 1 && (
                <div className="flex justify-between text-xs text-slate-500">
                  <span className="pl-2 flex items-center gap-1">
                    <span className="text-slate-400">•</span>
                    Multi-Store Stop Surcharge ({distinctStoreCount - 1} extra {distinctStoreCount > 2 ? 'stops' : 'stop'})
                  </span>
                  <span className="font-bold text-slate-700">{formatPaise((distinctStoreCount - 1) * 1500)}</span>
                </div>
              )}

              <div className="pt-3 border-t border-slate-200 flex justify-between items-baseline">
                <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
                  Total Payable
                </span>
                <span className="text-lg font-black text-forest-900">
                  {formatPaise(totalPayablePaise)}
                </span>
              </div>
            </div>

            {/* Payment Method Selector */}
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">
                  Select Payment Method
                </span>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <Lock className="w-3 h-3" /> 256-Bit SSL Secured
                </span>
              </div>

              <div className="space-y-2.5">
                {/* UPI Option */}
                <label
                  onClick={() => setPaymentMethod('UPI')}
                  className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition ${
                    paymentMethod === 'UPI'
                      ? 'border-forest-800 bg-forest-50/60 ring-2 ring-forest-800/20'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-800">
                      <QrCode className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="font-black text-xs text-slate-900 block">UPI (Instant Zero-Fee)</span>
                      <span className="text-[11px] text-slate-500">Google Pay, PhonePe, Paytm, BHIM</span>
                    </div>
                  </div>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="UPI"
                    checked={paymentMethod === 'UPI'}
                    onChange={() => setPaymentMethod('UPI')}
                    className="accent-forest-800 w-4 h-4"
                  />
                </label>

                {/* Card Option */}
                <label
                  onClick={() => setPaymentMethod('CARD')}
                  className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition ${
                    paymentMethod === 'CARD'
                      ? 'border-forest-800 bg-forest-50/60 ring-2 ring-forest-800/20'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center text-blue-800">
                      <CreditCard className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="font-black text-xs text-slate-900 block">Credit / Debit Cards</span>
                      <span className="text-[11px] text-slate-500">Visa, Mastercard, RuPay</span>
                    </div>
                  </div>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="CARD"
                    checked={paymentMethod === 'CARD'}
                    onChange={() => setPaymentMethod('CARD')}
                    className="accent-forest-800 w-4 h-4"
                  />
                </label>

                {/* Net Banking Option */}
                <label
                  onClick={() => setPaymentMethod('NET_BANKING')}
                  className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition ${
                    paymentMethod === 'NET_BANKING'
                      ? 'border-forest-800 bg-forest-50/60 ring-2 ring-forest-800/20'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center text-amber-800">
                      <Building className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="font-black text-xs text-slate-900 block">Net Banking</span>
                      <span className="text-[11px] text-slate-500">All Major Indian Banks Supported</span>
                    </div>
                  </div>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="NET_BANKING"
                    checked={paymentMethod === 'NET_BANKING'}
                    onChange={() => setPaymentMethod('NET_BANKING')}
                    className="accent-forest-800 w-4 h-4"
                  />
                </label>

                {/* Cash on Delivery (COD) */}
                <label
                  onClick={() => setPaymentMethod('COD')}
                  className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition ${
                    paymentMethod === 'COD'
                      ? 'border-forest-800 bg-forest-50/60 ring-2 ring-forest-800/20'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-purple-100 flex items-center justify-center text-purple-800">
                      <Banknote className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="font-black text-xs text-slate-900 block">Cash on Delivery (COD)</span>
                      <span className="text-[11px] text-slate-500">Pay cash or UPI upon delivery</span>
                    </div>
                  </div>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="COD"
                    checked={paymentMethod === 'COD'}
                    onChange={() => setPaymentMethod('COD')}
                    className="accent-forest-800 w-4 h-4"
                  />
                </label>
              </div>

              {error && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Confirm & Pay Button */}
              <button
                type="button"
                onClick={handleConfirmPayment}
                disabled={processing}
                className={`w-full py-3.5 px-4 rounded-xl font-black text-sm flex items-center justify-center gap-2 transition shadow-md active:scale-95 cursor-pointer ${
                  processing
                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    : 'bg-forest-900 hover:bg-forest-950 text-white shadow-forest-900/25'
                }`}
              >
                <span>
                  {processing
                    ? 'Processing Payment...'
                    : paymentMethod === 'COD'
                    ? `Confirm Order (${formatPaise(totalPayablePaise)} COD)`
                    : `Pay ${formatPaise(totalPayablePaise)} & Place Order`}
                </span>
                <ChevronRight className="w-4 h-4" />
              </button>

              <p className="text-[11px] text-center text-slate-400">
                🔒 Safe &amp; verified hyperlocal checkout • Cancel anytime prior to preparation
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

function deliveryFeeFeePaise(order: any): number {
  return order.totalDeliveryFeePaise || order.deliveryFeePaise || 0;
}

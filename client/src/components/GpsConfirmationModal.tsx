import React from 'react';
import { useLocation } from '../context/LocationContext';
import { MapPin, Navigation, Check, X, ShieldCheck, AlertCircle } from 'lucide-react';

export const GpsConfirmationModal: React.FC = () => {
  const {
    showGpsConfirmationModal,
    detectedGpsLocation,
    confirmDetectedLocation,
    rejectDetectedLocation
  } = useLocation();

  if (!showGpsConfirmationModal || !detectedGpsLocation) return null;

  const isServiceable = detectedGpsLocation.isServiceable !== false;
  const isIndia = detectedGpsLocation.isInsideIndia !== false;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gps-confirm-title"
    >
      <div
        className="bg-white w-full max-w-md rounded-3xl shadow-2xl border border-slate-200 p-6 sm:p-7 space-y-6 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200 shrink-0">
            <MapPin className="w-6 h-6 animate-bounce" />
          </div>
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-full">
              GPS Detection
            </span>
            <h2 id="gps-confirm-title" className="text-xl font-black text-slate-900 tracking-tight mt-0.5">
              We detected your location
            </h2>
          </div>
        </div>

        {/* Detected Location Card */}
        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-base font-black text-slate-900 leading-snug">
                {detectedGpsLocation.locality ? `${detectedGpsLocation.locality}, ` : ''}{detectedGpsLocation.city}
              </p>
              <p className="text-xs font-semibold text-slate-600 mt-0.5">
                {detectedGpsLocation.state}
                {detectedGpsLocation.pincode ? ` – ${detectedGpsLocation.pincode}` : ''}
              </p>
            </div>
            {detectedGpsLocation.deliveryEta && (
              <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                isServiceable ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'
              }`}>
                {detectedGpsLocation.deliveryEta}
              </span>
            )}
          </div>

          <p className="text-[11px] text-slate-500 pt-1.5 border-t border-slate-200/70 truncate">
            {detectedGpsLocation.formattedAddress}
          </p>

          {!isIndia && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-2.5 text-xs text-red-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>EveryBazaar marketplace currently operates across India.</span>
            </div>
          )}

          {!isServiceable && isIndia && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-xs text-amber-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
              <div>
                <p className="font-bold">Not yet serviceable for direct hyperlocal delivery</p>
                <p className="text-[11px] text-amber-700 mt-0.5">
                  You can still browse products, explore catalogues, or select a supported hub.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="space-y-2 pt-1">
          <button
            type="button"
            onClick={confirmDetectedLocation}
            className="w-full py-3.5 px-4 rounded-2xl bg-[#0B1F3B] hover:bg-slate-800 text-white text-sm font-black flex items-center justify-center gap-2 transition shadow-xs cursor-pointer active:scale-[0.99]"
          >
            <Check className="w-4 h-4 text-emerald-400" />
            <span>Continue with this location</span>
          </button>

          <button
            type="button"
            onClick={rejectDetectedLocation}
            className="w-full py-3 px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <Navigation className="w-3.5 h-3.5 text-slate-500" />
            <span>Change location</span>
          </button>
        </div>
      </div>
    </div>
  );
};

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation } from '../context/LocationContext';
import { useAuth } from '../context/AuthContext';
import { GeocodedLocation, CustomerAddress } from '../types';
import { request } from '../api/client';
import { InteractiveLocationMap } from './InteractiveLocationMap';
import {
  MapPin,
  Navigation,
  Search,
  Clock,
  X,
  Home,
  Briefcase,
  Building,
  Check,
  AlertCircle,
  ChevronLeft,
  ArrowRight,
  Loader2,
  ShieldCheck,
  Sparkles,
  Hash,
  MapPinned
} from 'lucide-react';

type ModalStep = 'DETECT' | 'MAP' | 'ADDRESS';

export const INDORE_POPULAR_HUBS: GeocodedLocation[] = [
  {
    id: 'idx-vijay-nagar',
    name: 'Vijay Nagar, Indore',
    locality: 'Vijay Nagar',
    subLocality: 'C21 Mall / Scheme 54',
    city: 'Indore',
    state: 'Madhya Pradesh',
    pincode: '452010',
    latitude: 22.7533,
    longitude: 75.8937,
    formattedAddress: 'Vijay Nagar, Scheme 54, Indore, Madhya Pradesh - 452010',
    isInsideIndia: true,
    deliveryEta: '15-20 min'
  },
  {
    id: 'idx-palasia',
    name: 'Palasia, Indore',
    locality: 'Palasia',
    subLocality: 'Old & New Palasia / 56 Dukan',
    city: 'Indore',
    state: 'Madhya Pradesh',
    pincode: '452001',
    latitude: 22.7244,
    longitude: 75.8839,
    formattedAddress: 'Palasia, AB Road, Indore, Madhya Pradesh - 452001',
    isInsideIndia: true,
    deliveryEta: '15-20 min'
  },
  {
    id: 'idx-rajwada',
    name: 'Rajwada, Indore',
    locality: 'Rajwada',
    subLocality: 'Sarafa / Khajuri Bazar',
    city: 'Indore',
    state: 'Madhya Pradesh',
    pincode: '452002',
    latitude: 22.7196,
    longitude: 75.8577,
    formattedAddress: 'Rajwada, MG Road, Indore, Madhya Pradesh - 452002',
    isInsideIndia: true,
    deliveryEta: '15-20 min'
  },
  {
    id: 'idx-mp-nagar',
    name: 'MP Nagar, Indore',
    locality: 'MP Nagar',
    subLocality: 'Central Commercial Hub',
    city: 'Indore',
    state: 'Madhya Pradesh',
    pincode: '452001',
    latitude: 22.7210,
    longitude: 75.8790,
    formattedAddress: 'MP Nagar, Scheme 78 / MG Road, Indore, MP - 452001',
    isInsideIndia: true,
    deliveryEta: '15-20 min'
  },
  {
    id: 'idx-arera-colony',
    name: 'Arera Colony, Indore',
    locality: 'Arera Colony',
    subLocality: 'Regional Trade Hub / Palasia Extn',
    city: 'Indore',
    state: 'Madhya Pradesh',
    pincode: '452016',
    latitude: 22.7050,
    longitude: 75.8900,
    formattedAddress: 'Arera Colony, Kanadia Road, Indore, MP - 452016',
    isInsideIndia: true,
    deliveryEta: '20-25 min'
  },
  {
    id: 'idx-kolar-road',
    name: 'Kolar Road, Indore',
    locality: 'Kolar Road',
    subLocality: 'Bypass Link / South Zone',
    city: 'Indore',
    state: 'Madhya Pradesh',
    pincode: '452018',
    latitude: 22.7150,
    longitude: 75.9100,
    formattedAddress: 'Kolar Road, Bypass Link, Indore, MP - 452018',
    isInsideIndia: true,
    deliveryEta: '20-25 min'
  },
  {
    id: 'idx-lashkar',
    name: 'Lashkar, Indore',
    locality: 'Lashkar',
    subLocality: 'Siyaganj Commercial Market',
    city: 'Indore',
    state: 'Madhya Pradesh',
    pincode: '452007',
    latitude: 22.7140,
    longitude: 75.8620,
    formattedAddress: 'Lashkar, Siyaganj Wholesale Market, Indore, MP - 452007',
    isInsideIndia: true,
    deliveryEta: '15-20 min'
  },
  {
    id: 'idx-city-centre',
    name: 'City Centre, Indore',
    locality: 'City Centre',
    subLocality: 'MG Road / Treasure Island Mall',
    city: 'Indore',
    state: 'Madhya Pradesh',
    pincode: '452001',
    latitude: 22.7225,
    longitude: 75.8760,
    formattedAddress: 'City Centre, MG Road, South Tukoganj, Indore, MP - 452001',
    isInsideIndia: true,
    deliveryEta: '15-20 min'
  },
  {
    id: 'idx-bhawarkua',
    name: 'Bhawarkua, Indore',
    locality: 'Bhawarkua',
    subLocality: 'Vishnupuri / IT Park',
    city: 'Indore',
    state: 'Madhya Pradesh',
    pincode: '452014',
    latitude: 22.6926,
    longitude: 75.8676,
    formattedAddress: 'Bhawarkua, AB Road, Indore, MP - 452014',
    isInsideIndia: true,
    deliveryEta: '15-20 min'
  },
  {
    id: 'idx-annapurna',
    name: 'Annapurna, Indore',
    locality: 'Annapurna',
    subLocality: 'Sudama Nagar / Usha Nagar',
    city: 'Indore',
    state: 'Madhya Pradesh',
    pincode: '452009',
    latitude: 22.7011,
    longitude: 75.8341,
    formattedAddress: 'Annapurna, Ranjeet Hanuman Road, Indore, MP - 452009',
    isInsideIndia: true,
    deliveryEta: '15-20 min'
  }
];

export const LocationModal: React.FC = () => {
  const {
    selectedLocation,
    serviceability,
    isLocationModalOpen,
    setIsLocationModalOpen,
    isGpsDetecting,
    detectGpsLocation,
    selectLocation,
    saveDeliveryAddress,
    savedAddresses,
    recentLocations,
    unserviceableCartNotice
  } = useLocation();

  const { user } = useAuth();

  // Wizard Step
  const [step, setStep] = useState<ModalStep>('DETECT');

  // Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<GeocodedLocation[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // Manual PIN code state
  const [manualPincode, setManualPincode] = useState('');
  const [pincodeCheckResult, setPincodeCheckResult] = useState<{
    pincode: string;
    isServiceable: boolean;
    estimatedDeliveryText: string;
  } | null>(null);
  const [isCheckingPincode, setIsCheckingPincode] = useState(false);

  // GPS Status Message
  const [gpsNotice, setGpsNotice] = useState<string | null>(null);

  // Map Coordinates & Geocoded Data
  const [mapCoords, setMapCoords] = useState<{ latitude: number; longitude: number }>({
    latitude: 22.7533,
    longitude: 75.8937
  });
  const [mapLocation, setMapLocation] = useState<GeocodedLocation | null>(null);
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false);

  // Address Form State
  const [houseNumber, setHouseNumber] = useState('');
  const [streetArea, setStreetArea] = useState('');
  const [landmark, setLandmark] = useState('');
  const [pincodeInput, setPincodeInput] = useState('452010');
  const [addressLabel, setAddressLabel] = useState<'Home' | 'Work' | 'Other'>('Home');
  const [isSavingAddress, setIsSavingAddress] = useState(false);
  const [addressFormError, setAddressFormError] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const reverseGeocodeTimerRef = useRef<any>(null);
  const prevOpenRef = useRef(false);

  // Synchronize modal state when modal opens
  useEffect(() => {
    if (isLocationModalOpen && !prevOpenRef.current) {
      setStep('DETECT');
      setSearchQuery('');
      setSearchResults([]);
      setAddressFormError(null);
      setGpsNotice(null);
      setPincodeCheckResult(null);

      if (selectedLocation) {
        setMapCoords({ latitude: selectedLocation.latitude, longitude: selectedLocation.longitude });
        setMapLocation(selectedLocation);
        setStreetArea(selectedLocation.locality || selectedLocation.subLocality || 'Vijay Nagar');
        setPincodeInput(selectedLocation.pincode || '452010');
      }

      setTimeout(() => inputRef.current?.focus(), 150);
    }
    prevOpenRef.current = isLocationModalOpen;
  }, [isLocationModalOpen, selectedLocation]);

  // Real-time Search: Instant local match across Indore hubs + Debounced query
  useEffect(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    // Instant local match for instantaneous typing feedback
    const instantLocal = INDORE_POPULAR_HUBS.filter((item) =>
      item.name.toLowerCase().includes(q) ||
      item.locality.toLowerCase().includes(q) ||
      (item.subLocality && item.subLocality.toLowerCase().includes(q)) ||
      item.pincode.startsWith(q)
    );
    setSearchResults(instantLocal);

    // Debounced remote query
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await request<{ results: GeocodedLocation[] }>(
          `/location/search?q=${encodeURIComponent(searchQuery.trim())}`
        );
        const remoteResults = (res.results || []).filter(
          (item) => item.city.toLowerCase() === 'indore' || item.pincode.startsWith('452') || item.pincode.startsWith('453')
        );
        const seen = new Set<string>();
        const merged: GeocodedLocation[] = [];

        for (const item of [...instantLocal, ...remoteResults]) {
          const key = `${item.locality.toLowerCase()}-${item.pincode}`;
          if (!seen.has(key)) {
            seen.add(key);
            merged.push(item);
          }
        }
        setSearchResults(merged);
      } catch (err) {
        console.warn('Search query error:', err);
      } finally {
        setIsSearching(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Handle Manual 6-Digit PIN Code Check
  const handleCheckPincode = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const pin = manualPincode.trim();
    if (!/^[1-9][0-9]{5}$/.test(pin)) {
      setPincodeCheckResult({
        pincode: pin,
        isServiceable: false,
        estimatedDeliveryText: 'Please enter a valid 6-digit PIN code (e.g. 452010)'
      });
      return;
    }

    setIsCheckingPincode(true);
    try {
      const res = await request<{
        pincode: string;
        isServiceable: boolean;
        estimatedDeliveryText: string;
        isIndoreLocal: boolean;
      }>(`/location/pincode/${encodeURIComponent(pin)}`);

      setPincodeCheckResult({
        pincode: pin,
        isServiceable: res.isServiceable,
        estimatedDeliveryText: res.estimatedDeliveryText
      });
    } catch (err: any) {
      setPincodeCheckResult({
        pincode: pin,
        isServiceable: pin.startsWith('452') || pin.startsWith('453'),
        estimatedDeliveryText: pin.startsWith('452') || pin.startsWith('453') ? '15-20 min' : 'Outside Indore hyperlocal delivery zone'
      });
    } finally {
      setIsCheckingPincode(false);
    }
  };

  // Reverse Geocode when map coordinates change
  const handleMapCoordsChange = useCallback((coords: { latitude: number; longitude: number }) => {
    setMapCoords(coords);
    setIsReverseGeocoding(true);

    if (reverseGeocodeTimerRef.current) {
      clearTimeout(reverseGeocodeTimerRef.current);
    }

    reverseGeocodeTimerRef.current = setTimeout(async () => {
      try {
        const res = await request<{ address: GeocodedLocation }>(
          `/location/reverse?lat=${coords.latitude}&lng=${coords.longitude}`
        );
        if (res.address) {
          setMapLocation(res.address);
          setStreetArea(res.address.locality || res.address.subLocality || 'Indore');
          setPincodeInput(res.address.pincode || '452001');
        }
      } catch (err) {
        console.warn('Map reverse geocode error:', err);
      } finally {
        setIsReverseGeocoding(false);
      }
    }, 350);
  }, []);

  if (!isLocationModalOpen) return null;

  // Handle GPS Detection Click (Optional, non-blocking)
  const handleDetectGPS = async () => {
    setGpsNotice(null);
    if (typeof window === 'undefined' || !navigator.geolocation) {
      setGpsNotice('Geolocation is not supported by your browser. Please select an Indore hub below.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setMapCoords({ latitude, longitude });
        setIsReverseGeocoding(true);
        setStep('MAP');

        try {
          const res = await request<{ address: GeocodedLocation }>(
            `/location/reverse?lat=${latitude}&lng=${longitude}`
          );
          if (res.address) {
            setMapLocation(res.address);
            setStreetArea(res.address.locality || res.address.subLocality || 'Indore');
            setPincodeInput(res.address.pincode || '452001');
          }
        } catch (err) {
          console.warn('GPS reverse geocode error:', err);
        } finally {
          setIsReverseGeocoding(false);
        }
      },
      (err) => {
        console.warn('GPS permission skipped/denied:', err);
        setGpsNotice('GPS permission was skipped or denied. You can select your locality or enter your PIN code below.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  // Handle selecting a hub or search suggestion directly
  const handleSelectLocation = (loc: GeocodedLocation) => {
    selectLocation(loc);
    setIsLocationModalOpen(false);
  };

  // Handle selecting a hub to customize on Map / Enter House Details
  const handleConfigureOnMap = (loc: GeocodedLocation) => {
    setMapCoords({ latitude: loc.latitude, longitude: loc.longitude });
    setMapLocation(loc);
    setStreetArea(loc.locality || loc.subLocality || 'Indore');
    setPincodeInput(loc.pincode || '452001');
    setStep('MAP');
  };

  // Handle selecting a saved address directly
  const handleSelectSavedAddress = (addr: CustomerAddress) => {
    const geocoded: GeocodedLocation = {
      id: `saved-${addr.id}`,
      name: `${addr.label}: ${addr.addressLine}`,
      locality: addr.landmark || addr.city,
      road: addr.addressLine,
      city: 'Indore',
      state: 'Madhya Pradesh',
      pincode: addr.pincode,
      latitude: addr.latitude,
      longitude: addr.longitude,
      formattedAddress: `${addr.addressLine}, Indore - ${addr.pincode}`,
      isInsideIndia: true,
      deliveryEta: '15-20 min'
    };
    selectLocation(geocoded);
    setIsLocationModalOpen(false);
  };

  // Handle "Deliver to Current Pin" on Map
  const handleConfirmMapLocation = () => {
    if (mapLocation) {
      selectLocation(mapLocation);
    } else {
      selectLocation({
        id: `indore-map-${Date.now()}`,
        name: `Indore Locality (${mapCoords.latitude.toFixed(3)}, ${mapCoords.longitude.toFixed(3)})`,
        locality: 'Indore Hyperlocal Zone',
        city: 'Indore',
        state: 'Madhya Pradesh',
        pincode: pincodeInput || '452001',
        latitude: mapCoords.latitude,
        longitude: mapCoords.longitude,
        formattedAddress: `Indore Coordinates: ${mapCoords.latitude.toFixed(4)}, ${mapCoords.longitude.toFixed(4)}`,
        isInsideIndia: true,
        deliveryEta: '15-20 min'
      });
    }
    setIsLocationModalOpen(false);
  };

  // Handle Saving Address Details
  const handleSaveAddressSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!houseNumber.trim()) {
      setAddressFormError('Please enter flat, house, or building number');
      return;
    }
    if (!streetArea.trim()) {
      setAddressFormError('Please enter street or area name');
      return;
    }
    if (!pincodeInput.trim() || !/^[1-9][0-9]{5}$/.test(pincodeInput.trim())) {
      setAddressFormError('Please enter a valid 6-digit Indian PIN code (e.g. 452010)');
      return;
    }

    setAddressFormError(null);
    setIsSavingAddress(true);

    try {
      await saveDeliveryAddress({
        label: addressLabel,
        houseNumber: houseNumber.trim(),
        streetArea: streetArea.trim(),
        landmark: landmark.trim() || undefined,
        city: 'Indore',
        state: 'Madhya Pradesh',
        pincode: pincodeInput.trim(),
        latitude: mapCoords.latitude,
        longitude: mapCoords.longitude
      });
      setIsLocationModalOpen(false);
    } catch (err: any) {
      setAddressFormError(err.message || 'Failed to save delivery address. Please try again.');
    } finally {
      setIsSavingAddress(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="location-modal-title"
    >
      <div
        className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ================= STEP 1: DETECT, SEARCH & POPULAR HUBS ================= */}
        {step === 'DETECT' && (
          <>
            {/* Header */}
            <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between gap-4 bg-slate-50/70">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full bg-forest-900 text-amber-300 font-black text-[10px] uppercase tracking-wider">
                    Indore Hyperlocal
                  </span>
                  <span className="text-[11px] font-bold text-forest-700">3 km Delivery Radius</span>
                </div>
                <h2 id="location-modal-title" className="text-lg sm:text-xl font-black text-slate-900 tracking-tight mt-1">
                  Choose delivery location in Indore
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  15-20 min doorstep delivery from your nearest neighbourhood store
                </p>
              </div>
              <button
                onClick={() => setIsLocationModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-800 transition cursor-pointer shrink-0"
                aria-label="Close location selector"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-5">
              {/* Active Delivery Location Card */}
              {selectedLocation && (
                <div className="bg-emerald-500/10 border border-emerald-200 rounded-2xl p-3.5 flex items-start justify-between gap-3 text-xs">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 block">
                        Active Indore Delivery Location
                      </span>
                      <p className="font-bold text-slate-900 text-xs sm:text-sm">
                        {selectedLocation.locality ? `${selectedLocation.locality}, ` : ''}Indore
                      </p>
                      <p className="text-[11px] text-slate-600 truncate mt-0.5 max-w-xs">
                        {selectedLocation.subLocality ? `${selectedLocation.subLocality} • ` : ''}PIN: {selectedLocation.pincode || '452010'}
                      </p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-900 font-bold text-[10px] shrink-0">
                    {selectedLocation.deliveryEta || (serviceability?.isAnyStoreServiceable ? serviceability.deliveryEta : '15-20 min')}
                  </span>
                </div>
              )}

              {/* Unserviceable Notice */}
              {unserviceableCartNotice && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-bold">Hyperlocal Serviceability Notice</p>
                    <p className="text-[11px] text-amber-800 mt-0.5">{unserviceableCartNotice}</p>
                  </div>
                </div>
              )}

              {/* 1. Detect My Current Location (Optional GPS) */}
              <div>
                <button
                  type="button"
                  onClick={handleDetectGPS}
                  disabled={isGpsDetecting}
                  className="w-full py-3.5 px-4 rounded-2xl bg-[#0B1F3B] hover:bg-slate-800 text-white text-xs font-black flex items-center justify-center gap-2.5 transition shadow-xs disabled:opacity-50 cursor-pointer active:scale-[0.99]"
                >
                  {isGpsDetecting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                      <span>Detecting your precise GPS location...</span>
                    </>
                  ) : (
                    <>
                      <Navigation className="w-4 h-4 text-amber-400" />
                      <span>Detect My Current Location (Optional GPS)</span>
                    </>
                  )}
                </button>
                {gpsNotice && (
                  <p className="text-[11px] font-semibold text-amber-800 mt-1.5 flex items-center gap-1 bg-amber-50 p-2 rounded-xl border border-amber-200">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 text-amber-600" />
                    <span>{gpsNotice}</span>
                  </p>
                )}
                <p className="text-[10px] text-slate-400 text-center mt-1">
                  GPS is completely optional. You can pick your Indore hub or enter your PIN code below.
                </p>
              </div>

              {/* 2. Search Indore Localities */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 block">
                  Search Indore Localities & Landmarks
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
                  <input
                    ref={inputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search Vijay Nagar, Palasia, Rajwada, PIN 452010..."
                    className="w-full pl-10 pr-9 py-2.5 text-xs sm:text-sm bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium transition"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Search Results Dropdown */}
              {isSearching ? (
                <div className="py-4 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-[#0B1F3B]" />
                  <span>Searching Indore localities...</span>
                </div>
              ) : searchResults.length > 0 ? (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Indore Results ({searchResults.length})
                  </p>
                  <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs max-h-56 overflow-y-auto">
                    {searchResults.map((loc) => (
                      <div
                        key={loc.id}
                        className="p-3 hover:bg-emerald-50/50 flex items-center justify-between gap-3 transition group"
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectLocation(loc)}
                          className="flex items-start gap-2.5 flex-1 min-w-0 text-left cursor-pointer"
                        >
                          <MapPin className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 mt-0.5 shrink-0 transition" />
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-emerald-800 transition">
                              {loc.name}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate mt-0.5">
                              {loc.subLocality || loc.formattedAddress}
                            </p>
                          </div>
                        </button>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleConfigureOnMap(loc)}
                            className="px-2 py-1 rounded-lg text-[10px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
                            title="Adjust on Map"
                          >
                            Map
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSelectLocation(loc)}
                            className="px-2.5 py-1 rounded-lg text-[10px] font-black bg-emerald-600 hover:bg-emerald-700 text-white transition shadow-2xs"
                          >
                            Select
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : searchQuery ? (
                <div className="py-4 text-center text-xs text-slate-500 space-y-1 bg-slate-50 rounded-2xl p-4 border border-slate-200">
                  <p className="font-bold text-slate-700">No Indore locality matched &ldquo;{searchQuery}&rdquo;</p>
                  <p className="text-[11px] text-slate-400">
                    Try typing your 6-digit PIN code (e.g. 452010, 452001) or pick from the popular hubs below.
                  </p>
                </div>
              ) : null}

              {/* 3. Popular Indore Hubs (Chips Grid) */}
              {!searchQuery && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      <span>Popular Indore Hubs</span>
                    </span>
                    <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      15-20 min Express
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-2 gap-2">
                    {INDORE_POPULAR_HUBS.map((hub) => (
                      <button
                        key={hub.id}
                        type="button"
                        onClick={() => handleSelectLocation(hub)}
                        className={`text-left p-2.5 sm:p-3 rounded-2xl border transition flex items-start gap-2.5 cursor-pointer group ${
                          selectedLocation?.locality === hub.locality
                            ? 'border-emerald-500 bg-emerald-50/50 ring-1 ring-emerald-500'
                            : 'border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/20'
                        }`}
                      >
                        <div className="w-7 h-7 rounded-xl bg-slate-100 group-hover:bg-emerald-100 flex items-center justify-center text-slate-600 group-hover:text-emerald-700 shrink-0 mt-0.5 transition">
                          <MapPin className="w-3.5 h-3.5" />
                        </div>
                        <div className="truncate min-w-0 flex-1">
                          <p className="text-xs font-black text-slate-900 group-hover:text-emerald-800 truncate">
                            {hub.locality}
                          </p>
                          <p className="text-[10px] text-slate-500 truncate mt-0.5">
                            {hub.pincode} • {hub.deliveryEta || '15-20 min'}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 4. Manual 6-Digit PIN-Code Entry */}
              {!searchQuery && (
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                      <Hash className="w-3.5 h-3.5 text-forest-800" />
                      <span>Enter 6-Digit Indore PIN Code</span>
                    </label>
                    <span className="text-[10px] text-slate-400">e.g. 452010, 452001</span>
                  </div>

                  <form onSubmit={handleCheckPincode} className="flex gap-2">
                    <input
                      type="text"
                      maxLength={6}
                      value={manualPincode}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, '');
                        setManualPincode(digits);
                        if (digits.length === 6) {
                          setPincodeCheckResult(null);
                        }
                      }}
                      placeholder="e.g. 452010"
                      className="flex-1 px-3.5 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 font-mono font-bold tracking-wider"
                    />
                    <button
                      type="submit"
                      disabled={isCheckingPincode || manualPincode.length !== 6}
                      className="px-4 py-2 rounded-xl bg-[#0B1F3B] hover:bg-slate-800 text-white text-xs font-black transition disabled:opacity-40 cursor-pointer shrink-0"
                    >
                      {isCheckingPincode ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Check PIN'}
                    </button>
                  </form>

                  {pincodeCheckResult && (
                    <div
                      className={`p-2.5 rounded-xl text-xs flex items-center justify-between gap-2 border ${
                        pincodeCheckResult.isServiceable
                          ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                          : 'bg-amber-50 text-amber-900 border-amber-200'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {pincodeCheckResult.isServiceable ? (
                          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : (
                          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                        )}
                        <span className="font-semibold truncate">
                          PIN {pincodeCheckResult.pincode}: {pincodeCheckResult.estimatedDeliveryText}
                        </span>
                      </div>
                      {pincodeCheckResult.isServiceable && (
                        <button
                          type="button"
                          onClick={() => {
                            const matchedHub = INDORE_POPULAR_HUBS.find((h) => h.pincode === pincodeCheckResult.pincode);
                            handleSelectLocation(
                              matchedHub || {
                                id: `pin-${pincodeCheckResult.pincode}`,
                                name: `Indore PIN ${pincodeCheckResult.pincode}`,
                                locality: `Indore PIN ${pincodeCheckResult.pincode}`,
                                city: 'Indore',
                                state: 'Madhya Pradesh',
                                pincode: pincodeCheckResult.pincode,
                                latitude: 22.7244,
                                longitude: 75.8839,
                                formattedAddress: `Indore, MP - ${pincodeCheckResult.pincode}`,
                                isInsideIndia: true,
                                deliveryEta: '15-20 min'
                              }
                            );
                          }}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-black text-[10px] hover:bg-emerald-700 shrink-0"
                        >
                          Deliver Here
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* 5. Saved Addresses Section */}
              {!searchQuery && savedAddresses.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Your Saved Indore Addresses
                  </p>
                  <div className="space-y-2">
                    {savedAddresses.map((addr) => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => handleSelectSavedAddress(addr)}
                        className="w-full text-left p-3 rounded-2xl border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/30 transition flex items-start gap-3 group cursor-pointer"
                      >
                        <div className="w-8 h-8 rounded-xl bg-slate-100 group-hover:bg-emerald-100 flex items-center justify-center text-slate-600 group-hover:text-emerald-700 shrink-0 transition">
                          {addr.label.toLowerCase() === 'home' ? (
                            <Home className="w-4 h-4" />
                          ) : addr.label.toLowerCase() === 'work' ? (
                            <Briefcase className="w-4 h-4" />
                          ) : (
                            <Building className="w-4 h-4" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black text-slate-900">{addr.label}</span>
                            {addr.isDefault && (
                              <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold text-[9px]">
                                Default
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-600 truncate mt-0.5">{addr.addressLine}</p>
                          <p className="text-[10px] text-slate-400 truncate">
                            {addr.city} - {addr.pincode}
                          </p>
                        </div>
                        <span className="text-[10px] font-bold text-emerald-700 self-center px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-100">
                          Deliver Here
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 6. Enter Full Manual Delivery Address Link */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setStep('ADDRESS')}
                  className="w-full py-3 px-4 rounded-2xl border border-dashed border-slate-300 hover:border-forest-800 hover:bg-forest-50/40 text-forest-900 text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <MapPinned className="w-4 h-4 text-forest-800" />
                  <span>Enter Full Manual Delivery Address (House / Flat / Floor)</span>
                </button>
              </div>
            </div>
          </>
        )}

        {/* ================= STEP 2: CONFIRM ON MAP ================= */}
        {step === 'MAP' && (
          <>
            {/* Header */}
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between gap-3 bg-slate-50/70">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStep('DETECT')}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 hover:text-slate-900 transition cursor-pointer"
                  aria-label="Back to location list"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div>
                  <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                    Confirm Indore delivery pin
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Adjust the map pin to match your doorstep in Indore
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsLocationModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-800 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Map Container */}
            <div className="p-4 sm:p-5 space-y-4">
              <InteractiveLocationMap
                latitude={mapCoords.latitude}
                longitude={mapCoords.longitude}
                onCoordinatesChange={handleMapCoordsChange}
                className="h-64 sm:h-72 w-full shadow-inner rounded-2xl overflow-hidden border border-slate-200"
              />

              {/* Live Geocoded Address Preview Card */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="w-7 h-7 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                        Selected Indore Pin
                      </span>
                      {isReverseGeocoding && (
                        <span className="flex items-center gap-1 text-[10px] font-semibold text-amber-600">
                          <Loader2 className="w-3 h-3 animate-spin" /> Updating...
                        </span>
                      )}
                    </div>
                    <p className="font-bold text-slate-900 text-xs sm:text-sm truncate">
                      {mapLocation?.locality || mapLocation?.name || 'Indore Hyperlocal Zone'}
                    </p>
                    <p className="text-[11px] text-slate-600 truncate mt-0.5">
                      Indore, Madhya Pradesh {pincodeInput ? `• PIN: ${pincodeInput}` : ''}
                    </p>
                  </div>
                </div>

                <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-900 font-bold text-[10px] shrink-0">
                  {mapLocation?.deliveryEta || '15-20 min'}
                </span>
              </div>

              {/* CTAs */}
              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={() => setStep('ADDRESS')}
                  className="w-full py-3.5 px-4 rounded-2xl bg-[#0B1F3B] hover:bg-slate-800 text-white text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition shadow-md cursor-pointer active:scale-[0.99]"
                >
                  <span>Confirm & Enter House Details</span>
                  <ArrowRight className="w-4 h-4 text-amber-400" />
                </button>

                <button
                  type="button"
                  onClick={handleConfirmMapLocation}
                  className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                >
                  Deliver Here directly (No House # Needed)
                </button>
              </div>
            </div>
          </>
        )}

        {/* ================= STEP 3: MANUAL ADDRESS DETAILS ================= */}
        {step === 'ADDRESS' && (
          <>
            {/* Header */}
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between gap-3 bg-slate-50/70">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStep('DETECT')}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 hover:text-slate-900 transition cursor-pointer"
                  aria-label="Back"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div>
                  <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                    Enter Indore delivery address
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Accurate flat & floor details ensure 15-20 min doorstep delivery
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsLocationModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-800 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Address Form Form */}
            <form onSubmit={handleSaveAddressSubmit} className="p-5 overflow-y-auto flex-1 space-y-4">
              {/* Locality Summary Bar */}
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-2.5 flex items-center justify-between text-xs text-emerald-900">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="font-bold">
                    {streetArea || 'Selected Locality'}, Indore (MP)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setStep('MAP')}
                  className="text-[10px] font-black uppercase tracking-wider text-emerald-700 hover:underline cursor-pointer"
                >
                  Adjust Pin
                </button>
              </div>

              {addressFormError && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-red-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
                  <span>{addressFormError}</span>
                </div>
              )}

              {/* Form Fields */}
              <div className="space-y-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    House / Flat / Floor / Building Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={houseNumber}
                    onChange={(e) => setHouseNumber(e.target.value)}
                    placeholder="e.g. Flat 402, 4th Floor, Shanti Heights"
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium transition"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Street / Colony / Locality <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={streetArea}
                    onChange={(e) => setStreetArea(e.target.value)}
                    placeholder="e.g. Scheme 54, Near C21 Mall, Vijay Nagar"
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium transition"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Landmark <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    placeholder="e.g. Opposite C21 Mall / Near Palasia Police Station"
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium transition"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">City & State</label>
                    <input
                      type="text"
                      readOnly
                      value="Indore, Madhya Pradesh"
                      className="w-full px-3 py-2 text-xs bg-slate-100 border border-slate-200 rounded-xl font-bold text-slate-700 cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">6-Digit PIN Code <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      maxLength={6}
                      required
                      value={pincodeInput}
                      onChange={(e) => setPincodeInput(e.target.value.replace(/\D/g, ''))}
                      placeholder="e.g. 452010"
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
                    />
                  </div>
                </div>

                {/* Save As Label */}
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1.5">
                    Save Address As
                  </label>
                  <div className="flex gap-2">
                    {(['Home', 'Work', 'Other'] as const).map((label) => (
                      <button
                        key={label}
                        type="button"
                        onClick={() => setAddressLabel(label)}
                        className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                          addressLabel === label
                            ? 'bg-[#0B1F3B] text-white shadow-xs'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                      >
                        {label === 'Home' && <Home className="w-3.5 h-3.5" />}
                        {label === 'Work' && <Briefcase className="w-3.5 h-3.5" />}
                        {label === 'Other' && <Building className="w-3.5 h-3.5" />}
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="pt-2 space-y-2">
                <button
                  type="submit"
                  disabled={isSavingAddress}
                  className="w-full py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition shadow-md disabled:opacity-50 cursor-pointer active:scale-[0.99]"
                >
                  {isSavingAddress ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Saving delivery address...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Save & Deliver to this Address</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setStep('DETECT')}
                  className="w-full py-2 text-xs font-bold text-slate-500 hover:text-slate-800 transition cursor-pointer"
                >
                  Cancel & Choose Hub
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
};

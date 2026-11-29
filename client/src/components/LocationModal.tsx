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
  Bookmark,
  Check,
  AlertCircle,
  ChevronLeft,
  ArrowRight,
  Loader2,
  Building,
  ShieldCheck,
  Sparkles
} from 'lucide-react';

type ModalStep = 'DETECT' | 'MAP' | 'ADDRESS';

const QUICK_SEARCH_INDEX: GeocodedLocation[] = [
  {
    id: 'idx-vijay-nagar',
    name: 'Vijay Nagar, Indore',
    locality: 'Vijay Nagar',
    city: 'Indore',
    state: 'Madhya Pradesh',
    pincode: '452010',
    latitude: 22.7533,
    longitude: 75.8937,
    formattedAddress: 'Vijay Nagar, Indore, Madhya Pradesh - 452010',
    isInsideIndia: true,
    deliveryEta: '15-20 min'
  },
  {
    id: 'idx-palasia',
    name: 'Palasia, Indore',
    locality: 'Palasia',
    city: 'Indore',
    state: 'Madhya Pradesh',
    pincode: '452001',
    latitude: 22.7244,
    longitude: 75.8839,
    formattedAddress: 'Palasia, Indore, Madhya Pradesh - 452001',
    isInsideIndia: true,
    deliveryEta: '15-20 min'
  },
  {
    id: 'idx-bhopal-mpnagar',
    name: 'MP Nagar, Bhopal',
    locality: 'MP Nagar',
    city: 'Bhopal',
    state: 'Madhya Pradesh',
    pincode: '462011',
    latitude: 23.2332,
    longitude: 77.4338,
    formattedAddress: 'MP Nagar, Bhopal, Madhya Pradesh - 462011',
    isInsideIndia: true,
    deliveryEta: 'Expanding Soon'
  },
  {
    id: 'idx-delhi-rohini',
    name: 'Rohini, Delhi',
    locality: 'Rohini',
    city: 'Delhi',
    state: 'Delhi',
    pincode: '110085',
    latitude: 28.7159,
    longitude: 77.1147,
    formattedAddress: 'Rohini, Delhi - 110085',
    isInsideIndia: true,
    deliveryEta: 'Expanding Soon'
  },
  {
    id: 'idx-mumbai-andheri',
    name: 'Andheri West, Mumbai',
    locality: 'Andheri West',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400053',
    latitude: 19.1363,
    longitude: 72.8277,
    formattedAddress: 'Andheri West, Mumbai, Maharashtra - 400053',
    isInsideIndia: true,
    deliveryEta: 'Expanding Soon'
  },
  {
    id: 'idx-bengaluru-koramangala',
    name: 'Koramangala, Bengaluru',
    locality: 'Koramangala',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560034',
    latitude: 12.9352,
    longitude: 77.6245,
    formattedAddress: 'Koramangala, Bengaluru, Karnataka - 560034',
    isInsideIndia: true,
    deliveryEta: 'Expanding Soon'
  }
];

export const LocationModal: React.FC = () => {
  const {
    selectedLocation,
    serviceability,
    isLocationModalOpen,
    setIsLocationModalOpen,
    isGpsDetecting,
    gpsError,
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
  const [cityInput, setCityInput] = useState('');
  const [stateInput, setStateInput] = useState('');
  const [pincodeInput, setPincodeInput] = useState('');
  const [addressLabel, setAddressLabel] = useState<'Home' | 'Work' | 'Other'>('Home');
  const [isSavingAddress, setIsSavingAddress] = useState(false);
  const [addressFormError, setAddressFormError] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const reverseGeocodeTimerRef = useRef<any>(null);
  const prevOpenRef = useRef(false);

  // Synchronize modal state ONLY when modal transitions from closed to open
  useEffect(() => {
    if (isLocationModalOpen && !prevOpenRef.current) {
      setStep('DETECT');
      setSearchQuery('');
      setSearchResults([]);
      setAddressFormError(null);

      if (selectedLocation) {
        setMapCoords({ latitude: selectedLocation.latitude, longitude: selectedLocation.longitude });
        setMapLocation(selectedLocation);
        setStreetArea(selectedLocation.locality || selectedLocation.subLocality || '');
        setCityInput(selectedLocation.city || 'Indore');
        setStateInput(selectedLocation.state || 'Madhya Pradesh');
        setPincodeInput(selectedLocation.pincode || '');
      }

      setTimeout(() => inputRef.current?.focus(), 150);
    }
    prevOpenRef.current = isLocationModalOpen;
  }, [isLocationModalOpen, selectedLocation]);

  // Real-time Search: Instant local match + Debounced remote query
  useEffect(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    // 1. Instant local match for instantaneous typing feedback
    const instantLocal = QUICK_SEARCH_INDEX.filter((item) =>
      item.name.toLowerCase().includes(q) ||
      item.locality.toLowerCase().includes(q) ||
      item.city.toLowerCase().includes(q) ||
      item.pincode.startsWith(q)
    );
    setSearchResults(instantLocal);

    // 2. Debounced API search for all India localities
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await request<{ results: GeocodedLocation[] }>(
          `/location/search?q=${encodeURIComponent(searchQuery.trim())}`
        );
        const remoteResults = res.results || [];
        const seen = new Set<string>();
        const merged: GeocodedLocation[] = [];

        for (const item of [...instantLocal, ...remoteResults]) {
          const key = `${item.city.toLowerCase()}-${item.locality.toLowerCase()}`;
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
    }, 220);

    return () => clearTimeout(timer);
  }, [searchQuery]);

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
          setStreetArea(res.address.locality || res.address.subLocality || '');
          setCityInput(res.address.city || '');
          setStateInput(res.address.state || '');
          setPincodeInput(res.address.pincode || '');
        }
      } catch (err) {
        console.warn('Map reverse geocode error:', err);
      } finally {
        setIsReverseGeocoding(false);
      }
    }, 350);
  }, []);

  if (!isLocationModalOpen) return null;

  // Handle GPS Detection Click
  const handleDetectGPS = async () => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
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
            setStreetArea(res.address.locality || res.address.subLocality || '');
            setCityInput(res.address.city || '');
            setStateInput(res.address.state || '');
            setPincodeInput(res.address.pincode || '');
          }
        } catch (err) {
          console.warn('GPS reverse geocode error:', err);
        } finally {
          setIsReverseGeocoding(false);
        }
      },
      (err) => {
        console.warn('GPS permission error:', err);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  // Handle selecting a search suggestion
  const handleSelectSearchResult = (loc: GeocodedLocation) => {
    setMapCoords({ latitude: loc.latitude, longitude: loc.longitude });
    setMapLocation(loc);
    setStreetArea(loc.locality || loc.subLocality || '');
    setCityInput(loc.city || '');
    setStateInput(loc.state || '');
    setPincodeInput(loc.pincode || '');
    setStep('MAP');
  };

  // Handle selecting a saved address directly
  const handleSelectSavedAddress = (addr: CustomerAddress) => {
    const geocoded: GeocodedLocation = {
      id: `saved-${addr.id}`,
      name: `${addr.label}: ${addr.addressLine}`,
      locality: addr.landmark || addr.city,
      road: addr.addressLine,
      city: addr.city,
      state: 'Madhya Pradesh',
      pincode: addr.pincode,
      latitude: addr.latitude,
      longitude: addr.longitude,
      formattedAddress: `${addr.addressLine}, ${addr.city} - ${addr.pincode}`,
      isInsideIndia: true
    };
    selectLocation(geocoded);
    setIsLocationModalOpen(false);
  };

  // Handle "Just Browse Here" on Map
  const handleJustBrowseHere = () => {
    if (mapLocation) {
      selectLocation(mapLocation);
    } else {
      selectLocation({
        id: `browsing-${Date.now()}`,
        name: `Locality (${mapCoords.latitude.toFixed(3)}, ${mapCoords.longitude.toFixed(3)})`,
        locality: 'Current Area',
        city: 'Indore',
        state: 'Madhya Pradesh',
        pincode: '',
        latitude: mapCoords.latitude,
        longitude: mapCoords.longitude,
        formattedAddress: `Coordinates: ${mapCoords.latitude.toFixed(4)}, ${mapCoords.longitude.toFixed(4)}`,
        isInsideIndia: true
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
      setAddressFormError('Please enter a valid 6-digit Indian PIN code');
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
        city: cityInput.trim() || 'Indore',
        state: stateInput.trim() || 'Madhya Pradesh',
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
        {/* ================= STEP 1: DETECT & SEARCH ================= */}
        {step === 'DETECT' && (
          <>
            {/* Header */}
            <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between gap-4 bg-slate-50/50">
              <div>
                <h2 id="location-modal-title" className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                  Choose delivery location
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Detect your location or search your locality across India
                </p>
              </div>
              <button
                onClick={() => setIsLocationModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-800 transition cursor-pointer"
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
                        Active Delivery Location
                      </span>
                      <p className="font-bold text-slate-900 text-xs sm:text-sm">
                        {selectedLocation.locality ? `${selectedLocation.locality}, ` : ''}{selectedLocation.city}
                      </p>
                      <p className="text-[11px] text-slate-600 truncate mt-0.5 max-w-xs">
                        {selectedLocation.state} {selectedLocation.pincode ? `• ${selectedLocation.pincode}` : ''}
                      </p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-900 font-bold text-[10px] shrink-0">
                    {selectedLocation.deliveryEta || (serviceability?.isAnyStoreServiceable ? serviceability.deliveryEta : 'Hyperlocal')}
                  </span>
                </div>
              )}

              {/* Unserviceable Notice */}
              {unserviceableCartNotice && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-bold">Cart Items Notice</p>
                    <p className="text-[11px] text-amber-800 mt-0.5">{unserviceableCartNotice}</p>
                  </div>
                </div>
              )}

              {/* Primary GPS Detection CTA */}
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
                      <span>Detect my current location (GPS)</span>
                    </>
                  )}
                </button>
                {gpsError && (
                  <p className="text-[11px] font-semibold text-amber-700 mt-1.5 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{gpsError}</span>
                  </p>
                )}
              </div>

              {/* Divider */}
              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-slate-200"></div>
                <span className="flex-shrink mx-3 text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                  Or Search Location
                </span>
                <div className="flex-grow border-t border-slate-200"></div>
              </div>

              {/* Search Bar */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
                <input
                  ref={inputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search city, locality, or 6-digit PIN across India..."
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

              {/* Search Results Dropdown */}
              {isSearching ? (
                <div className="py-6 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-[#0B1F3B]" />
                  <span>Searching locations across India...</span>
                </div>
              ) : searchResults.length > 0 ? (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Suggestions ({searchResults.length})
                  </p>
                  <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
                    {searchResults.map((loc) => (
                      <button
                        key={loc.id}
                        type="button"
                        onClick={() => handleSelectSearchResult(loc)}
                        className="w-full text-left p-3 hover:bg-emerald-50/50 flex items-start gap-3 transition group cursor-pointer"
                      >
                        <MapPin className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 mt-0.5 shrink-0 transition" />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-emerald-800 transition">
                            {loc.name}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">
                            {loc.formattedAddress}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-slate-700 shrink-0 self-center" />
                      </button>
                    ))}
                  </div>
                </div>
              ) : searchQuery ? (
                <div className="py-6 text-center text-xs text-slate-500 space-y-1">
                  <p className="font-bold text-slate-700">No matching location found</p>
                  <p className="text-[11px] text-slate-400">
                    Try searching by 6-digit PIN code (e.g. 452010, 110001, 560034) or nearby landmark.
                  </p>
                </div>
              ) : null}

              {/* Saved Addresses Section (Quick Pills) */}
              {!searchQuery && savedAddresses.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Saved Addresses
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

              {/* Recent Locations */}
              {!searchQuery && recentLocations.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Recent Locations
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {recentLocations.slice(0, 4).map((loc) => (
                      <button
                        key={loc.id}
                        type="button"
                        onClick={() => handleSelectSearchResult(loc)}
                        className="text-left p-2.5 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition flex items-center gap-2 cursor-pointer"
                      >
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <div className="truncate min-w-0">
                          <p className="text-xs font-bold text-slate-800 truncate">{loc.name}</p>
                          <p className="text-[10px] text-slate-500 truncate">{loc.city}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* ================= STEP 2: CONFIRM ON MAP ================= */}
        {step === 'MAP' && (
          <>
            {/* Header */}
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between gap-3 bg-slate-50/50">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStep('DETECT')}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 hover:text-slate-900 transition cursor-pointer"
                  aria-label="Back to location search"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div>
                  <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                    Confirm location on map
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Drag the map to place the pin directly on your building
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
                className="h-64 sm:h-72 w-full shadow-inner"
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
                        Selected Pin Location
                      </span>
                      {isReverseGeocoding && (
                        <span className="flex items-center gap-1 text-[10px] font-semibold text-amber-600">
                          <Loader2 className="w-3 h-3 animate-spin" /> Updating...
                        </span>
                      )}
                    </div>
                    <p className="font-bold text-slate-900 text-xs sm:text-sm truncate">
                      {mapLocation?.locality || mapLocation?.name || 'Selected Location'}
                    </p>
                    <p className="text-[11px] text-slate-600 truncate mt-0.5">
                      {mapLocation?.city ? `${mapLocation.city}, ` : ''}{mapLocation?.state}{' '}
                      {mapLocation?.pincode ? `• ${mapLocation.pincode}` : ''}
                    </p>
                  </div>
                </div>

                <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-900 font-bold text-[10px] shrink-0">
                  {mapLocation?.deliveryEta || '15-20 min'}
                </span>
              </div>

              {/* CTAs */}
              <div className="space-y-2 pt-1">
                {/* Primary CTA: Confirm & Enter House Details */}
                <button
                  type="button"
                  onClick={() => setStep('ADDRESS')}
                  className="w-full py-3.5 px-4 rounded-2xl bg-[#0B1F3B] hover:bg-slate-800 text-white text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition shadow-md cursor-pointer active:scale-[0.99]"
                >
                  <span>Confirm & Enter House Details</span>
                  <ArrowRight className="w-4 h-4 text-amber-400" />
                </button>

                {/* Secondary CTA: Just Browse Here */}
                <button
                  type="button"
                  onClick={handleJustBrowseHere}
                  className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                >
                  Just Browse Here (No House # Needed)
                </button>
              </div>
            </div>
          </>
        )}

        {/* ================= STEP 3: MANUAL ADDRESS DETAILS ================= */}
        {step === 'ADDRESS' && (
          <>
            {/* Header */}
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between gap-3 bg-slate-50/50">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStep('MAP')}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 hover:text-slate-900 transition cursor-pointer"
                  aria-label="Back to map"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div>
                  <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                    Enter complete address
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Accurate house & floor details ensure swift doorstep delivery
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
                    {streetArea || mapLocation?.locality || 'Selected Location'}, {cityInput || mapLocation?.city}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setStep('MAP')}
                  className="text-[10px] font-black uppercase tracking-wider text-emerald-700 hover:underline cursor-pointer"
                >
                  Change Pin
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
                    placeholder="e.g. Flat 302, 3rd Floor, Lotus Court"
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium transition"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">
                    Street / Colony / Area <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={streetArea}
                    onChange={(e) => setStreetArea(e.target.value)}
                    placeholder="e.g. Scheme 54, Vijay Nagar"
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
                    placeholder="e.g. Opposite C21 Mall / Near Apollo Hospital"
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium transition"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">City</label>
                    <input
                      type="text"
                      value={cityInput}
                      onChange={(e) => setCityInput(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">State</label>
                    <input
                      type="text"
                      value={stateInput}
                      onChange={(e) => setStateInput(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">PIN Code</label>
                    <input
                      type="text"
                      maxLength={6}
                      value={pincodeInput}
                      onChange={(e) => setPincodeInput(e.target.value.replace(/\D/g, ''))}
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
                  onClick={() => setStep('MAP')}
                  className="w-full py-2 text-xs font-bold text-slate-500 hover:text-slate-800 transition cursor-pointer"
                >
                  Back to Map
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
};

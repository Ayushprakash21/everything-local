import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { GeocodedLocation, ServiceabilityInfo, CustomerAddress } from '../types';
import { request } from '../api/client';
import { useAuth } from './AuthContext';

export type MarketplaceScope = 'INDORE' | 'INDIA';

export interface NationwideDestination {
  state: string;
  city: string;
  pincode: string;
  isServiceable: boolean;
  estimatedDeliveryText: string;
  hub?: string;
}

export interface DeliveryAddressData {
  id?: string;
  label: 'Home' | 'Work' | 'Other' | string;
  houseNumber: string;
  streetArea: string;
  landmark?: string;
  floor?: string;
  city: string;
  state: string;
  pincode: string;
  latitude: number;
  longitude: number;
}

interface LocationContextType {
  coords: { latitude: number; longitude: number };
  selectedLocation: GeocodedLocation | null;
  detectedGpsLocation: GeocodedLocation | null;
  confirmedDeliveryAddress: DeliveryAddressData | null;
  showGpsConfirmationModal: boolean;
  setShowGpsConfirmationModal: (show: boolean) => void;
  confirmDetectedLocation: () => void;
  rejectDetectedLocation: () => void;
  serviceability: ServiceabilityInfo | null;
  isGpsDetecting: boolean;
  gpsPermissionStatus: 'prompt' | 'granted' | 'denied' | 'unsupported';
  gpsError: string | null;
  isLocationModalOpen: boolean;
  setIsLocationModalOpen: (open: boolean) => void;
  savedAddresses: CustomerAddress[];
  recentLocations: GeocodedLocation[];
  unserviceableCartNotice: string | null;
  setUnserviceableCartNotice: (notice: string | null) => void;
  detectGpsLocation: (autoConfirm?: boolean) => Promise<boolean>;
  selectLocation: (loc: GeocodedLocation) => void;
  refreshServiceability: (customCoords?: { latitude: number; longitude: number }) => Promise<void>;
  saveCurrentAddress: (label: string, addressLine: string, landmark?: string) => Promise<void>;
  saveDeliveryAddress: (addr: DeliveryAddressData) => Promise<void>;
  deleteSavedAddress: (id: string) => Promise<void>;
  setDefaultSavedAddress: (id: string) => Promise<void>;
  // Backwards compatibility
  marketplaceScope: MarketplaceScope;
  setMarketplaceScope: (scope: MarketplaceScope) => void;
  nationwideDestination: NationwideDestination | null;
  setNationwideDestination: (dest: NationwideDestination | null) => void;
  verifyPincode: (pincode: string, state?: string, city?: string) => Promise<NationwideDestination>;
}

const LocationContext = createContext<LocationContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY = 'everything_local_selected_location';
const RECENT_LOCATIONS_KEY = 'everything_local_recent_locations';
const LOCATION_CONFIRMED_KEY = 'everything_local_location_confirmed';
const DELIVERY_ADDRESS_KEY = 'everything_local_confirmed_delivery_address';

export const LocationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();

  // Selected confirmed location
  const [selectedLocation, setSelectedLocation] = useState<GeocodedLocation | null>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Temporarily detected location pending customer confirmation
  const [detectedGpsLocation, setDetectedGpsLocation] = useState<GeocodedLocation | null>(null);

  // Confirmed full delivery address (includes house/building details)
  const [confirmedDeliveryAddress, setConfirmedDeliveryAddress] = useState<DeliveryAddressData | null>(() => {
    try {
      const saved = localStorage.getItem(DELIVERY_ADDRESS_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [showGpsConfirmationModal, setShowGpsConfirmationModal] = useState<boolean>(false);

  const [coords, setCoords] = useState<{ latitude: number; longitude: number }>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.latitude && parsed.longitude) {
          return { latitude: parsed.latitude, longitude: parsed.longitude };
        }
      }
    } catch {}
    // Default initial coordinates (Vijay Nagar, Indore)
    return { latitude: 22.7533, longitude: 75.8937 };
  });

  const [serviceability, setServiceability] = useState<ServiceabilityInfo | null>(null);
  const [isGpsDetecting, setIsGpsDetecting] = useState<boolean>(false);
  const [gpsPermissionStatus, setGpsPermissionStatus] = useState<'prompt' | 'granted' | 'denied' | 'unsupported'>('prompt');
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState<boolean>(false);
  const [savedAddresses, setSavedAddresses] = useState<CustomerAddress[]>([]);
  const [recentLocations, setRecentLocations] = useState<GeocodedLocation[]>([]);
  const [unserviceableCartNotice, setUnserviceableCartNotice] = useState<string | null>(null);

  // Backwards compatibility states
  const [marketplaceScope, setMarketplaceScope] = useState<MarketplaceScope>('INDORE');
  const [nationwideDestination, setNationwideDestination] = useState<NationwideDestination | null>(null);

  // Fetch Serviceability based on coordinates
  const refreshServiceability = useCallback(async (customCoords?: { latitude: number; longitude: number }) => {
    const target = customCoords || coords;
    try {
      const res = await request<ServiceabilityInfo>(
        `/location/serviceability?lat=${target.latitude}&lng=${target.longitude}`
      );
      setServiceability(res);
    } catch (err) {
      console.warn('Failed to fetch serviceability:', err);
    }
  }, [coords]);

  // Load Recent Locations from LocalStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(RECENT_LOCATIONS_KEY);
      if (stored) {
        setRecentLocations(JSON.parse(stored));
      }
    } catch {}
  }, []);

  const addRecentLocation = (loc: GeocodedLocation) => {
    setRecentLocations((prev) => {
      const filtered = prev.filter((item) => item.id !== loc.id && item.name !== loc.name);
      const updated = [loc, ...filtered].slice(0, 6);
      try {
        localStorage.setItem(RECENT_LOCATIONS_KEY, JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  // Revalidate cart items when location changes (Never delete items silently)
  const validateCartItems = useCallback(async (loc: GeocodedLocation) => {
    try {
      const cartRaw = localStorage.getItem('everythinglocal_guest_cart_v1');
      const cartItems: any[] = [];
      if (cartRaw) {
        try {
          const parsed = JSON.parse(cartRaw);
          if (Array.isArray(parsed.items)) {
            cartItems.push(...parsed.items);
          }
        } catch {}
      }

      if (cartItems.length > 0) {
        const res = await request<{
          isAllServiceable: boolean;
          unserviceableCount: number;
          unserviceableItems: Array<{ storeName: string; reason: string }>;
          message: string;
        }>('/location/validate-cart', {
          method: 'POST',
          body: JSON.stringify({
            items: cartItems,
            lat: loc.latitude,
            lng: loc.longitude,
            city: loc.city
          })
        });

        if (!res.isAllServiceable && res.unserviceableCount > 0) {
          setUnserviceableCartNotice(res.message);
        } else {
          setUnserviceableCartNotice(null);
        }
      } else {
        setUnserviceableCartNotice(null);
      }
    } catch (err) {
      console.warn('Cart revalidation warning:', err);
    }
  }, []);

  // Customer selects a location explicitly
  const selectLocation = useCallback((loc: GeocodedLocation) => {
    setSelectedLocation(loc);
    setCoords({ latitude: loc.latitude, longitude: loc.longitude });
    setShowGpsConfirmationModal(false);
    setIsLocationModalOpen(false);
    addRecentLocation(loc);

    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(loc));
      localStorage.setItem(LOCATION_CONFIRMED_KEY, 'true');
    } catch {}

    refreshServiceability({ latitude: loc.latitude, longitude: loc.longitude });
    validateCartItems(loc);
  }, [refreshServiceability, validateCartItems]);

  // Customer confirms the automatically detected GPS location
  const confirmDetectedLocation = useCallback(() => {
    if (detectedGpsLocation) {
      selectLocation(detectedGpsLocation);
    }
    setShowGpsConfirmationModal(false);
  }, [detectedGpsLocation, selectLocation]);

  // Customer wants to choose a different location
  const rejectDetectedLocation = useCallback(() => {
    setShowGpsConfirmationModal(false);
    setIsLocationModalOpen(true);
  }, []);

  // Detect GPS Location via Browser Geolocation API
  const detectGpsLocation = useCallback(async (autoConfirm = false): Promise<boolean> => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      setGpsPermissionStatus('unsupported');
      setGpsError('Geolocation is not supported by your browser');
      return false;
    }

    setIsGpsDetecting(true);
    setGpsError(null);

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          setGpsPermissionStatus('granted');

          try {
            const res = await request<{ address: GeocodedLocation }>(
              `/location/reverse?lat=${lat}&lng=${lng}`
            );

            if (res.address) {
              const detected = res.address;
              setDetectedGpsLocation(detected);

              if (autoConfirm) {
                // If user explicitly pressed "Detect my location" button inside the modal
                selectLocation(detected);
              } else {
                // On initial visit: Show detection for customer confirmation
                setShowGpsConfirmationModal(true);
              }
            }
            setIsGpsDetecting(false);
            resolve(true);
          } catch (err) {
            console.error('Reverse geocode error:', err);
            const fallback: GeocodedLocation = {
              id: `gps-${Date.now()}`,
              name: `Detected Area (${lat.toFixed(3)}, ${lng.toFixed(3)})`,
              locality: 'Local Area',
              city: 'Detected City',
              state: 'India',
              pincode: '',
              latitude: lat,
              longitude: lng,
              formattedAddress: `Coordinates: ${lat.toFixed(4)}, ${lng.toFixed(4)}`,
              isInsideIndia: true
            };
            setDetectedGpsLocation(fallback);
            if (autoConfirm) selectLocation(fallback);
            else setShowGpsConfirmationModal(true);

            setIsGpsDetecting(false);
            resolve(true);
          }
        },
        (error) => {
          setIsGpsDetecting(false);
          setGpsPermissionStatus('denied');
          let msg = 'Could not detect your location.';
          if (error.code === error.PERMISSION_DENIED) {
            msg = 'Location permission was denied. Please search your city or PIN code.';
          } else if (error.code === error.POSITION_UNAVAILABLE) {
            msg = 'GPS location is currently unavailable. Please enter an address.';
          } else if (error.code === error.TIMEOUT) {
            msg = 'Location request timed out. Please search your locality.';
          }
          setGpsError(msg);
          resolve(false);
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
      );
    });
  }, [selectLocation]);

  // Fetch saved addresses from server for logged-in user
  const fetchSavedAddresses = useCallback(async () => {
    if (!user) {
      setSavedAddresses([]);
      return;
    }
    try {
      const res = await request<{ addresses: CustomerAddress[] }>('/customer/addresses');
      setSavedAddresses(res.addresses || []);

      const defaultAddr = res.addresses?.find((a) => a.isDefault);
      if (defaultAddr && !selectedLocation) {
        const geocoded: GeocodedLocation = {
          id: `saved-${defaultAddr.id}`,
          name: `${defaultAddr.label}: ${defaultAddr.addressLine}`,
          locality: defaultAddr.landmark || defaultAddr.city,
          road: defaultAddr.addressLine,
          city: defaultAddr.city,
          state: 'Madhya Pradesh',
          pincode: defaultAddr.pincode,
          latitude: defaultAddr.latitude,
          longitude: defaultAddr.longitude,
          formattedAddress: `${defaultAddr.addressLine}, ${defaultAddr.city} - ${defaultAddr.pincode}`
        };
        selectLocation(geocoded);
      }
    } catch (err) {
      console.warn('Failed to fetch saved addresses:', err);
    }
  }, [user, selectedLocation, selectLocation]);

  // Save Current Address to Customer Account
  const saveCurrentAddress = async (label: string, addressLine: string, landmark?: string) => {
    if (!user || !selectedLocation) return;
    try {
      await request('/customer/addresses', {
        method: 'POST',
        body: JSON.stringify({
          label,
          addressLine,
          landmark,
          city: selectedLocation.city || 'Indore',
          pincode: selectedLocation.pincode || '452001',
          latitude: selectedLocation.latitude,
          longitude: selectedLocation.longitude,
          isDefault: savedAddresses.length === 0
        })
      });
      await fetchSavedAddresses();
    } catch (err) {
      console.error('Failed to save address:', err);
      throw err;
    }
  };

  // Save Confirmed Delivery Address (includes house/building details)
  const saveDeliveryAddress = async (addr: DeliveryAddressData) => {
    setConfirmedDeliveryAddress(addr);
    try {
      localStorage.setItem(DELIVERY_ADDRESS_KEY, JSON.stringify(addr));
    } catch {}

    const fullLine = [addr.houseNumber, addr.floor, addr.streetArea].filter(Boolean).join(', ');
    const geocoded: GeocodedLocation = {
      id: `addr-${Date.now()}`,
      name: `${addr.label}: ${addr.streetArea || addr.city}`,
      locality: addr.streetArea || addr.city,
      subLocality: addr.landmark,
      city: addr.city,
      state: addr.state,
      pincode: addr.pincode,
      latitude: addr.latitude,
      longitude: addr.longitude,
      formattedAddress: `${fullLine}, ${addr.city}, ${addr.state} - ${addr.pincode}`,
      isInsideIndia: true
    };
    selectLocation(geocoded);

    if (user) {
      try {
        await request('/customer/addresses', {
          method: 'POST',
          body: JSON.stringify({
            label: addr.label,
            addressLine: fullLine,
            landmark: addr.landmark,
            city: addr.city,
            pincode: addr.pincode,
            latitude: addr.latitude,
            longitude: addr.longitude,
            isDefault: savedAddresses.length === 0
          })
        });
        await fetchSavedAddresses();
      } catch (err) {
        console.warn('Could not sync delivery address to account:', err);
      }
    }
  };

  const deleteSavedAddress = async (id: string) => {
    try {
      await request(`/customer/addresses/${id}`, { method: 'DELETE' });
      await fetchSavedAddresses();
    } catch (err) {
      console.error('Failed to delete address:', err);
      throw err;
    }
  };

  const setDefaultSavedAddress = async (id: string) => {
    try {
      await request(`/customer/addresses/${id}/default`, { method: 'PUT' });
      await fetchSavedAddresses();
    } catch (err) {
      console.error('Failed to set default address:', err);
      throw err;
    }
  };

  const verifyPincode = useCallback(async (pincode: string, state?: string, city?: string): Promise<NationwideDestination> => {
    const cleanPin = pincode.trim();
    const res = await request<{
      pincode: string;
      isServiceable: boolean;
      state: string;
      hub: string;
      estimatedDeliveryText: string;
    }>(`/location/pincode/${encodeURIComponent(cleanPin)}`);
    const dest: NationwideDestination = {
      pincode: res.pincode,
      state: state || res.state,
      city: city || res.hub.replace(' Hub', ''),
      isServiceable: res.isServiceable,
      estimatedDeliveryText: res.estimatedDeliveryText,
      hub: res.hub
    };
    return dest;
  }, []);

  const hasInitializedRef = useRef(false);

  // Initial Visit: Check saved delivery address or location (runs once on mount)
  useEffect(() => {
    if (hasInitializedRef.current) return;
    hasInitializedRef.current = true;

    const initLocation = async () => {
      try {
        // 1. Check if a full confirmed delivery address exists
        const savedDelivery = localStorage.getItem(DELIVERY_ADDRESS_KEY);
        if (savedDelivery) {
          const parsedDelivery = JSON.parse(savedDelivery) as DeliveryAddressData;
          setConfirmedDeliveryAddress(parsedDelivery);
          const fullLine = [parsedDelivery.houseNumber, parsedDelivery.floor, parsedDelivery.streetArea].filter(Boolean).join(', ');
          const geocoded: GeocodedLocation = {
            id: `addr-saved`,
            name: `${parsedDelivery.label}: ${parsedDelivery.streetArea || parsedDelivery.city}`,
            locality: parsedDelivery.streetArea || parsedDelivery.city,
            subLocality: parsedDelivery.landmark,
            city: parsedDelivery.city,
            state: parsedDelivery.state,
            pincode: parsedDelivery.pincode,
            latitude: parsedDelivery.latitude,
            longitude: parsedDelivery.longitude,
            formattedAddress: `${fullLine}, ${parsedDelivery.city}, ${parsedDelivery.state} - ${parsedDelivery.pincode}`,
            isInsideIndia: true
          };
          setSelectedLocation(geocoded);
          setCoords({ latitude: parsedDelivery.latitude, longitude: parsedDelivery.longitude });
          refreshServiceability({ latitude: parsedDelivery.latitude, longitude: parsedDelivery.longitude });
          return;
        }

        // 2. Check if a selected browsing location exists
        const isConfirmed = localStorage.getItem(LOCATION_CONFIRMED_KEY);
        const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (saved && isConfirmed === 'true') {
          const parsed = JSON.parse(saved) as GeocodedLocation;
          setSelectedLocation(parsed);
          setCoords({ latitude: parsed.latitude, longitude: parsed.longitude });
          refreshServiceability({ latitude: parsed.latitude, longitude: parsed.longitude });
          return;
        }
      } catch {}

      // On initial visit without stored location, default to Vijay Nagar, Indore without intrusive GPS prompts
      const defaultInitialLoc: GeocodedLocation = {
        id: 'hub-indore-vijay-nagar',
        name: 'Vijay Nagar, Indore',
        locality: 'Vijay Nagar',
        subLocality: 'Scheme 54',
        city: 'Indore',
        state: 'Madhya Pradesh',
        stateCode: 'MP',
        pincode: '452010',
        latitude: 22.7533,
        longitude: 75.8937,
        formattedAddress: 'Vijay Nagar, Indore, Madhya Pradesh - 452010',
        isServiceable: true,
        deliveryEta: '15-20 min',
        isInsideIndia: true
      };
      setSelectedLocation(defaultInitialLoc);
      refreshServiceability({ latitude: defaultInitialLoc.latitude, longitude: defaultInitialLoc.longitude });
    };

    initLocation();
  }, [refreshServiceability]);

  useEffect(() => {
    fetchSavedAddresses();
  }, [user, fetchSavedAddresses]);

  return (
    <LocationContext.Provider
      value={{
        coords,
        selectedLocation,
        detectedGpsLocation,
        confirmedDeliveryAddress,
        showGpsConfirmationModal,
        setShowGpsConfirmationModal,
        confirmDetectedLocation,
        rejectDetectedLocation,
        serviceability,
        isGpsDetecting,
        gpsPermissionStatus,
        gpsError,
        isLocationModalOpen,
        setIsLocationModalOpen,
        savedAddresses,
        recentLocations,
        unserviceableCartNotice,
        setUnserviceableCartNotice,
        detectGpsLocation,
        selectLocation,
        refreshServiceability,
        saveCurrentAddress,
        saveDeliveryAddress,
        deleteSavedAddress,
        setDefaultSavedAddress,
        marketplaceScope,
        setMarketplaceScope,
        nationwideDestination,
        setNationwideDestination,
        verifyPincode
      }}
    >
      {children}
    </LocationContext.Provider>
  );
};

export const useLocation = () => {
  const context = useContext(LocationContext);
  if (!context) {
    throw new Error('useLocation must be used within a LocationProvider');
  }
  return context;
};

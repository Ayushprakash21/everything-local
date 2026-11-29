import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Navigation, Plus, Minus, Loader2, MapPin } from 'lucide-react';
import 'leaflet/dist/leaflet.css';

interface InteractiveLocationMapProps {
  latitude: number;
  longitude: number;
  onCoordinatesChange: (coords: { latitude: number; longitude: number }) => void;
  className?: string;
  readOnly?: boolean;
}

export const InteractiveLocationMap: React.FC<InteractiveLocationMapProps> = ({
  latitude,
  longitude,
  onCoordinatesChange,
  className = '',
  readOnly = false
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const [isMapReady, setIsMapReady] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isLocating, setIsLocating] = useState(false);

  // Initialize Leaflet Map
  useEffect(() => {
    let isMounted = true;

    const initMap = async () => {
      if (!mapContainerRef.current) return;
      if (typeof window === 'undefined') return;

      try {
        const L = await import('leaflet');

        if (!isMounted || !mapContainerRef.current) return;

        // If map already exists, remove it first
        if (mapInstanceRef.current) {
          mapInstanceRef.current.remove();
          mapInstanceRef.current = null;
        }

        // Create Leaflet map instance
        const map = L.map(mapContainerRef.current, {
          center: [latitude, longitude],
          zoom: 16,
          zoomControl: false,
          attributionControl: false,
          dragging: !readOnly,
          touchZoom: !readOnly,
          scrollWheelZoom: !readOnly,
          doubleClickZoom: !readOnly
        });

        // Add high-resolution OpenStreetMap tiles
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          subdomains: ['a', 'b', 'c']
        }).addTo(map);

        // Map movement listeners
        map.on('movestart', () => {
          if (!readOnly) setIsDragging(true);
        });

        map.on('moveend', () => {
          if (!readOnly && isMounted) {
            setIsDragging(false);
            const center = map.getCenter();
            onCoordinatesChange({
              latitude: Number(center.lat.toFixed(6)),
              longitude: Number(center.lng.toFixed(6))
            });
          }
        });

        map.on('click', (e: any) => {
          if (!readOnly) {
            map.flyTo(e.latlng, map.getZoom(), { duration: 0.5 });
          }
        });

        mapInstanceRef.current = map;
        setIsMapReady(true);

        // Force resize recalculation in case modal opened with animation
        setTimeout(() => {
          if (isMounted && mapInstanceRef.current) {
            mapInstanceRef.current.invalidateSize();
          }
        }, 200);
      } catch (err) {
        console.warn('InteractiveLocationMap: Leaflet initialization error', err);
      }
    };

    initMap();

    return () => {
      isMounted = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update map center when props change from search/GPS externally
  useEffect(() => {
    if (mapInstanceRef.current && isMapReady) {
      const currentCenter = mapInstanceRef.current.getCenter();
      const dist = Math.hypot(currentCenter.lat - latitude, currentCenter.lng - longitude);
      // Only flyTo if coordinates shifted significantly (avoid feedback loop with moveend)
      if (dist > 0.0001) {
        mapInstanceRef.current.flyTo([latitude, longitude], 16, { duration: 0.6 });
      }
    }
  }, [latitude, longitude, isMapReady]);

  // Locate Me Button handler
  const handleLocateMe = useCallback(() => {
    if (!navigator.geolocation) return;
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        const { latitude: lat, longitude: lng } = pos.coords;
        if (mapInstanceRef.current) {
          mapInstanceRef.current.flyTo([lat, lng], 17, { duration: 0.8 });
        }
        onCoordinatesChange({ latitude: lat, longitude: lng });
      },
      (err) => {
        setIsLocating(false);
        console.warn('Locate Me GPS error:', err);
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  }, [onCoordinatesChange]);

  const handleZoomIn = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.zoomIn();
    }
  };

  const handleZoomOut = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.zoomOut();
    }
  };

  return (
    <div className={`relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 ${className}`}>
      {/* Map DOM target */}
      <div ref={mapContainerRef} className="w-full h-full z-0" aria-label="Interactive Delivery Location Map" />

      {/* Center Fixed Location Pin (Blinkit/Swiggy style adjustable pin) */}
      {!readOnly && (
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-10">
          <div
            className={`relative flex flex-col items-center transition-transform duration-200 ${
              isDragging ? '-translate-y-4 scale-110' : 'translate-y-0 scale-100'
            }`}
          >
            {/* Custom Location Pin Bubble */}
            <div className="bg-[#0B1F3B] text-white px-2.5 py-1 rounded-full text-[10px] font-black shadow-lg mb-1 whitespace-nowrap flex items-center gap-1 border border-amber-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
              <span>Deliver here</span>
            </div>

            {/* Pin Symbol */}
            <div className="relative text-rose-600 drop-shadow-md">
              <MapPin className="w-9 h-9 fill-rose-600 text-white" />
            </div>

            {/* Pin Target Base Shadow */}
            <div
              className={`w-3.5 h-1.5 rounded-full bg-slate-900/40 blur-[1px] transition-all duration-200 ${
                isDragging ? 'scale-75 opacity-30 mt-2' : 'scale-100 opacity-80 mt-0'
              }`}
            />
          </div>
        </div>
      )}

      {/* Floating Map Controls */}
      <div className="absolute right-3 bottom-3 z-20 flex flex-col gap-2">
        {/* Locate Me Button */}
        {!readOnly && (
          <button
            type="button"
            onClick={handleLocateMe}
            disabled={isLocating}
            title="Locate my current position"
            aria-label="Locate me"
            className="w-9 h-9 rounded-xl bg-white hover:bg-slate-50 text-slate-700 shadow-md border border-slate-200 flex items-center justify-center transition active:scale-95 disabled:opacity-50"
          >
            {isLocating ? (
              <Loader2 className="w-4 h-4 text-[#0B1F3B] animate-spin" />
            ) : (
              <Navigation className="w-4 h-4 text-[#0B1F3B] fill-[#0B1F3B]" />
            )}
          </button>
        )}

        {/* Zoom Controls */}
        <div className="flex flex-col rounded-xl bg-white shadow-md border border-slate-200 overflow-hidden divide-y divide-slate-100">
          <button
            type="button"
            onClick={handleZoomIn}
            title="Zoom In"
            aria-label="Zoom in"
            className="w-9 h-8 hover:bg-slate-50 text-slate-700 flex items-center justify-center text-sm font-bold transition active:bg-slate-100"
          >
            <Plus className="w-4 h-4 text-slate-700" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            title="Zoom Out"
            aria-label="Zoom out"
            className="w-9 h-8 hover:bg-slate-50 text-slate-700 flex items-center justify-center text-sm font-bold transition active:bg-slate-100"
          >
            <Minus className="w-4 h-4 text-slate-700" />
          </button>
        </div>
      </div>

      {/* Map Hint Pill */}
      {!readOnly && (
        <div className="absolute top-3 left-3 z-20 bg-slate-900/80 backdrop-blur-xs text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-xs pointer-events-none">
          Drag map to reposition pin
        </div>
      )}
    </div>
  );
};

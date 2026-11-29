import { GeospatialEngine, Coordinates } from './geospatial';

export interface GeocodedAddress {
  id: string;
  name: string;
  locality: string;
  subLocality?: string;
  road?: string;
  city: string;
  district?: string;
  state: string;
  stateCode?: string;
  country: string;
  countryCode: string;
  pincode: string;
  latitude: number;
  longitude: number;
  formattedAddress: string;
  isServiceable?: boolean;
  serviceableStoreCount?: number;
  nearestStoreDistanceKm?: number;
  deliveryEta?: string;
  isInsideIndia: boolean;
  provider: 'nominatim' | 'knowledge_base' | 'internal';
}

export interface CityHub {
  city: string;
  state: string;
  stateCode: string;
  pincodePrefix: string;
  defaultPincode: string;
  latitude: number;
  longitude: number;
  popularLocalities: Array<{
    name: string;
    subLocality?: string;
    road?: string;
    pincode: string;
    latitude: number;
    longitude: number;
    keywords: string[];
  }>;
}

// ============================================================================
// CURATED ALL-INDIA CITY & LOCALITY KNOWLEDGE BASE
// Covers major metros, tier-1, tier-2 and regional trade hubs across India
// ============================================================================
export const INDIA_CITY_HUBS: Record<string, CityHub> = {
  INDORE: {
    city: 'Indore',
    state: 'Madhya Pradesh',
    stateCode: 'MP',
    pincodePrefix: '452',
    defaultPincode: '452001',
    latitude: 22.7196,
    longitude: 75.8577,
    popularLocalities: [
      {
        name: 'Vijay Nagar',
        subLocality: 'C21 Mall / Scheme 54',
        road: 'AB Road',
        pincode: '452010',
        latitude: 22.7533,
        longitude: 75.8937,
        keywords: ['vijay nagar', 'scheme 54', 'c21', 'malhar mega mall', 'pu4', 'satya sai', '452010']
      },
      {
        name: 'Palasia',
        subLocality: 'Old & New Palasia',
        road: 'AB Road / Race Course Road',
        pincode: '452001',
        latitude: 22.7244,
        longitude: 75.8839,
        keywords: ['palasia', 'old palasia', 'new palasia', 'industry house', '56 dukan', 'chhappan', '452001']
      },
      {
        name: 'Rajwada',
        subLocality: 'Sarafa / Khajuri Bazar',
        road: 'MG Road',
        pincode: '452002',
        latitude: 22.7196,
        longitude: 75.8577,
        keywords: ['rajwada', 'sarafa', 'bada sarafa', 'cloth market', 'mg road', '452002']
      },
      {
        name: 'MP Nagar',
        subLocality: 'Central Commercial Hub / Scheme 78',
        road: 'Ring Road',
        pincode: '452001',
        latitude: 22.7210,
        longitude: 75.8790,
        keywords: ['mp nagar', 'maharana pratap nagar', 'central hub', 'scheme 78', '452001']
      },
      {
        name: 'Arera Colony',
        subLocality: 'Regional Trade Hub / Palasia Extn',
        road: 'Kanadia Road',
        pincode: '452016',
        latitude: 22.7050,
        longitude: 75.8900,
        keywords: ['arera colony', 'arera', 'palasia extn', '452016']
      },
      {
        name: 'Kolar Road',
        subLocality: 'Bypass Link / South Zone',
        road: 'Bypass Road',
        pincode: '452018',
        latitude: 22.7150,
        longitude: 75.9100,
        keywords: ['kolar road', 'kolar', 'bypass link', '452018']
      },
      {
        name: 'Lashkar',
        subLocality: 'Siyaganj Commercial Market',
        road: 'Station Road',
        pincode: '452007',
        latitude: 22.7140,
        longitude: 75.8620,
        keywords: ['lashkar', 'siyaganj', 'wholesale market', 'lohamandi', '452007']
      },
      {
        name: 'City Centre',
        subLocality: 'MG Road / Treasure Island Mall',
        road: 'MG Road',
        pincode: '452001',
        latitude: 22.7225,
        longitude: 75.8760,
        keywords: ['city centre', 'treasure island', 'ti mall', 'mg road', 'south tukoganj', '452001']
      },
      {
        name: 'Bhawarkua',
        subLocality: 'Vishnupuri / Holkar Science',
        road: 'Bhawarkua Main Road',
        pincode: '452014',
        latitude: 22.6926,
        longitude: 75.8676,
        keywords: ['bhawarkua', 'bhawarkuan', 'vishnupuri', 'holkar', 'it park', 'transport nagar', '452014']
      },
      {
        name: 'Annapurna',
        subLocality: 'Usha Nagar / Sudama Nagar',
        road: 'Annapurna Road',
        pincode: '452009',
        latitude: 22.7011,
        longitude: 75.8341,
        keywords: ['annapurna', 'usha nagar', 'sudama nagar', 'ranjeet hanuman', '452009']
      },
      {
        name: 'Saket Nagar',
        subLocality: 'Old Saket / Anand Bazar',
        road: 'Kanadia Road',
        pincode: '452018',
        latitude: 22.7208,
        longitude: 75.8942,
        keywords: ['saket nagar', 'anand bazar', 'kanadia', 'patrakar colony', '452018']
      },
      {
        name: 'Geeta Bhawan',
        subLocality: 'Manoramaganj / Navlakha',
        road: 'AB Road',
        pincode: '452001',
        latitude: 22.7161,
        longitude: 75.8835,
        keywords: ['geeta bhawan', 'manoramaganj', 'dhawan hospital', 'navlakha', '452001']
      },
      {
        name: 'Rau',
        subLocality: 'Silicon City / IIM Indore',
        road: 'AB Road Bypass',
        pincode: '453331',
        latitude: 22.6322,
        longitude: 75.8078,
        keywords: ['rau', 'silicon city', 'iim indore', 'cat road', '453331']
      },
      {
        name: 'Bengali Square',
        subLocality: 'Kanadia Road / Scheme 94',
        road: 'Ring Road',
        pincode: '452016',
        latitude: 22.7188,
        longitude: 75.9085,
        keywords: ['bengali square', 'bengali colony', 'scheme 94', 'kanadia ring road', '452016']
      },
      {
        name: 'Scheme 54',
        subLocality: 'Vijay Nagar / Meghdoot Garden',
        road: 'AB Road',
        pincode: '452010',
        latitude: 22.7562,
        longitude: 75.8954,
        keywords: ['scheme 54', 'meghdoot garden', 'sayaji', 'vijay nagar scheme 54', '452010']
      },
      {
        name: 'Khajrana',
        subLocality: 'Khajrana Ganesh Mandir / Ring Road',
        road: 'Khajrana Main Road',
        pincode: '452016',
        latitude: 22.7297,
        longitude: 75.9103,
        keywords: ['khajrana', 'khajrana mandir', 'ganesh temple', 'ring road khajrana', '452016']
      },
      {
        name: 'Super Corridor',
        subLocality: 'TCS / Infosys IT SEZ / Airport Road',
        road: 'Super Corridor Road',
        pincode: '452005',
        latitude: 22.7712,
        longitude: 75.8236,
        keywords: ['super corridor', 'tcs indore', 'infosys indore', 'airport road', 'gandhi nagar', '452005']
      }
    ]
  },
  BHOPAL: {
    city: 'Bhopal',
    state: 'Madhya Pradesh',
    stateCode: 'MP',
    pincodePrefix: '462',
    defaultPincode: '462001',
    latitude: 23.2599,
    longitude: 77.4126,
    popularLocalities: [
      {
        name: 'MP Nagar',
        subLocality: 'Zone I & II',
        road: 'Hoshangabad Road',
        pincode: '462011',
        latitude: 23.2332,
        longitude: 77.4338,
        keywords: ['mp nagar', 'maharana pratap nagar', 'db city mall', 'zone 1', 'zone 2', '462011']
      },
      {
        name: 'Arera Colony',
        subLocality: 'E-1 to E-7',
        road: 'Link Road No. 3',
        pincode: '462016',
        latitude: 23.2132,
        longitude: 77.4298,
        keywords: ['arera colony', 'bittan market', 'shahpura', 'link road 3', '462016']
      },
      {
        name: 'Kolar Road',
        subLocality: 'Sarvadharman / Mandakini',
        road: 'Kolar Main Road',
        pincode: '462042',
        latitude: 23.1834,
        longitude: 77.4172,
        keywords: ['kolar', 'kolar road', 'sarvadharman', 'mandakini', 'danish kunj', '462042']
      },
      {
        name: 'New Market',
        subLocality: 'TT Nagar',
        road: 'Malviya Nagar',
        pincode: '462003',
        latitude: 23.2415,
        longitude: 77.4011,
        keywords: ['new market', 'tt nagar', 'top n town', 'bhadbhada', '462003']
      }
    ]
  },
  GWALIOR: {
    city: 'Gwalior',
    state: 'Madhya Pradesh',
    stateCode: 'MP',
    pincodePrefix: '474',
    defaultPincode: '474001',
    latitude: 26.2183,
    longitude: 78.1828,
    popularLocalities: [
      {
        name: 'Lashkar',
        subLocality: 'Bada / Sarafa',
        road: 'Jayendraganj Road',
        pincode: '474001',
        latitude: 26.2045,
        longitude: 78.1585,
        keywords: ['lashkar', 'bada', 'jayendraganj', 'sarafa', '474001']
      },
      {
        name: 'City Centre',
        subLocality: 'Patel Nagar / University Road',
        road: 'MLB Road',
        pincode: '474011',
        latitude: 26.2089,
        longitude: 78.1887,
        keywords: ['city centre', 'patel nagar', 'jiwaji university', 'gwalior junction', '474011']
      }
    ]
  },
  JABALPUR: {
    city: 'Jabalpur',
    state: 'Madhya Pradesh',
    stateCode: 'MP',
    pincodePrefix: '482',
    defaultPincode: '482001',
    latitude: 23.1815,
    longitude: 79.9864,
    popularLocalities: [
      {
        name: 'Civil Lines',
        subLocality: 'South Civil Lines / Sadar',
        road: 'Mall Road',
        pincode: '482001',
        latitude: 23.1678,
        longitude: 79.9532,
        keywords: ['civil lines', 'sadar', 'mall road', 'cantt', '482001']
      },
      {
        name: 'Vijay Nagar',
        subLocality: 'Kachnar City / ISBT',
        road: 'MR-4 Road',
        pincode: '482002',
        latitude: 23.1952,
        longitude: 79.9142,
        keywords: ['vijay nagar jabalpur', 'kachnar city', 'isbt', 'mr4', '482002']
      }
    ]
  },
  DELHI: {
    city: 'Delhi',
    state: 'Delhi',
    stateCode: 'DL',
    pincodePrefix: '110',
    defaultPincode: '110001',
    latitude: 28.6139,
    longitude: 77.2090,
    popularLocalities: [
      {
        name: 'Connaught Place',
        subLocality: 'Central Delhi',
        road: 'Barakhamba Road',
        pincode: '110001',
        latitude: 28.6315,
        longitude: 77.2167,
        keywords: ['connaught place', 'cp', 'rajiv chowk', 'central delhi', '110001']
      },
      {
        name: 'Rohini',
        subLocality: 'Sector 3 / Sector 7',
        road: 'Outer Ring Road',
        pincode: '110085',
        latitude: 28.7159,
        longitude: 77.1147,
        keywords: ['rohini', 'sector 3', 'sector 7', 'sector 9', 'rithala', '110085']
      },
      {
        name: 'Hauz Khas',
        subLocality: 'Green Park / SDA',
        road: 'Sri Aurobindo Marg',
        pincode: '110016',
        latitude: 28.5494,
        longitude: 77.2001,
        keywords: ['hauz khas', 'green park', 'sda', 'south delhi', '110016']
      },
      {
        name: 'Dwarka',
        subLocality: 'Sector 6 / Sector 10',
        road: 'Dwarka Expressway',
        pincode: '110075',
        latitude: 28.5823,
        longitude: 77.0500,
        keywords: ['dwarka', 'sector 6', 'sector 10', 'sector 12', '110075']
      }
    ]
  },
  MUMBAI: {
    city: 'Mumbai',
    state: 'Maharashtra',
    stateCode: 'MH',
    pincodePrefix: '400',
    defaultPincode: '400001',
    latitude: 19.0760,
    longitude: 72.8777,
    popularLocalities: [
      {
        name: 'Andheri West',
        subLocality: 'Lokhandwala / Versova',
        road: 'Link Road',
        pincode: '400053',
        latitude: 19.1363,
        longitude: 72.8277,
        keywords: ['andheri west', 'lokhandwala', 'versova', 'infinity mall', '400053']
      },
      {
        name: 'Bandra West',
        subLocality: 'Pali Hill / Bandstand',
        road: 'Hill Road',
        pincode: '400050',
        latitude: 19.0596,
        longitude: 72.8295,
        keywords: ['bandra west', 'pali hill', 'bandstand', 'carter road', '400050']
      },
      {
        name: 'Powai',
        subLocality: 'Hiranandani Gardens',
        road: 'JVLR',
        pincode: '400076',
        latitude: 19.1176,
        longitude: 72.9060,
        keywords: ['powai', 'hiranandani', 'iit bombay', 'jvlr', '400076']
      }
    ]
  },
  BENGALURU: {
    city: 'Bengaluru',
    state: 'Karnataka',
    stateCode: 'KA',
    pincodePrefix: '560',
    defaultPincode: '560001',
    latitude: 12.9716,
    longitude: 77.5946,
    popularLocalities: [
      {
        name: 'Koramangala',
        subLocality: '4th Block / 5th Block',
        road: '100 Feet Road',
        pincode: '560034',
        latitude: 12.9352,
        longitude: 77.6245,
        keywords: ['koramangala', '4th block', '5th block', 'sony world signal', '560034']
      },
      {
        name: 'Indiranagar',
        subLocality: 'HAL 2nd Stage',
        road: '100 Feet Road',
        pincode: '560038',
        latitude: 12.9719,
        longitude: 77.6412,
        keywords: ['indiranagar', '100 feet road', 'hal 2nd stage', 'cmh road', '560038']
      },
      {
        name: 'HSR Layout',
        subLocality: 'Sector 1 to 7',
        road: '27th Main Road',
        pincode: '560102',
        latitude: 12.9121,
        longitude: 77.6446,
        keywords: ['hsr layout', 'sector 1', 'sector 2', '27th main', '560102']
      },
      {
        name: 'Whitefield',
        subLocality: 'ITPL / EPIP Zone',
        road: 'Whitefield Main Road',
        pincode: '560066',
        latitude: 12.9698,
        longitude: 77.7500,
        keywords: ['whitefield', 'itpl', 'epip', 'phoenix marketcity', '560066']
      }
    ]
  },
  KOLKATA: {
    city: 'Kolkata',
    state: 'West Bengal',
    stateCode: 'WB',
    pincodePrefix: '700',
    defaultPincode: '700001',
    latitude: 22.5726,
    longitude: 88.3639,
    popularLocalities: [
      {
        name: 'Salt Lake',
        subLocality: 'Sector V / City Centre 1',
        road: 'EM Bypass',
        pincode: '700091',
        latitude: 22.5800,
        longitude: 88.4200,
        keywords: ['salt lake', 'sector 5', 'sector v', 'bidhannagar', '700091']
      },
      {
        name: 'Park Street',
        subLocality: 'Taltala / Camac Street',
        road: 'Park Street',
        pincode: '700016',
        latitude: 22.5513,
        longitude: 88.3524,
        keywords: ['park street', 'camac street', 'taltala', 'central kolkata', '700016']
      }
    ]
  },
  LUCKNOW: {
    city: 'Lucknow',
    state: 'Uttar Pradesh',
    stateCode: 'UP',
    pincodePrefix: '226',
    defaultPincode: '226001',
    latitude: 26.8467,
    longitude: 80.9462,
    popularLocalities: [
      {
        name: 'Gomti Nagar',
        subLocality: 'Vipul Khand / Patrakarpuram',
        road: 'Shaheed Path',
        pincode: '226010',
        latitude: 26.8500,
        longitude: 80.9928,
        keywords: ['gomti nagar', 'patrakarpuram', 'vipul khand', 'shaheed path', '226010']
      },
      {
        name: 'Hazratganj',
        subLocality: 'City Centre',
        road: 'MG Marg',
        pincode: '226001',
        latitude: 26.8530,
        longitude: 80.9442,
        keywords: ['hazratganj', 'mg marg', 'saharganj', 'lucknow junction', '226001']
      }
    ]
  },
  HYDERABAD: {
    city: 'Hyderabad',
    state: 'Telangana',
    stateCode: 'TG',
    pincodePrefix: '500',
    defaultPincode: '500001',
    latitude: 17.3850,
    longitude: 78.4867,
    popularLocalities: [
      {
        name: 'Hitec City',
        subLocality: 'Madhapur / Cyber Towers',
        road: 'Hitec City Main Road',
        pincode: '500081',
        latitude: 17.4474,
        longitude: 78.3762,
        keywords: ['hitec city', 'madhapur', 'cyber towers', 'kondapur', '500081']
      },
      {
        name: 'Banjara Hills',
        subLocality: 'Road No. 1 to 12',
        road: 'Banjara Hills Road',
        pincode: '500034',
        latitude: 17.4156,
        longitude: 78.4350,
        keywords: ['banjara hills', 'jubilee hills', 'road no 1', '500034']
      }
    ]
  },
  PUNE: {
    city: 'Pune',
    state: 'Maharashtra',
    stateCode: 'MH',
    pincodePrefix: '411',
    defaultPincode: '411001',
    latitude: 18.5204,
    longitude: 73.8567,
    popularLocalities: [
      {
        name: 'Kothrud',
        subLocality: 'Karve Road / Paud Road',
        road: 'Karve Road',
        pincode: '411038',
        latitude: 18.5074,
        longitude: 73.8077,
        keywords: ['kothrud', 'karve nagar', 'paud road', 'vanaz', '411038']
      },
      {
        name: 'Hinjawadi',
        subLocality: 'Phase 1 to 3',
        road: 'Hinjawadi IT Park Road',
        pincode: '411057',
        latitude: 18.5913,
        longitude: 73.7389,
        keywords: ['hinjawadi', 'hinjewadi', 'phase 1', 'phase 2', 'it park', '411057']
      }
    ]
  },
  JAIPUR: {
    city: 'Jaipur',
    state: 'Rajasthan',
    stateCode: 'RJ',
    pincodePrefix: '302',
    defaultPincode: '302001',
    latitude: 26.9124,
    longitude: 75.7873,
    popularLocalities: [
      {
        name: 'Malviya Nagar',
        subLocality: 'Gaurav Tower / WTP',
        road: 'JLN Marg',
        pincode: '302017',
        latitude: 26.8530,
        longitude: 75.8050,
        keywords: ['malviya nagar', 'gt', 'wtp', 'world trade park', '302017']
      },
      {
        name: 'Vaishali Nagar',
        subLocality: 'Amrapali Circle',
        road: 'Queens Road',
        pincode: '302021',
        latitude: 26.9028,
        longitude: 75.7428,
        keywords: ['vaishali nagar', 'amrapali circle', 'queens road', '302021']
      }
    ]
  }
};

// Rate limiter & In-Memory Caches for Geocoding
const geocodeCache = new Map<string, GeocodedAddress[]>();
const reverseCache = new Map<string, GeocodedAddress>();
let lastExternalCallTime = 0;

export class DynamicLocationEngine {
  /**
   * Check if coordinates lie inside India's territorial boundaries
   * Approx bounding box: Lat 6.5°N to 37.5°N, Lng 68.0°E to 97.5°E
   */
  public static isInsideIndia(coord: Coordinates): boolean {
    return (
      coord.latitude >= 6.5 &&
      coord.latitude <= 37.5 &&
      coord.longitude >= 68.0 &&
      coord.longitude <= 97.5
    );
  }

  /**
   * Search addresses, cities, localities, and PIN codes across all of India
   */
  public static async searchAddresses(query: string): Promise<GeocodedAddress[]> {
    const q = query.trim().toLowerCase();
    if (!q) {
      return this.getCuratedPopularLocalities();
    }

    const cacheKey = `search:${q}`;
    if (geocodeCache.has(cacheKey)) {
      return geocodeCache.get(cacheKey)!;
    }

    const results: GeocodedAddress[] = [];

    // 1. Search our fast All-India knowledge base
    for (const [key, hub] of Object.entries(INDIA_CITY_HUBS)) {
      // Check city name or state match
      const cityMatches = hub.city.toLowerCase().includes(q) || hub.state.toLowerCase().includes(q);

      for (const loc of hub.popularLocalities) {
        const pinMatches = loc.pincode.startsWith(q) || loc.pincode === q;
        const nameMatches = loc.name.toLowerCase().includes(q);
        const subMatches = loc.subLocality?.toLowerCase().includes(q);
        const roadMatches = loc.road?.toLowerCase().includes(q);
        const kwMatches = loc.keywords.some((k) => k.includes(q) || q.includes(k));

        if (pinMatches || nameMatches || subMatches || roadMatches || kwMatches || cityMatches) {
          results.push({
            id: `hub-${hub.city.toLowerCase()}-${loc.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
            name: `${loc.name}, ${hub.city}`,
            locality: loc.name,
            subLocality: loc.subLocality,
            road: loc.road,
            city: hub.city,
            district: hub.city,
            state: hub.state,
            stateCode: hub.stateCode,
            country: 'India',
            countryCode: 'IN',
            pincode: loc.pincode,
            latitude: loc.latitude,
            longitude: loc.longitude,
            formattedAddress: `${loc.subLocality ? loc.subLocality + ', ' : ''}${loc.name}, ${hub.city}, ${hub.stateCode} - ${loc.pincode}`,
            isInsideIndia: true,
            provider: 'knowledge_base'
          });
        }
      }
    }

    // 2. If query is a 6-digit PIN code or user typed a specific town/area not yet in knowledge base
    if (results.length < 5 && q.length >= 3) {
      try {
        const externalResults = await this.queryNominatimSearch(q);
        for (const ext of externalResults) {
          // Avoid duplicate entries
          if (!results.some((r) => r.pincode === ext.pincode && r.name === ext.name)) {
            results.push(ext);
          }
        }
      } catch (err) {
        console.warn('Nominatim geocode query fallback:', err);
      }
    }

    const finalResults = results.slice(0, 15);
    geocodeCache.set(cacheKey, finalResults);
    return finalResults;
  }

  /**
   * Reverse geocode GPS coordinates into human-readable Indian city, district, locality & PIN code
   */
  public static async reverseGeocode(coord: Coordinates): Promise<GeocodedAddress> {
    const roundedLat = Math.round(coord.latitude * 1000) / 1000;
    const roundedLng = Math.round(coord.longitude * 1000) / 1000;
    const cacheKey = `rev:${roundedLat},${roundedLng}`;

    if (reverseCache.has(cacheKey)) {
      return reverseCache.get(cacheKey)!;
    }

    const insideIndia = this.isInsideIndia(coord);

    // If outside India, return clear international notice
    if (!insideIndia) {
      const outsideResult: GeocodedAddress = {
        id: `outside-${roundedLat}-${roundedLng}`,
        name: `International Location (${coord.latitude.toFixed(4)}, ${coord.longitude.toFixed(4)})`,
        locality: 'Outside India',
        city: 'International',
        state: 'International',
        country: 'International',
        countryCode: 'XX',
        pincode: '000000',
        latitude: coord.latitude,
        longitude: coord.longitude,
        formattedAddress: `Coordinates: ${coord.latitude.toFixed(4)}, ${coord.longitude.toFixed(4)} (Outside India)`,
        isServiceable: false,
        isInsideIndia: false,
        deliveryEta: 'Not Supported',
        provider: 'internal'
      };
      reverseCache.set(cacheKey, outsideResult);
      return outsideResult;
    }

    // 1. Check if coordinates are close (< 1.2 km) to a curated Indian locality hub
    for (const [key, hub] of Object.entries(INDIA_CITY_HUBS)) {
      for (const loc of hub.popularLocalities) {
        const dist = GeospatialEngine.calculateDistanceKm(
          { latitude: loc.latitude, longitude: loc.longitude },
          coord
        );
        if (dist <= 1.2) {
          const match: GeocodedAddress = {
            id: `hub-${hub.city.toLowerCase()}-${loc.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
            name: `${loc.name}, ${hub.city}`,
            locality: loc.name,
            subLocality: loc.subLocality,
            road: loc.road,
            city: hub.city,
            district: hub.city,
            state: hub.state,
            stateCode: hub.stateCode,
            country: 'India',
            countryCode: 'IN',
            pincode: loc.pincode,
            latitude: coord.latitude,
            longitude: coord.longitude,
            formattedAddress: `${loc.subLocality ? loc.subLocality + ', ' : ''}${loc.name}, ${hub.city}, ${hub.state} - ${loc.pincode}`,
            isInsideIndia: true,
            provider: 'knowledge_base'
          };
          reverseCache.set(cacheKey, match);
          return match;
        }
      }
    }

    // 2. Query OpenStreetMap Nominatim reverse geocoder for arbitrary coordinates anywhere in India
    try {
      const external = await this.queryNominatimReverse(coord);
      if (external) {
        reverseCache.set(cacheKey, external);
        return external;
      }
    } catch (err) {
      console.warn('Nominatim reverse geocode failed, using nearest city hub fallback:', err);
    }

    // 3. Fallback: Find closest Indian city center from our database
    let closestHub = INDIA_CITY_HUBS.INDORE;
    let minDistance = GeospatialEngine.calculateDistanceKm(
      { latitude: closestHub.latitude, longitude: closestHub.longitude },
      coord
    );

    for (const hub of Object.values(INDIA_CITY_HUBS)) {
      const d = GeospatialEngine.calculateDistanceKm(
        { latitude: hub.latitude, longitude: hub.longitude },
        coord
      );
      if (d < minDistance) {
        minDistance = d;
        closestHub = hub;
      }
    }

    const fallback: GeocodedAddress = {
      id: `fallback-${closestHub.city.toLowerCase()}-${roundedLat}-${roundedLng}`,
      name: `Near ${closestHub.city}`,
      locality: `${closestHub.city} Region`,
      city: closestHub.city,
      district: closestHub.city,
      state: closestHub.state,
      stateCode: closestHub.stateCode,
      country: 'India',
      countryCode: 'IN',
      pincode: closestHub.defaultPincode,
      latitude: coord.latitude,
      longitude: coord.longitude,
      formattedAddress: `${closestHub.city} Region, ${closestHub.state} - ${closestHub.defaultPincode} (${minDistance.toFixed(1)} km from city center)`,
      isInsideIndia: true,
      provider: 'knowledge_base'
    };

    reverseCache.set(cacheKey, fallback);
    return fallback;
  }

  /**
   * Get curated popular localities for quick selection across Indore
   */
  public static getCuratedPopularLocalities(): GeocodedAddress[] {
    const hub = INDIA_CITY_HUBS.INDORE;
    return hub.popularLocalities.map((loc) => ({
      id: `hub-indore-${loc.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
      name: `${loc.name}, Indore`,
      locality: loc.name,
      subLocality: loc.subLocality,
      road: loc.road,
      city: 'Indore',
      district: 'Indore',
      state: 'Madhya Pradesh',
      stateCode: 'MP',
      country: 'India',
      countryCode: 'IN',
      pincode: loc.pincode,
      latitude: loc.latitude,
      longitude: loc.longitude,
      formattedAddress: `${loc.subLocality ? loc.subLocality + ', ' : ''}${loc.name}, Indore, MP - ${loc.pincode}`,
      isInsideIndia: true,
      provider: 'knowledge_base'
    }));
  }

  /**
   * Backward-compatible alias for getCuratedPopularLocalities
   */
  public static getPopularLocalities(): GeocodedAddress[] {
    return this.getCuratedPopularLocalities();
  }

  /**
   * Query OpenStreetMap Nominatim for search queries anywhere in India
   */
  private static async queryNominatimSearch(query: string): Promise<GeocodedAddress[]> {
    const now = Date.now();
    if (now - lastExternalCallTime < 800) {
      await new Promise((resolve) => setTimeout(resolve, 800 - (now - lastExternalCallTime)));
    }
    lastExternalCallTime = Date.now();

    const cleanQuery = query.toLowerCase().includes('india') ? query : `${query}, India`;
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(cleanQuery)}&format=json&addressdetails=1&limit=8&countrycodes=in`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);

    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'EveryBazaar-HyperlocalMarketplace/2.0 (contact: info@everybazaar.com)'
        }
      });

      clearTimeout(timeoutId);
      if (!res.ok) return [];

      const data = (await res.json()) as any[];
      if (!Array.isArray(data)) return [];

      return data.map((item, idx) => {
        const addr = item.address || {};
        const rawCity =
          addr.city ||
          addr.town ||
          addr.village ||
          (addr.state_district && !addr.state_district.toLowerCase().includes('tahsil') ? addr.state_district : null) ||
          addr.municipality ||
          addr.county ||
          addr.state_district ||
          'Indian City';
        const city = rawCity.replace(/\s+(Tahsil|Tehsil|District)$/i, '').trim();
        const locality =
          addr.suburb ||
          addr.neighbourhood ||
          addr.quarter ||
          addr.commercial ||
          addr.road ||
          addr.village ||
          addr.town ||
          city;
        const state = addr.state || 'India';
        const pincode = addr.postcode || '';

        return {
          id: `osm-search-${item.place_id || idx}`,
          name: `${locality}, ${city}`,
          locality,
          subLocality: addr.neighbourhood || addr.suburb,
          road: addr.road,
          city,
          district: addr.county || addr.state_district || city,
          state,
          country: 'India',
          countryCode: 'IN',
          pincode,
          latitude: parseFloat(item.lat),
          longitude: parseFloat(item.lon),
          formattedAddress: item.display_name,
          isInsideIndia: true,
          provider: 'nominatim' as const
        };
      });
    } catch {
      return [];
    }
  }

  /**
   * Reverse geocode coordinates via OpenStreetMap Nominatim
   */
  private static async queryNominatimReverse(coord: Coordinates): Promise<GeocodedAddress | null> {
    const now = Date.now();
    if (now - lastExternalCallTime < 800) {
      await new Promise((resolve) => setTimeout(resolve, 800 - (now - lastExternalCallTime)));
    }
    lastExternalCallTime = Date.now();

    const url = `https://nominatim.openstreetmap.org/reverse?lat=${coord.latitude}&lon=${coord.longitude}&format=json&addressdetails=1`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);

    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'EveryBazaar-HyperlocalMarketplace/2.0 (contact: info@everybazaar.com)'
        }
      });

      clearTimeout(timeoutId);
      if (!res.ok) return null;

      const item = (await res.json()) as any;
      if (!item || !item.address) return null;

      const addr = item.address;
      const countryCode = (addr.country_code || 'in').toUpperCase();
      const isIndia = countryCode === 'IN';

      const city =
        addr.city ||
        addr.town ||
        addr.village ||
        addr.municipality ||
        addr.county ||
        addr.state_district ||
        (isIndia ? 'Indore' : 'City');
      const locality =
        addr.suburb ||
        addr.neighbourhood ||
        addr.quarter ||
        addr.commercial ||
        addr.road ||
        addr.village ||
        addr.town ||
        city;
      const state = addr.state || 'India';
      const pincode = addr.postcode || '';

      return {
        id: `osm-rev-${item.place_id || Date.now()}`,
        name: `${locality}, ${city}`,
        locality,
        subLocality: addr.neighbourhood || addr.suburb,
        road: addr.road,
        city,
        district: addr.county || addr.state_district || city,
        state,
        country: addr.country || 'India',
        countryCode,
        pincode,
        latitude: coord.latitude,
        longitude: coord.longitude,
        formattedAddress: item.display_name,
        isInsideIndia: isIndia,
        provider: 'nominatim' as const
      };
    } catch {
      return null;
    }
  }
}

// Backward-compatible alias for existing imports
export const IndoreLocationEngine = DynamicLocationEngine;

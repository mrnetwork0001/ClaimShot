export type AirportRegion = "EU" | "UK" | "US" | "INTL";

export interface AirportInfo {
  iata: string;
  city: string;
  country: string;
  region: AirportRegion;
  lat: number;
  lon: number;
}

export const AIRPORTS: Record<string, AirportInfo> = {
  // United Kingdom
  LHR: { iata: "LHR", city: "London Heathrow", country: "GB", region: "UK", lat: 51.47, lon: -0.4543 },
  LGW: { iata: "LGW", city: "London Gatwick", country: "GB", region: "UK", lat: 51.1537, lon: -0.1821 },
  STN: { iata: "STN", city: "London Stansted", country: "GB", region: "UK", lat: 51.886, lon: 0.2389 },
  MAN: { iata: "MAN", city: "Manchester", country: "GB", region: "UK", lat: 53.3537, lon: -2.275 },
  EDI: { iata: "EDI", city: "Edinburgh", country: "GB", region: "UK", lat: 55.95, lon: -3.3725 },
  // European Union / EEA
  CDG: { iata: "CDG", city: "Paris Charles de Gaulle", country: "FR", region: "EU", lat: 49.0097, lon: 2.5479 },
  ORY: { iata: "ORY", city: "Paris Orly", country: "FR", region: "EU", lat: 48.7262, lon: 2.3652 },
  FRA: { iata: "FRA", city: "Frankfurt", country: "DE", region: "EU", lat: 50.0379, lon: 8.5622 },
  MUC: { iata: "MUC", city: "Munich", country: "DE", region: "EU", lat: 48.3537, lon: 11.775 },
  BER: { iata: "BER", city: "Berlin Brandenburg", country: "DE", region: "EU", lat: 52.3667, lon: 13.5033 },
  AMS: { iata: "AMS", city: "Amsterdam Schiphol", country: "NL", region: "EU", lat: 52.3105, lon: 4.7683 },
  MAD: { iata: "MAD", city: "Madrid Barajas", country: "ES", region: "EU", lat: 40.4983, lon: -3.5676 },
  BCN: { iata: "BCN", city: "Barcelona El Prat", country: "ES", region: "EU", lat: 41.2974, lon: 2.0833 },
  FCO: { iata: "FCO", city: "Rome Fiumicino", country: "IT", region: "EU", lat: 41.8003, lon: 12.2389 },
  MXP: { iata: "MXP", city: "Milan Malpensa", country: "IT", region: "EU", lat: 45.6301, lon: 8.7255 },
  DUB: { iata: "DUB", city: "Dublin", country: "IE", region: "EU", lat: 53.4264, lon: -6.2499 },
  LIS: { iata: "LIS", city: "Lisbon", country: "PT", region: "EU", lat: 38.7742, lon: -9.1342 },
  ZRH: { iata: "ZRH", city: "Zurich", country: "CH", region: "EU", lat: 47.4582, lon: 8.5555 },
  VIE: { iata: "VIE", city: "Vienna", country: "AT", region: "EU", lat: 48.1103, lon: 16.5697 },
  CPH: { iata: "CPH", city: "Copenhagen", country: "DK", region: "EU", lat: 55.618, lon: 12.6508 },
  ARN: { iata: "ARN", city: "Stockholm Arlanda", country: "SE", region: "EU", lat: 59.6519, lon: 17.9186 },
  OSL: { iata: "OSL", city: "Oslo", country: "NO", region: "EU", lat: 60.1976, lon: 11.1004 },
  WAW: { iata: "WAW", city: "Warsaw", country: "PL", region: "EU", lat: 52.1657, lon: 20.9671 },
  ATH: { iata: "ATH", city: "Athens", country: "GR", region: "EU", lat: 37.9364, lon: 23.9445 },
  BRU: { iata: "BRU", city: "Brussels", country: "BE", region: "EU", lat: 50.901, lon: 4.4844 },
  HEL: { iata: "HEL", city: "Helsinki", country: "FI", region: "EU", lat: 60.3172, lon: 24.9633 },
  PRG: { iata: "PRG", city: "Prague", country: "CZ", region: "EU", lat: 50.1008, lon: 14.26 },
  // United States
  JFK: { iata: "JFK", city: "New York JFK", country: "US", region: "US", lat: 40.6413, lon: -73.7781 },
  EWR: { iata: "EWR", city: "Newark Liberty", country: "US", region: "US", lat: 40.6895, lon: -74.1745 },
  LGA: { iata: "LGA", city: "New York LaGuardia", country: "US", region: "US", lat: 40.7769, lon: -73.874 },
  SFO: { iata: "SFO", city: "San Francisco", country: "US", region: "US", lat: 37.6213, lon: -122.379 },
  LAX: { iata: "LAX", city: "Los Angeles", country: "US", region: "US", lat: 33.9416, lon: -118.4085 },
  ORD: { iata: "ORD", city: "Chicago O'Hare", country: "US", region: "US", lat: 41.9742, lon: -87.9073 },
  ATL: { iata: "ATL", city: "Atlanta", country: "US", region: "US", lat: 33.6407, lon: -84.4277 },
  DFW: { iata: "DFW", city: "Dallas/Fort Worth", country: "US", region: "US", lat: 32.8998, lon: -97.0403 },
  DEN: { iata: "DEN", city: "Denver", country: "US", region: "US", lat: 39.8561, lon: -104.6737 },
  MIA: { iata: "MIA", city: "Miami", country: "US", region: "US", lat: 25.7959, lon: -80.287 },
  BOS: { iata: "BOS", city: "Boston Logan", country: "US", region: "US", lat: 42.3656, lon: -71.0096 },
  SEA: { iata: "SEA", city: "Seattle-Tacoma", country: "US", region: "US", lat: 47.4502, lon: -122.3088 },
  IAD: { iata: "IAD", city: "Washington Dulles", country: "US", region: "US", lat: 38.9531, lon: -77.4565 },
  DCA: { iata: "DCA", city: "Washington Reagan", country: "US", region: "US", lat: 38.8512, lon: -77.0402 },
  AUS: { iata: "AUS", city: "Austin-Bergstrom", country: "US", region: "US", lat: 30.1975, lon: -97.6664 },
  LAS: { iata: "LAS", city: "Las Vegas", country: "US", region: "US", lat: 36.084, lon: -115.1537 },
  MCO: { iata: "MCO", city: "Orlando", country: "US", region: "US", lat: 28.4312, lon: -81.3081 },
  PHX: { iata: "PHX", city: "Phoenix", country: "US", region: "US", lat: 33.4342, lon: -112.0116 },
  MSP: { iata: "MSP", city: "Minneapolis", country: "US", region: "US", lat: 44.8848, lon: -93.2223 },
  DTW: { iata: "DTW", city: "Detroit", country: "US", region: "US", lat: 42.2162, lon: -83.3554 },
  PHL: { iata: "PHL", city: "Philadelphia", country: "US", region: "US", lat: 39.8729, lon: -75.2437 },
  IAH: { iata: "IAH", city: "Houston Bush", country: "US", region: "US", lat: 29.9902, lon: -95.3368 },
  SAN: { iata: "SAN", city: "San Diego", country: "US", region: "US", lat: 32.7338, lon: -117.1933 },
  // Global Hubs
  YYZ: { iata: "YYZ", city: "Toronto Pearson", country: "CA", region: "INTL", lat: 43.6777, lon: -79.6248 },
  YVR: { iata: "YVR", city: "Vancouver", country: "CA", region: "INTL", lat: 49.1967, lon: -123.1815 },
  DXB: { iata: "DXB", city: "Dubai", country: "AE", region: "INTL", lat: 25.2532, lon: 55.3657 },
  SIN: { iata: "SIN", city: "Singapore Changi", country: "SG", region: "INTL", lat: 1.3644, lon: 103.9915 },
  HND: { iata: "HND", city: "Tokyo Haneda", country: "JP", region: "INTL", lat: 35.5494, lon: 139.7798 },
  NRT: { iata: "NRT", city: "Tokyo Narita", country: "JP", region: "INTL", lat: 35.772, lon: 140.3929 },
  SYD: { iata: "SYD", city: "Sydney", country: "AU", region: "INTL", lat: -33.9399, lon: 151.1753 },
  BLR: { iata: "BLR", city: "Bengaluru", country: "IN", region: "INTL", lat: 13.1986, lon: 77.7066 },
  DEL: { iata: "DEL", city: "Delhi", country: "IN", region: "INTL", lat: 28.5562, lon: 77.1 },
  EZE: { iata: "EZE", city: "Buenos Aires Ezeiza", country: "AR", region: "INTL", lat: -34.8222, lon: -58.5358 },
  GRU: { iata: "GRU", city: "Sao Paulo Guarulhos", country: "BR", region: "INTL", lat: -23.4356, lon: -46.4731 },
  MEX: { iata: "MEX", city: "Mexico City", country: "MX", region: "INTL", lat: 19.4361, lon: -99.0719 },
  IST: { iata: "IST", city: "Istanbul", country: "TR", region: "INTL", lat: 41.2753, lon: 28.7519 },
};

export function haversineKm(originIata?: string, destinationIata?: string): number | undefined {
  if (!originIata || !destinationIata) return undefined;
  const a = AIRPORTS[originIata.toUpperCase()];
  const b = AIRPORTS[destinationIata.toUpperCase()];
  if (!a || !b) return undefined;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const h = sinLat * sinLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLon * sinLon;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}

export function getAirport(iata?: string): AirportInfo | undefined {
  if (!iata) return undefined;
  return AIRPORTS[iata.toUpperCase()];
}

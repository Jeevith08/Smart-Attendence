/**
 * Geocoding utilities using Google Maps API
 */

export interface GeocodeResult {
  lat: number;
  lng: number;
  address: string;
}

/**
 * Geocode an address using Google Maps Geocoding API
 */
export async function geocodeAddress(address: string): Promise<GeocodeResult | null> {
  const apiKey = 'AIzaSyD5uyq8s2l1JPEQSp0aG3VBq_ky0tbV_eg';
  const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${apiKey}`;

  try {
    const response = await fetch(url);
    const data = await response.json();

    if (data.status === 'OK' && data.results && data.results.length > 0) {
      const location = data.results[0].geometry.location;
      return {
        lat: location.lat,
        lng: location.lng,
        address: data.results[0].formatted_address,
      };
    }

    return null;
  } catch (error) {
    console.error('Geocoding error:', error);
    return null;
  }
}

/**
 * Get SNS Institutions location
 */
export async function getSNSLocation(): Promise<GeocodeResult | null> {
  return {
    lat: 11.1007,
    lng: 77.0260,
    address: 'SNS Institutions, Coimbatore, Tamil Nadu',
  };
}

/**
 * Get all SNS locations
 */
export async function getAllSNSLocations(): Promise<Array<GeocodeResult & { name: string }>> {
  // Return hardcoded locations for better reliability
  return [
    {
      name: 'SNS College of Engineering',
      address: 'SNS Kalvi Nagar, Sathy Main Road, Kurumbapalayam, PO, Coimbatore, Tamil Nadu 641107',
      lat: 11.1151,
      lng: 77.0320,
    },
    {
      name: 'SNS College of Technology',
      address: 'SNS Kalvi Nagar, Sathy Main Road, NH-209, Vazhiyampalayam, Saravanampatti, Coimbatore, Tamil Nadu 641035',
      lat: 11.1007,
      lng: 77.0260,
    },
    {
      name: 'SNS Institutions Bus Stop',
      address: 'SNS INSTITUTIONS BUS STOP, Saravanampatti, Coimbatore, Tamil Nadu 641035',
      lat: 11.1025, // Approximate based on location
      lng: 77.0280,
    },
  ];
}


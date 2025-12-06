/**
 * Location Verification System
 * Implements Haversine distance calculation and location validation
 */

export interface LocationPoint {
  lat: number;
  lng: number;
  radius: number;
  name?: string;
  address?: string;
}

export interface LocationConfig {
  centerLat: number;
  centerLng: number;
  radiusMeters: number;
  similarityThreshold: number;
  locations?: LocationPoint[]; // Multiple locations support
}

export interface LocationResult {
  success: boolean;
  reason?: 'location_mismatch' | 'time_invalid' | 'face_mismatch' | 'success';
  distance?: number;
  allowedRadius?: number;
  message?: string;
}

/**
 * Haversine distance calculation in meters
 * Exact implementation as specified
 */
export function distanceInMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371e3; // Earth's radius in meters
  const toRad = (d: number) => d * Math.PI / 180;
  
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) ** 2;
  
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Get current attendance window
 * Morning: 9:00 AM - 10:00 AM
 * Afternoon: 12:00 PM - 1:00 PM
 */
export function getCurrentWindow(): 'morning' | 'afternoon' | null {
  const h = new Date().getHours();
  if (h >= 9 && h < 10) return 'morning';
  if (h >= 12 && h < 13) return 'afternoon';
  return null;
}

/**
 * Validate location against configured center and radius
 * Supports multiple locations - if student is within ANY location, it's valid
 */
export function validateLocation(
  studentLat: number,
  studentLng: number,
  config: LocationConfig
): LocationResult & { matchedLocation?: LocationPoint; allDistances?: Array<{ location: LocationPoint; distance: number }> } {
  // If multiple locations are configured, check all of them
  if (config.locations && config.locations.length > 0) {
    let closestMatch: { location: LocationPoint; distance: number } | null = null;
    const allDistances: Array<{ location: LocationPoint; distance: number }> = [];

    for (const location of config.locations) {
      const distance = distanceInMeters(
        studentLat,
        studentLng,
        location.lat,
        location.lng
      );
      
      allDistances.push({ location, distance });

      // Check if within this location's radius
      if (distance <= location.radius) {
        return {
          success: true,
          reason: 'success',
          distance,
          allowedRadius: location.radius,
          matchedLocation: location,
          allDistances,
          message: `Location verified: ${location.name || 'Location'} (${distance.toFixed(0)}m)`,
        };
      }

      // Track closest location
      if (!closestMatch || distance < closestMatch.distance) {
        closestMatch = { location, distance };
      }
    }

    // No location matched - return closest distance
    return {
      success: false,
      reason: 'location_mismatch',
      distance: closestMatch?.distance || Infinity,
      allowedRadius: closestMatch?.location.radius || config.radiusMeters,
      allDistances,
      message: `Location mismatch: closest distance=${closestMatch?.distance.toFixed(0)}m, allowed=${closestMatch?.location.radius}m`,
    };
  }

  // Fallback to single location (backward compatibility)
  const distance = distanceInMeters(
    studentLat,
    studentLng,
    config.centerLat,
    config.centerLng
  );

  if (distance <= config.radiusMeters) {
    return {
      success: true,
      reason: 'success',
      distance,
      allowedRadius: config.radiusMeters,
      message: 'Location verified',
    };
  }

  return {
    success: false,
    reason: 'location_mismatch',
    distance,
    allowedRadius: config.radiusMeters,
    message: `Location mismatch: distance=${distance.toFixed(0)}m, allowed=${config.radiusMeters}m`,
  };
}

/**
 * Validate time window
 */
export function validateTimeWindow(): LocationResult {
  const window = getCurrentWindow();
  
  if (!window) {
    return {
      success: false,
      reason: 'time_invalid',
      message: 'Attendance can only be marked during: Morning (9:00-10:00 AM) or Afternoon (12:00-1:00 PM)',
    };
  }

  return {
    success: true,
    reason: 'success',
    message: `${window} window is active`,
  };
}

/**
 * Validate face match using similarity threshold
 */
export function validateFaceMatch(
  similarity: number,
  threshold: number
): LocationResult {
  if (similarity >= threshold) {
    return {
      success: true,
      reason: 'success',
      message: `Face match: ${(similarity * 100).toFixed(0)}%`,
    };
  }

  return {
    success: false,
    reason: 'face_mismatch',
    message: `Face mismatch: similarity=${(similarity * 100).toFixed(0)}%, threshold=${(threshold * 100).toFixed(0)}%`,
  };
}

/**
 * Complete attendance validation
 * Checks: time window, location, and face match
 */
export function validateAttendance(
  studentLat: number,
  studentLng: number,
  similarity: number,
  config: LocationConfig
): {
  valid: boolean;
  window: 'morning' | 'afternoon' | null;
  locationResult: LocationResult & { matchedLocation?: LocationPoint; allDistances?: Array<{ location: LocationPoint; distance: number }> };
  timeResult: LocationResult;
  faceResult: LocationResult;
  distance: number;
} {
  const window = getCurrentWindow();
  const timeResult = validateTimeWindow();
  const locationResult = validateLocation(studentLat, studentLng, config);
  const faceResult = validateFaceMatch(similarity, config.similarityThreshold);
  
  // Use matched location distance or fallback to center distance
  const distance = locationResult.matchedLocation 
    ? locationResult.distance || 0
    : (config.locations && config.locations.length > 0
      ? locationResult.allDistances?.[0]?.distance || Infinity
      : distanceInMeters(studentLat, studentLng, config.centerLat, config.centerLng));

  const valid = 
    timeResult.success &&
    locationResult.success &&
    faceResult.success;

  return {
    valid,
    window,
    locationResult,
    timeResult,
    faceResult,
    distance,
  };
}



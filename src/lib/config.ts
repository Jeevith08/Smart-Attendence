/**
 * Application configuration
 * Environment variables are loaded from .env files (Vite automatically loads .env.local)
 */

export const config = {
  // Google Maps API Key
  googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || 'AIzaSyB6GZHszI59H_YUKElWDsnxQm1y-5bbbzM',
  
  // Supabase configuration
  supabase: {
    url: import.meta.env.VITE_SUPABASE_URL || '',
    publishableKey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '',
  },
  
  // Attendance configuration defaults
  attendance: {
    defaultRadius: 50, // meters
    defaultSimilarityThreshold: 0.6,
    timezone: 'Asia/Kolkata',
    windows: {
      morning: { start: 9, end: 10 }, // 09:00-10:00
      afternoon: { start: 12, end: 13 }, // 12:00-13:00
    },
  },
} as const;



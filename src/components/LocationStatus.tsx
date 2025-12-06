import React from 'react';
import { motion } from 'framer-motion';
import { MapPin, CheckCircle2, XCircle, Loader2 } from 'lucide-react';

interface LocationStatusProps {
  isLoading: boolean;
  isWithinRange: boolean | null;
  distance: number | null;
  maxRadius: number;
  error?: string | null;
}

export function LocationStatus({
  isLoading,
  isWithinRange,
  distance,
  maxRadius,
  error,
}: LocationStatusProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card rounded-xl p-4"
    >
      <div className="flex items-center gap-3">
        <div
          className={`w-12 h-12 rounded-full flex items-center justify-center ${isLoading
              ? 'bg-muted'
              : isWithinRange
                ? 'bg-success/10'
                : error || isWithinRange === false
                  ? 'bg-destructive/10'
                  : 'bg-muted'
            }`}
        >
          {isLoading ? (
            <Loader2 className="w-6 h-6 text-muted-foreground animate-spin" />
          ) : isWithinRange ? (
            <CheckCircle2 className="w-6 h-6 text-success" />
          ) : error || isWithinRange === false ? (
            <XCircle className="w-6 h-6 text-destructive" />
          ) : (
            <MapPin className="w-6 h-6 text-muted-foreground" />
          )}
        </div>

        <div className="flex-1">
          <p className="font-semibold text-foreground">Location Status</p>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Checking your location...</p>
          ) : error ? (
            <p className="text-sm text-destructive">{error}</p>
          ) : distance !== null && distance !== undefined ? (
            <div className="flex items-center gap-2">
              <span
                className={`text-sm font-medium ${isWithinRange ? 'text-success' : 'text-destructive'
                  }`}
              >
                {isWithinRange ? 'Within range' : 'Out of range'}
              </span>
              <span className="text-sm text-muted-foreground">
                ({distance.toFixed(0)}m / {maxRadius}m max)
              </span>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Location not checked</p>
          )}
        </div>
      </div>

      {/* Distance indicator bar */}
      {distance !== null && distance !== undefined && (
        <div className="mt-3">
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.min((distance / maxRadius) * 100, 100)}%` }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
              className={`h-full rounded-full ${isWithinRange ? 'bg-success' : 'bg-destructive'
                }`}
            />
          </div>
        </div>
      )}
    </motion.div>
  );
}

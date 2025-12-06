import React from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, MapPin, Camera, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface AttendanceSuccessProps {
  onClose: () => void;
  distance: number;
  similarity: number;
  timeWindow: string;
  timestamp: string;
  matchedLocation?: string;
}

export function AttendanceSuccess({
  onClose,
  distance,
  similarity,
  timeWindow,
  timestamp,
  matchedLocation,
}: AttendanceSuccessProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm"
    >
      <motion.div
        initial={{ y: 20 }}
        animate={{ y: 0 }}
        className="w-full max-w-md glass-card rounded-2xl p-8 text-center"
      >
        {/* Success animation with confetti effect */}
        <motion.div
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.1 }}
          className="mx-auto w-24 h-24 rounded-full bg-success/10 flex items-center justify-center mb-6 relative"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: [0, 1.2, 1] }}
            transition={{ type: 'spring', delay: 0.3, stiffness: 300 }}
          >
            <CheckCircle2 className="w-16 h-16 text-success" />
          </motion.div>
          {/* Pulse rings */}
          <motion.div
            className="absolute inset-0 rounded-full border-4 border-success/30"
            initial={{ scale: 0, opacity: 1 }}
            animate={{ scale: 2, opacity: 0 }}
            transition={{ duration: 1.5, repeat: Infinity, delay: 0.5 }}
          />
          <motion.div
            className="absolute inset-0 rounded-full border-4 border-success/20"
            initial={{ scale: 0, opacity: 1 }}
            animate={{ scale: 2.5, opacity: 0 }}
            transition={{ duration: 1.5, repeat: Infinity, delay: 0.8 }}
          />
          {/* Confetti particles */}
          {[...Array(12)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-2 h-2 bg-success rounded-full"
              initial={{ 
                x: 0, 
                y: 0, 
                scale: 0,
                rotate: 0
              }}
              animate={{ 
                x: Math.cos((i * 30) * Math.PI / 180) * 60,
                y: Math.sin((i * 30) * Math.PI / 180) * 60,
                scale: [0, 1, 0],
                rotate: 360
              }}
              transition={{ 
                duration: 1.5, 
                delay: 0.5,
                ease: "easeOut"
              }}
            />
          ))}
        </motion.div>

        <motion.h2
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="text-2xl font-bold text-foreground mb-2"
        >
          Attendance Marked!
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="text-muted-foreground mb-6"
        >
          Your attendance has been recorded successfully.
        </motion.p>

        {/* Details */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="space-y-3 mb-8"
        >
          <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Clock className="w-4 h-4" />
              <span className="text-sm">Window</span>
            </div>
            <span className="font-medium capitalize">{timeWindow}</span>
          </div>

          <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
            <div className="flex items-center gap-2 text-muted-foreground">
              <MapPin className="w-4 h-4" />
              <span className="text-sm">Location</span>
            </div>
            <div className="text-right">
              <span className="font-medium text-success block">{matchedLocation || 'Verified'}</span>
              <span className="text-xs text-muted-foreground">{distance.toFixed(0)}m away</span>
            </div>
          </div>

          <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Camera className="w-4 h-4" />
              <span className="text-sm">Face Match</span>
            </div>
            <span className="font-medium text-success">{(similarity * 100).toFixed(0)}%</span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
        >
          <Button variant="hero" size="lg" onClick={onClose} className="w-full">
            Done
          </Button>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

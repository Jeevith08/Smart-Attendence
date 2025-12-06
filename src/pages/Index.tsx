import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Fingerprint, MapPin, Shield, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth-context';
import { ModeToggle } from '@/components/mode-toggle';

export default function Index() {
  const navigate = useNavigate();
  const { user, role } = useAuth();

  React.useEffect(() => {
    if (user && role) {
      navigate('/dashboard');
    }
  }, [user, role, navigate]);

  return (
    <div className="min-h-screen relative overflow-hidden flex flex-col">
      {/* Soft Glow Background Elements */}
      <div className="soft-glow top-0 left-1/4" />
      <div className="soft-glow bottom-0 right-1/4" />

      {/* Navigation */}
      <nav className="w-full p-6 flex justify-between items-center z-50">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center backdrop-blur-sm overflow-hidden">
            <img src="/logo.png" alt="Logo" className="w-full h-full object-cover" />
          </div>
          <span className="font-medium text-sm tracking-wide text-foreground/80">SmartAttend</span>
        </div>
        <ModeToggle />
      </nav>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col justify-center items-center text-center px-4 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="max-w-2xl mx-auto space-y-8"
        >
          <div className="space-y-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2, duration: 0.8 }}
              className="inline-block px-4 py-1.5 rounded-full bg-white/40 dark:bg-white/5 backdrop-blur-md border border-white/20 text-xs font-medium text-muted-foreground mb-4"
            >
              Next Generation Attendance
            </motion.div>
            <h1 className="text-4xl md:text-6xl font-light tracking-tight text-foreground">
              Seamless <span className="font-medium">Verification</span>
            </h1>
            <p className="text-lg text-muted-foreground font-light max-w-lg mx-auto leading-relaxed">
              Secure, automated attendance tracking with a gentle touch.
              Face recognition and location validation in harmony.
            </p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.8 }}
            className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-4"
          >
            <Button
              onClick={() => navigate('/auth')}
              className="rounded-full px-8 py-6 text-base font-normal shadow-soft hover:shadow-lg transition-all duration-500 bg-primary text-primary-foreground hover:bg-primary/90"
            >
              Get Started
            </Button>
            <Button
              variant="ghost"
              onClick={() => navigate('/auth')}
              className="rounded-full px-8 py-6 text-base font-normal hover:bg-white/20 dark:hover:bg-white/5"
            >
              Learn More <ArrowRight className="w-4 h-4 ml-2 opacity-50" />
            </Button>
          </motion.div>
        </motion.div>

        {/* Minimal Features */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8, duration: 1 }}
          className="mt-24 grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-16 max-w-4xl mx-auto px-4"
        >
          {[
            { icon: Shield, label: 'Secure', text: 'Private & Encrypted' },
            { icon: MapPin, label: 'Precise', text: 'Location Verified' },
            { icon: Fingerprint, label: 'Simple', text: 'One-Tap Check-in' },
          ].map((item, i) => (
            <div key={i} className="flex flex-col items-center gap-3 group cursor-default">
              <div className="p-3 rounded-2xl bg-white/50 dark:bg-white/5 backdrop-blur-sm group-hover:scale-110 transition-transform duration-500 ease-out">
                <item.icon className="w-5 h-5 text-foreground/60" />
              </div>
              <h3 className="text-sm font-medium text-foreground/80">{item.label}</h3>
              <p className="text-xs text-muted-foreground">{item.text}</p>
            </div>
          ))}
        </motion.div>
      </main>
    </div>
  );
}

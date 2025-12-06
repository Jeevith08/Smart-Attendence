import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { GraduationCap, Users, ArrowRight, Loader2 } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { ModeToggle } from '@/components/mode-toggle';

export default function SelectRole() {
  const navigate = useNavigate();
  const { user, role, loading, setUserRole } = useAuth();

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    } else if (!loading && role) {
      navigate('/dashboard');
    }
  }, [user, role, loading, navigate]);

  const handleSelectRole = async (selectedRole: 'student' | 'staff') => {
    await setUserRole(selectedRole);
    navigate('/dashboard');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Soft Glow Background */}
      <div className="soft-glow top-1/4 left-1/4" />

      <div className="absolute top-6 right-6 z-50">
        <ModeToggle />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-2xl"
      >
        <div className="text-center mb-12">
          <h1 className="text-3xl font-light text-foreground tracking-tight">Select Role</h1>
          <p className="text-muted-foreground mt-2 font-light">
            Choose your workspace to continue
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <motion.button
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            onClick={() => handleSelectRole('student')}
            className="group glass-card p-8 text-left hover:shadow-lg transition-all duration-500 hover:-translate-y-1"
          >
            <div className="w-12 h-12 rounded-2xl bg-primary/5 flex items-center justify-center mb-6 group-hover:bg-primary/10 transition-colors">
              <GraduationCap className="w-6 h-6 text-primary/80" />
            </div>
            <h3 className="text-xl font-medium text-foreground mb-2">Student</h3>
            <p className="text-sm text-muted-foreground font-light leading-relaxed mb-6">
              Access your dashboard, mark attendance, and view your history.
            </p>
            <div className="flex items-center text-sm font-medium text-primary opacity-60 group-hover:opacity-100 transition-opacity">
              Continue <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
            </div>
          </motion.button>

          <motion.button
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            onClick={() => handleSelectRole('staff')}
            className="group glass-card p-8 text-left hover:shadow-lg transition-all duration-500 hover:-translate-y-1"
          >
            <div className="w-12 h-12 rounded-2xl bg-primary/5 flex items-center justify-center mb-6 group-hover:bg-primary/10 transition-colors">
              <Users className="w-6 h-6 text-primary/80" />
            </div>
            <h3 className="text-xl font-medium text-foreground mb-2">Staff</h3>
            <p className="text-sm text-muted-foreground font-light leading-relaxed mb-6">
              Manage students, configure settings, and view reports.
            </p>
            <div className="flex items-center text-sm font-medium text-primary opacity-60 group-hover:opacity-100 transition-opacity">
              Continue <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
            </div>
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
}

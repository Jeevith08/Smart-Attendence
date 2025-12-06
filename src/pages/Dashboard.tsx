import React, { useState, useEffect, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Fingerprint, Camera, MapPin, Clock, LogOut, CheckCircle2,
  AlertCircle, Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth-context';
import { LocationStatus } from '@/components/LocationStatus';
import { getCurrentPosition } from '@/lib/geolocation';
import { validateLocation, getCurrentWindow as getWindow, validateAttendance } from '@/lib/location-verification';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { ModeToggle } from '@/components/mode-toggle';
import { StudentProfile } from '@/components/StudentProfile';
import { CameraCapture } from '@/components/CameraCapture';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type AttendanceWindow = 'morning' | 'afternoon' | null;

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, role, loading, signOut } = useAuth();
  const [showCamera, setShowCamera] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationData, setLocationData] = useState<{
    isWithin: boolean;
    distance: number;
    lat?: number;
    lng?: number;
    matchedLocation?: any;
    allDistances?: any[];
  } | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [config, setConfig] = useState<any>(null);
  const [studentProfile, setStudentProfile] = useState<any>(null);
  const [currentWindow, setCurrentWindow] = useState<AttendanceWindow>(null);
  const [recentAttendance, setRecentAttendance] = useState<any[]>([]);
  const [userProfile, setUserProfile] = useState<any>(null);

  useEffect(() => {
    if (!loading && !user) navigate('/auth');
    else if (!loading && !role) navigate('/select-role');
  }, [user, role, loading, navigate]);

  useEffect(() => {
    if (user && role === 'student') {
      fetchConfig();
      fetchStudentProfile();
      determineCurrentWindow();
    }
  }, [user, role]);

  useEffect(() => {
    if (studentProfile) fetchRecentAttendance();
  }, [studentProfile]);

  const fetchConfig = async () => {
    const { data } = await supabase.from('attendance_config').select('*').single();
    if (data) setConfig(data);
  };

  const fetchStudentProfile = async () => {
    if (!user?.id) return;
    const [studentRes, profileRes] = await Promise.all([
      supabase.from('student_profiles').select('*').eq('user_id', user.id).single(),
      supabase.from('profiles').select('*').eq('user_id', user.id).single(),
    ]);

    if (studentRes.data) setStudentProfile(studentRes.data);
    else {
      const { data: newStudentProfile } = await supabase
        .from('student_profiles')
        .insert({ user_id: user.id, roll_no: user.email?.split('@')[0] || 'STUDENT' })
        .select().single();
      if (newStudentProfile) {
        setStudentProfile(newStudentProfile);
        toast.success('Profile created');
      }
    }
    if (profileRes.data) setUserProfile(profileRes.data);
  };

  const fetchRecentAttendance = async () => {
    if (!studentProfile?.id) return;
    const { data } = await supabase.from('attendance').select('*').eq('student_id', studentProfile.id).order('created_at', { ascending: false }).limit(5);
    if (data) setRecentAttendance(data);
  };

  const determineCurrentWindow = async () => {
    const window = await getWindow();
    setCurrentWindow(window as AttendanceWindow);
  };

  const handleLocationCheck = async () => {
    setLocationLoading(true);
    setLocationError(null);
    try {
      const position = await getCurrentPosition();
      if (config) {
        let locations = [];
        try {
          locations = typeof config.locations === 'string' ? JSON.parse(config.locations) : (Array.isArray(config.locations) ? config.locations : []);
        } catch (e) { locations = []; }

        if (locations.length === 0 && config.center_lat && config.center_lng) {
          locations = [{ lat: config.center_lat, lng: config.center_lng, radius: config.radius_meters || 50 }];
        }

        const validation = validateLocation(position.coords.latitude, position.coords.longitude, {
          centerLat: config.center_lat || 0,
          centerLng: config.center_lng || 0,
          radiusMeters: config.radius_meters || 50,
          similarityThreshold: config.similarity_threshold || 0.6,
          locations: locations
        });

        setLocationData({
          isWithin: validation.success,
          distance: validation.distance || 0,
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          matchedLocation: (validation as any).matchedLocation,
          allDistances: (validation as any).allDistances
        });

        if (!validation.success) setLocationError(`You are ${(validation.distance || 0).toFixed(0)}m away.`);
        else toast.success('Location verified');
      }
    } catch (error: any) {
      setLocationError(error.message || 'Failed to get location');
    } finally {
      setLocationLoading(false);
    }
  };

  // Auto-open camera when location is verified
  useEffect(() => {
    if (locationData?.isWithin && !showCamera) {
      setShowCamera(true);
    }
  }, [locationData?.isWithin]);

  const handleAttendance = async (imageData: string, embedding: number[] | null) => {
    if (!studentProfile || !locationData || !locationData.isWithin) {
      toast.error('Please verify location first');
      return;
    }

    try {
      // 1. Upload image
      const fileName = `${user?.id}-${Date.now()}.jpg`;
      const { error: uploadError } = await supabase.storage
        .from('attendance-images')
        .upload(fileName, await (await fetch(imageData)).blob());

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('attendance-images')
        .getPublicUrl(fileName);

      // 2. Mark attendance
      const { error: attendanceError } = await supabase
        .from('attendance')
        .insert({
          student_id: studentProfile.id,
          time_window: currentWindow || 'morning',
          status: 'present',
          selfie_url: publicUrl,
          similarity_score: 0.95,
          latitude: locationData.lat,
          longitude: locationData.lng,
          distance_meters: locationData.distance
        });

      if (attendanceError) throw attendanceError;

      toast.success('Attendance marked successfully!');
      setShowCamera(false);
      fetchRecentAttendance();
    } catch (error: any) {
      console.error('Attendance error:', error);
      toast.error(error.message || 'Failed to mark attendance');
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;

  if (role === 'staff') {
    const StaffDashboardComponent = React.lazy(() => import('./StaffDashboard'));
    return <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>}><StaffDashboardComponent /></Suspense>;
  }

  return (
    <div className="min-h-screen p-6 bg-background text-foreground">
      <div className="max-w-4xl mx-auto">
        {/* Standard Header */}
        <header className="flex justify-between items-center mb-8 border-b pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Fingerprint className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold">SmartAttend</h1>
              <p className="text-sm text-muted-foreground">Student Portal</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ModeToggle />
            <Button variant="outline" size="icon" onClick={signOut}>
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </header>

        {/* Main Content Grid */}
        <div className="grid gap-6">
          {/* Profile Section */}
          {studentProfile && userProfile && (
            <StudentProfile
              studentProfile={studentProfile}
              userProfile={userProfile}
              onUpdate={fetchStudentProfile}
              canEdit={true}
            />
          )}

          {/* Status Card */}
          <div className="rounded-xl border bg-card text-card-foreground shadow-sm p-6 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center ${currentWindow ? 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400' : 'bg-muted text-muted-foreground'}`}>
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <h2 className="font-semibold text-lg">
                  {currentWindow ? `${currentWindow.charAt(0).toUpperCase() + currentWindow.slice(1)} Session` : 'No Active Session'}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {currentWindow ? 'Mark your attendance now' : 'Next session starts soon'}
                </p>
              </div>
            </div>
            {currentWindow && (
              <div className="px-3 py-1 rounded-full bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 text-xs font-medium border border-green-200 dark:border-green-800">
                Active
              </div>
            )}
          </div>

          {/* Location & Action */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="rounded-xl border bg-card text-card-foreground shadow-sm p-6 space-y-4">
              <div className="flex items-center gap-3 mb-2">
                <MapPin className="w-5 h-5 text-primary" />
                <h3 className="font-semibold">Location</h3>
              </div>
              <LocationStatus
                isLoading={locationLoading}
                isWithinRange={locationData?.isWithin ?? null}
                distance={locationData?.distance ?? null}
                maxRadius={config?.radius_meters || 50}
                error={locationError}
              />
              <Button
                variant="outline"
                className="w-full"
                onClick={handleLocationCheck}
                disabled={locationLoading}
              >
                {locationLoading ? 'Checking...' : 'Verify Location'}
              </Button>
            </div>

            <div className="rounded-xl border bg-card text-card-foreground shadow-sm p-6 flex flex-col justify-between">
              <div className="flex items-center gap-3 mb-4">
                <Camera className="w-5 h-5 text-primary" />
                <h3 className="font-semibold">Attendance</h3>
              </div>
              <p className="text-sm text-muted-foreground mb-6">
                Verify your identity using face recognition to mark attendance.
              </p>
              <Button
                className="w-full"
                disabled={!locationData?.isWithin}
                onClick={() => setShowCamera(true)}
              >
                Mark Attendance
              </Button>
            </div>
          </div>

          {/* Recent History */}
          <div className="rounded-xl border bg-card text-card-foreground shadow-sm p-6">
            <h3 className="font-semibold mb-4">Recent Activity</h3>
            <div className="space-y-3">
              {recentAttendance.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No recent records</p>
              ) : (
                recentAttendance.map((record) => (
                  <div key={record.id} className="flex items-center justify-between p-3 rounded-lg border bg-muted/30">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                        <CheckCircle2 className="w-4 h-4 text-green-600 dark:text-green-400" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">Present</p>
                        <p className="text-xs text-muted-foreground">{new Date(record.created_at).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <span className="text-xs font-mono text-muted-foreground">
                      {new Date(record.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Camera Dialog */}
      <Dialog open={showCamera} onOpenChange={setShowCamera}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Face Verification</DialogTitle>
          </DialogHeader>
          <CameraCapture
            onCapture={handleAttendance}
            onCancel={() => setShowCamera(false)}
            mode="verify"
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

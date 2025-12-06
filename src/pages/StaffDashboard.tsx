import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  MapPin, Users, FileText, Settings, LogOut, Plus, Trash2, Download,
  Edit2, Search, CheckCircle2, AlertCircle, Camera,
  Inbox, ShieldCheck
} from 'lucide-react';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { LocationManager } from '@/components/LocationManager';
import { CameraCapture } from '@/components/CameraCapture';
import { PhotoUpload } from '@/components/PhotoUpload';
import { StudentProfile } from '@/components/StudentProfile';
import { exportToCSV, exportToPDF, type AttendanceRecord } from '@/lib/export';
import { format } from 'date-fns';
import { ModeToggle } from '@/components/mode-toggle';

export default function StaffDashboard() {
  const { user, signOut } = useAuth();
  const [config, setConfig] = useState<any>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [showPhotoDialog, setShowPhotoDialog] = useState(false);
  const [photoUploadMode, setPhotoUploadMode] = useState<'camera' | 'upload'>('camera');
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [showAddStudentDialog, setShowAddStudentDialog] = useState(false);
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [filterStudent, setFilterStudent] = useState<string>('all');
  const [locationState, setLocationState] = useState({ lat: 0, lng: 0, radius: 50 });
  const [locations, setLocations] = useState<any[]>([]);
  const [newStudentEmail, setNewStudentEmail] = useState('');
  const [newStudentRollNo, setNewStudentRollNo] = useState('');
  const [searchingUser, setSearchingUser] = useState(false);
  const [foundUser, setFoundUser] = useState<any>(null);
  const [showProfileDialog, setShowProfileDialog] = useState(false);
  const [selectedProfileStudent, setSelectedProfileStudent] = useState<any>(null);
  const [selectedProfileUser, setSelectedProfileUser] = useState<any>(null);

  useEffect(() => {
    fetchInitialData();
    const interval = setInterval(() => {
      fetchAttendanceUpdates();
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  async function fetchAttendanceUpdates() {
    try {
      const [studentsRes, attendanceRes] = await Promise.all([
        supabase.from('student_profiles').select('*'),
        supabase.from('attendance').select('*, student_profiles!inner(roll_no)').order('created_at', { ascending: false }).limit(100),
      ]);

      if (studentsRes.data) {
        const userIds = studentsRes.data.map(s => s.user_id);
        const { data: profilesData } = await supabase.from('profiles').select('user_id, email, full_name').in('user_id', userIds);
        const studentsWithProfiles = studentsRes.data.map(student => ({
          ...student,
          profiles: profilesData?.find(p => p.user_id === student.user_id) || null,
        }));
        setStudents(studentsWithProfiles);
      }

      if (attendanceRes.data) {
        const attendanceWithProfiles = await Promise.all(
          attendanceRes.data.map(async (record: any) => {
            const { data: studentProfile } = await supabase.from('student_profiles').select('roll_no, user_id').eq('id', record.student_id).single();
            if (studentProfile) {
              const { data: profile } = await supabase.from('profiles').select('email, full_name').eq('user_id', studentProfile.user_id).single();
              return { ...record, student_profiles: { ...studentProfile, profiles: profile } };
            }
            return record;
          })
        );
        setAttendance(attendanceWithProfiles);
      }
    } catch (error) {
      console.error('Error fetching updates:', error);
    }
  };

  async function fetchInitialData() {
    setLoading(true);
    try {
      const [configRes, studentsRes, attendanceRes] = await Promise.all([
        supabase.from('attendance_config').select('*').single(),
        supabase.from('student_profiles').select('*'),
        supabase.from('attendance').select('*, student_profiles!inner(roll_no)').order('created_at', { ascending: false }).limit(100),
      ]);

      if (studentsRes.data) {
        const userIds = studentsRes.data.map(s => s.user_id);
        const { data: profilesData } = await supabase.from('profiles').select('user_id, email, full_name').in('user_id', userIds);
        const studentsWithProfiles = studentsRes.data.map(student => ({
          ...student,
          profiles: profilesData?.find(p => p.user_id === student.user_id) || null,
        }));
        setStudents(studentsWithProfiles);
      }

      if (attendanceRes.data) {
        const attendanceWithProfiles = await Promise.all(
          attendanceRes.data.map(async (record: any) => {
            const { data: studentProfile } = await supabase.from('student_profiles').select('roll_no, user_id').eq('id', record.student_id).single();
            if (studentProfile) {
              const { data: profile } = await supabase.from('profiles').select('email, full_name').eq('user_id', studentProfile.user_id).single();
              return { ...record, student_profiles: { ...studentProfile, profiles: profile } };
            }
            return record;
          })
        );
        setAttendance(attendanceWithProfiles);
      }

      if (configRes.data) {
        setConfig(configRes.data);
        const initialLocation = {
          lat: configRes.data.center_lat || 0,
          lng: configRes.data.center_lng || 0,
          radius: configRes.data.radius_meters || 50,
        };
        setLocationState(initialLocation);
        handleLocationChange(initialLocation.lat, initialLocation.lng, initialLocation.radius);

        const configData = configRes.data as any;
        if (configData.locations) {
          try {
            if (typeof configData.locations === 'string') {
              const parsedLocations = JSON.parse(configData.locations);
              setLocations(Array.isArray(parsedLocations) ? parsedLocations : []);
            } else if (Array.isArray(configData.locations)) {
              setLocations(configData.locations);
            } else {
              setLocations([]);
            }
          } catch (e) {
            console.error('Error parsing locations:', e);
            setLocations([]);
          }
        } else {
          setLocations([]);
        }
      }
    } catch (error) {
      console.error('Error fetching initial data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  function handleLocationChange(lat: number, lng: number, radius: number) {
    setLocationState({ lat, lng, radius });
  };

  const handleLocationSave = async () => {
    if (!config || !user) {
      toast.error('Missing configuration or user data');
      return;
    }
    if (locations.length === 0) {
      toast.error('Please add at least one location');
      return;
    }
    for (const loc of locations) {
      if (!loc.lat || !loc.lng || loc.lat === 0 || loc.lng === 0) {
        toast.error(`Invalid location: ${loc.name || 'Location'}`);
        return;
      }
      if (!loc.radius || loc.radius < 10) {
        toast.error(`Radius must be at least 10m for: ${loc.name || 'Location'}`);
        return;
      }
    }

    toast.loading('Saving locations...');
    const primaryLocation = locations[0];
    const { error } = await supabase.from('attendance_config').update({
      center_lat: primaryLocation.lat,
      center_lng: primaryLocation.lng,
      radius_meters: locationState.radius,
      locations: locations as any,
      updated_by: user.id,
    }).eq('id', config.id);

    toast.dismiss();
    if (error) {
      toast.error('Failed to update locations: ' + (error.message || 'Unknown error'));
    } else {
      toast.success(`Successfully saved ${locations.length} location(s)!`);
      await fetchInitialData();
    }
  };

  const handlePhotoUpload = async (imageData: string, embedding: number[] | null) => {
    if (!selectedStudent || !imageData) return;
    if (!embedding || embedding.length === 0) {
      toast.error('Face detection failed. Please ensure a clear face is visible.');
      return;
    }

    toast.loading('Uploading photo...');
    try {
      let blob: Blob;
      try {
        const response = await fetch(imageData);
        blob = await response.blob();
      } catch (e) { throw new Error('Failed to process image data'); }

      const fileName = `${selectedStudent.id}-${Date.now()}.jpg`;
      const filePath = `students/${selectedStudent.user_id}/${fileName}`;
      const file = new File([blob], fileName, { type: 'image/jpeg' });

      const { error: uploadError } = await supabase.storage.from('attendance-images').upload(filePath, file, { upsert: true, contentType: 'image/jpeg' });
      if (uploadError) throw new Error(`Upload failed: ${uploadError.message}`);

      const { data: { publicUrl } } = supabase.storage.from('attendance-images').getPublicUrl(filePath);

      const { error: updateError } = await supabase.from('student_profiles').update({
        ref_image_url: publicUrl,
        face_embedding: embedding as any,
      }).eq('id', selectedStudent.id);

      if (updateError) throw new Error(`Database update failed: ${updateError.message}`);

      toast.dismiss();
      toast.success('Student photo uploaded successfully!');
      setShowPhotoDialog(false);
      setSelectedStudent(null);
      await fetchInitialData();
    } catch (error: any) {
      console.error('Error uploading photo:', error);
      toast.dismiss();
      toast.error(error?.message || 'Failed to upload photo.');
    }
  };

  const handleDeletePhoto = async (studentId: string) => {
    if (!confirm('Are you sure you want to delete this student\'s photo?')) return;
    try {
      const { error } = await supabase.from('student_profiles').update({ ref_image_url: null, face_embedding: null }).eq('id', studentId);
      if (error) throw error;
      toast.success('Photo deleted successfully');
      fetchInitialData();
    } catch (error) {
      console.error('Error deleting photo:', error);
      toast.error('Failed to delete photo');
    }
  };

  const handleExport = async (format: 'csv' | 'pdf') => {
    const filtered = getFilteredAttendance();
    if (filtered.length === 0) {
      toast.error('No records to export');
      return;
    }
    const records: AttendanceRecord[] = filtered.map((a: any) => ({
      id: a.id,
      student_name: a.student_profiles?.profiles?.full_name || 'Unknown',
      roll_no: a.student_profiles?.roll_no || '',
      email: a.student_profiles?.profiles?.email || '',
      attendance_date: a.attendance_date,
      time_window: a.time_window,
      marked_at: a.marked_at,
      latitude: a.latitude,
      longitude: a.longitude,
      distance_meters: a.distance_meters,
      similarity_score: a.similarity_score,
      status: a.status,
    }));

    try {
      if (format === 'csv') {
        exportToCSV(records);
        toast.success('CSV exported successfully');
      } else {
        await exportToPDF(records);
        toast.success('PDF exported successfully');
      }
      setShowExportDialog(false);
    } catch (error) {
      console.error('Export error:', error);
      toast.error(`Failed to export ${format.toUpperCase()}`);
    }
  };

  const getFilteredAttendance = () => {
    let filtered = attendance;
    if (filterStudent !== 'all') filtered = filtered.filter((a: any) => a.student_id === filterStudent);
    if (dateRange.start) filtered = filtered.filter((a: any) => a.attendance_date >= dateRange.start);
    if (dateRange.end) filtered = filtered.filter((a: any) => a.attendance_date <= dateRange.end);
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((a: any) =>
        a.student_profiles?.roll_no?.toLowerCase().includes(query) ||
        a.student_profiles?.profiles?.full_name?.toLowerCase().includes(query) ||
        a.student_profiles?.profiles?.email?.toLowerCase().includes(query)
      );
    }
    return filtered;
  };

  const filteredStudents = students.filter((s) =>
    s.roll_no.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.profiles?.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.profiles?.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredAttendance = getFilteredAttendance();

  return (
    <div className="min-h-screen p-6 relative overflow-hidden">
      {/* Soft Glows */}
      <div className="soft-glow top-0 left-0" />
      <div className="soft-glow bottom-0 right-0" />

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Header */}
        <header className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/50 dark:bg-white/5 backdrop-blur-sm flex items-center justify-center border border-white/20">
              <ShieldCheck className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-lg font-medium text-foreground">Staff Portal</h1>
              <p className="text-xs text-muted-foreground">Admin Dashboard</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ModeToggle />
            <Button variant="ghost" size="icon" onClick={signOut} className="rounded-full hover:bg-secondary/50">
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </header>

        <Tabs defaultValue="students" className="space-y-6">
          <TabsList className="w-full h-auto p-1 bg-white/40 dark:bg-white/5 backdrop-blur-md border border-white/20 rounded-full flex gap-1">
            {[
              { value: 'students', icon: Users, label: 'Students' },
              { value: 'attendance', icon: FileText, label: 'Attendance' },
              { value: 'location', icon: MapPin, label: 'Location' },
              { value: 'settings', icon: Settings, label: 'Settings' }
            ].map((tab) => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="flex-1 py-2.5 rounded-full data-[state=active]:bg-white dark:data-[state=active]:bg-white/10 data-[state=active]:shadow-sm transition-all duration-300 flex items-center justify-center gap-2 text-sm font-medium"
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>

          {/* Students Tab */}
          <TabsContent value="students" className="space-y-6">
            <div className="glass-card p-6">
              <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
                <div>
                  <h2 className="text-lg font-medium text-foreground">Student Directory</h2>
                  <p className="text-sm text-muted-foreground font-light">Manage enrolled students</p>
                </div>
                <div className="flex gap-3 w-full md:w-auto">
                  <div className="relative flex-1 md:w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/50" />
                    <Input
                      placeholder="Search students..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9 rounded-xl bg-secondary/50 border-transparent focus:bg-background transition-all"
                    />
                  </div>
                  <Button onClick={() => setShowAddStudentDialog(true)} className="rounded-xl shadow-soft bg-primary text-primary-foreground">
                    <Plus className="w-4 h-4 mr-2" />Add Student
                  </Button>
                </div>
              </div>

              <div className="rounded-xl border border-border/50 overflow-hidden">
                <Table>
                  <TableHeader className="bg-secondary/30">
                    <TableRow className="hover:bg-transparent border-border/50">
                      <TableHead className="font-medium">Roll No</TableHead>
                      <TableHead className="font-medium">Name</TableHead>
                      <TableHead className="font-medium">Email</TableHead>
                      <TableHead className="font-medium">Status</TableHead>
                      <TableHead className="text-right font-medium">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredStudents.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="p-0">
                          <EmptyState
                            icon={Users}
                            title="No students found"
                            description="Try adjusting your search"
                            className="py-12 border-none shadow-none bg-transparent"
                          />
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredStudents.map((student) => (
                        <TableRow key={student.id} className="hover:bg-secondary/20 border-border/50 transition-colors">
                          <TableCell className="font-mono text-xs">{student.roll_no}</TableCell>
                          <TableCell className="font-medium">{student.profiles?.full_name || 'N/A'}</TableCell>
                          <TableCell className="text-muted-foreground">{student.profiles?.email || 'N/A'}</TableCell>
                          <TableCell>
                            {student.ref_image_url ? (
                              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-500/10 text-green-600 text-xs font-medium border border-green-500/20">
                                <CheckCircle2 className="w-3 h-3" /> Verified
                              </div>
                            ) : (
                              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-600 text-xs font-medium border border-amber-500/20">
                                <AlertCircle className="w-3 h-3" /> Pending
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex gap-1 justify-end">
                              <Button variant="ghost" size="sm" onClick={() => { setSelectedStudent(student); setPhotoUploadMode('camera'); setShowPhotoDialog(true); }} className="h-8 w-8 p-0 rounded-lg hover:bg-secondary">
                                <Camera className="w-4 h-4 text-muted-foreground" />
                              </Button>
                              <Button variant="ghost" size="sm" onClick={() => { setSelectedStudent(student); setPhotoUploadMode('upload'); setShowPhotoDialog(true); }} className="h-8 w-8 p-0 rounded-lg hover:bg-secondary">
                                <Edit2 className="w-4 h-4 text-muted-foreground" />
                              </Button>
                              {student.ref_image_url && (
                                <Button variant="ghost" size="sm" onClick={() => handleDeletePhoto(student.id)} className="h-8 w-8 p-0 rounded-lg hover:bg-red-500/10 hover:text-red-600">
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          </TabsContent>

          {/* Attendance Tab */}
          <TabsContent value="attendance" className="space-y-6">
            <div className="glass-card p-6">
              <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
                <div>
                  <h2 className="text-lg font-medium text-foreground">Attendance Logs</h2>
                  <p className="text-sm text-muted-foreground font-light">Track student attendance</p>
                </div>
                <Button onClick={() => setShowExportDialog(true)} variant="outline" className="rounded-xl border-border/50">
                  <Download className="w-4 h-4 mr-2" />Export
                </Button>
              </div>

              {config && (
                <div className="mb-6 p-4 rounded-2xl bg-secondary/30 border border-border/50">
                  <h3 className="text-sm font-medium mb-4 flex items-center gap-2">
                    <Settings className="w-4 h-4 text-primary" /> Session Times
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Morning</span>
                      <div className="flex gap-2 items-center">
                        <Input type="time" value={config.morning_start} onChange={(e) => setConfig({ ...config, morning_start: e.target.value })} className="h-9 bg-background border-border/50" />
                        <span className="text-muted-foreground">-</span>
                        <Input type="time" value={config.morning_end} onChange={(e) => setConfig({ ...config, morning_end: e.target.value })} className="h-9 bg-background border-border/50" />
                      </div>
                    </div>
                    <div className="space-y-3">
                      <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Afternoon</span>
                      <div className="flex gap-2 items-center">
                        <Input type="time" value={config.afternoon_start} onChange={(e) => setConfig({ ...config, afternoon_start: e.target.value })} className="h-9 bg-background border-border/50" />
                        <span className="text-muted-foreground">-</span>
                        <Input type="time" value={config.afternoon_end} onChange={(e) => setConfig({ ...config, afternoon_end: e.target.value })} className="h-9 bg-background border-border/50" />
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 flex justify-end">
                    <Button size="sm" onClick={async () => {
                      const { error } = await supabase.from('attendance_config').update({
                        morning_start: config.morning_start, morning_end: config.morning_end,
                        afternoon_start: config.afternoon_start, afternoon_end: config.afternoon_end
                      }).eq('id', config.id);
                      if (error) toast.error('Failed to update'); else toast.success('Updated successfully');
                    }}>Save Times</Button>
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-border/50 overflow-hidden">
                <Table>
                  <TableHeader className="bg-secondary/30">
                    <TableRow className="hover:bg-transparent border-border/50">
                      <TableHead className="font-medium">Date</TableHead>
                      <TableHead className="font-medium">Student</TableHead>
                      <TableHead className="font-medium">Time</TableHead>
                      <TableHead className="font-medium">Score</TableHead>
                      <TableHead className="font-medium">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredAttendance.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="p-0">
                          <EmptyState icon={Inbox} title="No records" className="py-12 border-none shadow-none bg-transparent" />
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredAttendance.map((record: any) => (
                        <TableRow key={record.id} className="hover:bg-secondary/20 border-border/50 transition-colors">
                          <TableCell className="font-mono text-xs">{format(new Date(record.attendance_date), 'MMM dd')}</TableCell>
                          <TableCell>
                            <div>
                              <div className="font-medium text-sm">{record.student_profiles?.profiles?.full_name}</div>
                              <div className="text-xs text-muted-foreground">{record.student_profiles?.roll_no}</div>
                            </div>
                          </TableCell>
                          <TableCell className="font-mono text-xs">{format(new Date(record.marked_at), 'HH:mm')}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="w-12 h-1 bg-secondary rounded-full overflow-hidden">
                                <div className="h-full bg-primary" style={{ width: `${record.similarity_score * 100}%` }} />
                              </div>
                              <span className="text-xs font-mono">{(record.similarity_score * 100).toFixed(0)}%</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${record.status === 'present' ? 'bg-green-500/10 text-green-600 border-green-500/20' : 'bg-red-500/10 text-red-600 border-red-500/20'}`}>
                              {record.status}
                            </span>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          </TabsContent>

          {/* Location Tab */}
          <TabsContent value="location" className="space-y-6">
            <div className="glass-card p-6">
              <div className="mb-6">
                <h2 className="text-lg font-medium text-foreground">Geofencing</h2>
                <p className="text-sm text-muted-foreground font-light">Configure allowed attendance zones</p>
              </div>
              {config && (
                <LocationManager
                  locations={locations}
                  onLocationsChange={setLocations}
                  onSave={handleLocationSave}
                  radius={locationState.radius}
                  onRadiusChange={(r) => {
                    setLocationState({ ...locationState, radius: r });
                    setLocations(locations.map(loc => ({ ...loc, radius: r })));
                  }}
                />
              )}
            </div>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings" className="space-y-6">
            <div className="glass-card p-6">
              <h2 className="text-lg font-medium text-foreground mb-6">System Configuration</h2>
              {config && (
                <div className="max-w-xl space-y-8">
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <Label className="text-base">Face Match Threshold</Label>
                      <span className="font-mono text-sm bg-secondary px-2 py-1 rounded">{(config.similarity_threshold * 100).toFixed(0)}%</span>
                    </div>
                    <Slider
                      value={[config.similarity_threshold * 100]}
                      min={0} max={100} step={1}
                      onValueChange={async (value) => {
                        const threshold = value[0] / 100;
                        setConfig({ ...config, similarity_threshold: threshold });
                        await supabase.from('attendance_config').update({ similarity_threshold: threshold }).eq('id', config.id);
                      }}
                    />
                    <p className="text-xs text-muted-foreground">Adjust sensitivity for face recognition (Recommended: 60-70%)</p>
                  </div>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Dialogs */}
      <Dialog open={showPhotoDialog} onOpenChange={setShowPhotoDialog}>
        <DialogContent className="glass-card border-white/20">
          <DialogHeader><DialogTitle>Update Photo</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="flex gap-2 p-1 bg-secondary/50 rounded-lg">
              <Button variant={photoUploadMode === 'camera' ? 'default' : 'ghost'} size="sm" onClick={() => setPhotoUploadMode('camera')} className="flex-1">Camera</Button>
              <Button variant={photoUploadMode === 'upload' ? 'default' : 'ghost'} size="sm" onClick={() => setPhotoUploadMode('upload')} className="flex-1">Upload</Button>
            </div>
            <div className="min-h-[300px] flex items-center justify-center border-2 border-dashed border-border/50 rounded-xl bg-secondary/20">
              {photoUploadMode === 'camera' ? (
                <CameraCapture onCapture={handlePhotoUpload} onCancel={() => setShowPhotoDialog(false)} mode="capture" onSwitchToUpload={() => setPhotoUploadMode('upload')} />
              ) : (
                <PhotoUpload onUpload={handlePhotoUpload} onCancel={() => setShowPhotoDialog(false)} mode="upload" />
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showAddStudentDialog} onOpenChange={setShowAddStudentDialog}>
        <DialogContent className="glass-card border-white/20">
          <DialogHeader><DialogTitle>Add Student</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>Email</Label>
              <div className="flex gap-2">
                <Input value={newStudentEmail} onChange={(e) => { setNewStudentEmail(e.target.value); setFoundUser(null); }} placeholder="student@example.com" />
                <Button onClick={async () => {
                  setSearchingUser(true);
                  try {
                    const { data } = await supabase.from('profiles').select('*').eq('email', newStudentEmail).single();
                    if (data) setFoundUser(data); else toast.error('User not found');
                  } finally { setSearchingUser(false); }
                }} disabled={searchingUser || !newStudentEmail}><Search className="w-4 h-4" /></Button>
              </div>
              {foundUser && <div className="text-xs text-green-600 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> User found: {foundUser.full_name}</div>}
            </div>
            {foundUser && (
              <div className="space-y-2">
                <Label>Roll Number</Label>
                <Input value={newStudentRollNo} onChange={(e) => setNewStudentRollNo(e.target.value)} placeholder="Enter roll number" />
              </div>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setShowAddStudentDialog(false)}>Cancel</Button>
              {foundUser && <Button onClick={async () => {
                const { error } = await supabase.from('student_profiles').insert({ user_id: foundUser.user_id, roll_no: newStudentRollNo });
                if (error) toast.error('Failed to add'); else { toast.success('Added'); setShowAddStudentDialog(false); fetchInitialData(); }
              }}>Add Student</Button>}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showExportDialog} onOpenChange={setShowExportDialog}>
        <DialogContent className="glass-card border-white/20">
          <DialogHeader><DialogTitle>Export Report</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Start</Label><Input type="date" value={dateRange.start} onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })} /></div>
              <div className="space-y-2"><Label>End</Label><Input type="date" value={dateRange.end} onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })} /></div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => handleExport('csv')}>CSV</Button>
              <Button onClick={() => handleExport('pdf')}>PDF</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

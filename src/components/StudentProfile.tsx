import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { User, Edit2, Save, X, Camera, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface StudentProfileProps {
  studentProfile: any;
  userProfile: any;
  onUpdate: () => void;
  canEdit: boolean;
}

export function StudentProfile({ studentProfile, userProfile, onUpdate, canEdit }: StudentProfileProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [formData, setFormData] = useState({
    full_name: userProfile?.full_name || '',
    email: userProfile?.email || '',
    roll_no: studentProfile?.roll_no || '',
    avatar_url: userProfile?.avatar_url || '',
  });

  useEffect(() => {
    if (userProfile && studentProfile) {
      setFormData({
        full_name: userProfile.full_name || '',
        email: userProfile.email || '',
        roll_no: studentProfile.roll_no || '',
        avatar_url: userProfile.avatar_url || '',
      });
    }
  }, [userProfile, studentProfile]);

  const handleSave = async () => {
    if (!userProfile || !studentProfile) return;

    setLoading(true);
    try {
      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          full_name: formData.full_name,
          avatar_url: formData.avatar_url,
        })
        .eq('user_id', userProfile.user_id);

      if (profileError) throw profileError;

      if (canEdit) {
        const { error: studentError } = await supabase
          .from('student_profiles')
          .update({
            roll_no: formData.roll_no,
          })
          .eq('id', studentProfile.id);

        if (studentError) throw studentError;
      }

      toast.success('Profile updated successfully');
      setIsEditing(false);
      onUpdate();
    } catch (error: any) {
      console.error('Error updating profile:', error);
      toast.error('Failed to update profile: ' + (error.message || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !userProfile) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    setUploadingPhoto(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${userProfile.user_id}-${Date.now()}.${fileExt}`;
      const filePath = `avatars/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('attendance-images')
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('attendance-images')
        .getPublicUrl(filePath);

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl })
        .eq('user_id', userProfile.user_id);

      if (updateError) throw updateError;

      setFormData({ ...formData, avatar_url: publicUrl });
      toast.success('Profile picture updated');
      onUpdate();
    } catch (error: any) {
      console.error('Error uploading avatar:', error);
      toast.error('Failed to upload profile picture');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const getInitials = (name: string) => {
    return name
      ?.split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'U';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl border bg-card text-card-foreground shadow-sm p-8 relative overflow-hidden"
    >
      <div className="flex flex-col-reverse md:flex-row items-center justify-between gap-8">
        {/* Left Side: Info */}
        <div className="flex-1 w-full space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold flex items-center gap-2">
              <User className="w-5 h-5" />
              Student Profile
            </h2>
            {canEdit && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsEditing(!isEditing)}
              >
                {isEditing ? <X className="w-4 h-4" /> : <Edit2 className="w-4 h-4" />}
              </Button>
            )}
          </div>

          <div className="space-y-4">
            <div>
              <Label className="text-muted-foreground text-xs uppercase tracking-wider">Full Name</Label>
              {isEditing ? (
                <Input
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  className="mt-1"
                />
              ) : (
                <p className="text-lg font-medium">{formData.full_name || 'Not set'}</p>
              )}
            </div>

            <div>
              <Label className="text-muted-foreground text-xs uppercase tracking-wider">Email</Label>
              <p className="text-base font-medium">{formData.email}</p>
              <p className="text-xs text-muted-foreground">Email cannot be changed</p>
            </div>

            <div>
              <Label className="text-muted-foreground text-xs uppercase tracking-wider">Roll Number</Label>
              {isEditing && canEdit ? (
                <Input
                  value={formData.roll_no}
                  onChange={(e) => setFormData({ ...formData, roll_no: e.target.value })}
                  className="mt-1"
                />
              ) : (
                <p className="text-base font-medium">{formData.roll_no || 'Not set'}</p>
              )}
              {!canEdit && (
                <p className="text-xs text-muted-foreground">Roll number can only be changed by staff</p>
              )}
            </div>
          </div>

          {isEditing && (
            <Button onClick={handleSave} disabled={loading} className="w-full">
              {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
              Save Changes
            </Button>
          )}
        </div>

        {/* Right Side: Avatar */}
        <div className="relative flex-shrink-0">
          <div className="relative w-40 h-40 md:w-48 md:h-48 rounded-full border-4 border-background shadow-2xl overflow-hidden ring-4 ring-primary/20">
            <Avatar className="w-full h-full">
              <AvatarImage src={formData.avatar_url || undefined} alt={formData.full_name} className="object-cover" />
              <AvatarFallback className="text-4xl bg-primary/10 text-primary">
                {getInitials(formData.full_name)}
              </AvatarFallback>
            </Avatar>

            {/* Upload Overlay */}
            {isEditing && (
              <label className="absolute inset-0 bg-black/50 flex items-center justify-center cursor-pointer opacity-0 hover:opacity-100 transition-opacity">
                {uploadingPhoto ? (
                  <Loader2 className="w-8 h-8 text-white animate-spin" />
                ) : (
                  <Camera className="w-8 h-8 text-white" />
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                  disabled={uploadingPhoto}
                />
              </label>
            )}
          </div>

          {/* Decorative Elements */}
          <div className="absolute -top-4 -right-4 w-12 h-12 bg-primary/20 rounded-full blur-xl" />
          <div className="absolute -bottom-4 -left-4 w-16 h-16 bg-blue-500/20 rounded-full blur-xl" />
        </div>
      </div>
    </motion.div>
  );
}

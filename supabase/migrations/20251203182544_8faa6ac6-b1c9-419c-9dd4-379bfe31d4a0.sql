-- Create enum for user roles
CREATE TYPE public.app_role AS ENUM ('student', 'staff');

-- Create enum for attendance windows
CREATE TYPE public.attendance_window AS ENUM ('morning', 'afternoon');

-- Create enum for attendance status
CREATE TYPE public.attendance_status AS ENUM ('present', 'location_mismatch', 'face_mismatch', 'time_invalid');

-- Create profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  email TEXT NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Create user_roles table (separate for security)
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL DEFAULT 'student',
  UNIQUE (user_id, role)
);

-- Create student_profiles table
CREATE TABLE public.student_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  roll_no TEXT NOT NULL UNIQUE,
  ref_image_url TEXT,
  face_embedding JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Create attendance_config table
CREATE TABLE public.attendance_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  center_lat DOUBLE PRECISION NOT NULL DEFAULT 28.6139,
  center_lng DOUBLE PRECISION NOT NULL DEFAULT 77.2090,
  radius_meters INTEGER NOT NULL DEFAULT 50,
  similarity_threshold DOUBLE PRECISION NOT NULL DEFAULT 0.6,
  morning_start TIME NOT NULL DEFAULT '09:00:00',
  morning_end TIME NOT NULL DEFAULT '10:00:00',
  afternoon_start TIME NOT NULL DEFAULT '12:00:00',
  afternoon_end TIME NOT NULL DEFAULT '13:00:00',
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  updated_by UUID REFERENCES auth.users(id)
);

-- Create attendance table
CREATE TABLE public.attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES public.student_profiles(id) ON DELETE CASCADE NOT NULL,
  attendance_date DATE NOT NULL DEFAULT CURRENT_DATE,
  time_window public.attendance_window NOT NULL,
  marked_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  distance_meters DOUBLE PRECISION NOT NULL,
  similarity_score DOUBLE PRECISION NOT NULL,
  status public.attendance_status NOT NULL,
  selfie_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  UNIQUE (student_id, attendance_date, time_window)
);

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;

-- Security definer function to check user role
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Function to get user role
CREATE OR REPLACE FUNCTION public.get_user_role(_user_id UUID)
RETURNS public.app_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.user_roles WHERE user_id = _user_id LIMIT 1
$$;

-- RLS Policies for profiles
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Staff can view all profiles" ON public.profiles FOR SELECT USING (public.has_role(auth.uid(), 'staff'));

-- RLS Policies for user_roles
CREATE POLICY "Users can view own role" ON public.user_roles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Staff can view all roles" ON public.user_roles FOR SELECT USING (public.has_role(auth.uid(), 'staff'));
CREATE POLICY "Staff can manage roles" ON public.user_roles FOR ALL USING (public.has_role(auth.uid(), 'staff'));
CREATE POLICY "Users can insert own role" ON public.user_roles FOR INSERT WITH CHECK (auth.uid() = user_id);

-- RLS Policies for student_profiles
CREATE POLICY "Students can view own student profile" ON public.student_profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Students can update own student profile" ON public.student_profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Students can insert own student profile" ON public.student_profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Staff can view all student profiles" ON public.student_profiles FOR SELECT USING (public.has_role(auth.uid(), 'staff'));
CREATE POLICY "Staff can manage student profiles" ON public.student_profiles FOR ALL USING (public.has_role(auth.uid(), 'staff'));

-- RLS Policies for attendance_config
CREATE POLICY "Anyone authenticated can view config" ON public.attendance_config FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Staff can update config" ON public.attendance_config FOR UPDATE USING (public.has_role(auth.uid(), 'staff'));
CREATE POLICY "Staff can insert config" ON public.attendance_config FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'staff'));

-- RLS Policies for attendance
CREATE POLICY "Students can view own attendance" ON public.attendance FOR SELECT USING (student_id IN (SELECT id FROM public.student_profiles WHERE user_id = auth.uid()));
CREATE POLICY "Students can insert own attendance" ON public.attendance FOR INSERT WITH CHECK (student_id IN (SELECT id FROM public.student_profiles WHERE user_id = auth.uid()));
CREATE POLICY "Staff can view all attendance" ON public.attendance FOR SELECT USING (public.has_role(auth.uid(), 'staff'));
CREATE POLICY "Staff can manage attendance" ON public.attendance FOR ALL USING (public.has_role(auth.uid(), 'staff'));

-- Function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name'),
    NEW.raw_user_meta_data ->> 'avatar_url'
  );
  RETURN NEW;
END;
$$;

-- Trigger for new user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Triggers for updated_at
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_student_profiles_updated_at BEFORE UPDATE ON public.student_profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_attendance_config_updated_at BEFORE UPDATE ON public.attendance_config FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default config
INSERT INTO public.attendance_config (id) VALUES (gen_random_uuid());

-- Create storage bucket for images
INSERT INTO storage.buckets (id, name, public) VALUES ('attendance-images', 'attendance-images', true);

-- Storage policies
CREATE POLICY "Authenticated users can upload images" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'attendance-images' AND auth.uid() IS NOT NULL);
CREATE POLICY "Anyone can view images" ON storage.objects FOR SELECT USING (bucket_id = 'attendance-images');
CREATE POLICY "Users can update own images" ON storage.objects FOR UPDATE USING (bucket_id = 'attendance-images' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can delete own images" ON storage.objects FOR DELETE USING (bucket_id = 'attendance-images' AND auth.uid()::text = (storage.foldername(name))[1]);
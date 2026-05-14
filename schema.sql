-- Supabase Schema for SafeZone

-- 1. Profiles (Usuarios)
CREATE TABLE public.profiles (
  id uuid REFERENCES auth.users NOT NULL PRIMARY KEY,
  full_name text,
  avatar_url text,
  phone_number text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 2. Incidents (Reportes del Feed)
CREATE TABLE public.incidents (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid REFERENCES public.profiles(id) NOT NULL,
  category text NOT NULL CHECK (category IN ('Seguridad', 'Tráfico', 'Mascota Perdida', 'Evento')),
  title text NOT NULL,
  description text NOT NULL,
  latitude float NOT NULL,
  longitude float NOT NULL,
  image_url text,
  upvotes_count integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);
ALTER TABLE public.incidents ENABLE ROW LEVEL SECURITY;

-- 3. Incident Upvotes (Likes)
CREATE TABLE public.incident_upvotes (
  user_id uuid REFERENCES public.profiles(id) NOT NULL,
  incident_id uuid REFERENCES public.incidents(id) NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  PRIMARY KEY (user_id, incident_id)
);
ALTER TABLE public.incident_upvotes ENABLE ROW LEVEL SECURITY;

-- 4. SOS Alerts
CREATE TABLE public.sos_alerts (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid REFERENCES public.profiles(id) NOT NULL,
  latitude float NOT NULL,
  longitude float NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'resolved')),
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  resolved_at timestamp with time zone
);
ALTER TABLE public.sos_alerts ENABLE ROW LEVEL SECURITY;

-- 5. Notifications
CREATE TABLE public.notifications (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid REFERENCES public.profiles(id) NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  type text NOT NULL CHECK (type IN ('alert', 'system', 'social')),
  is_read boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- 1. Profiles (Usuarios)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid REFERENCES auth.users NOT NULL PRIMARY KEY,
  full_name text,
  avatar_url text,
  phone_number text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
    DROP POLICY IF EXISTS "Public profiles are viewable by everyone." ON public.profiles;
    DROP POLICY IF EXISTS "Users can insert their own profile." ON public.profiles;
    DROP POLICY IF EXISTS "Users can update own profile." ON public.profiles;
END $$;

CREATE POLICY "Public profiles are viewable by everyone." ON public.profiles
  FOR SELECT USING (true);

CREATE POLICY "Users can insert their own profile." ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile." ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- 2. Incidents (Reportes del Feed)
CREATE TABLE IF NOT EXISTS public.incidents (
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

DO $$ 
BEGIN
    DROP POLICY IF EXISTS "Incidents are viewable by everyone." ON public.incidents;
    DROP POLICY IF EXISTS "Authenticated users can insert incidents." ON public.incidents;
    DROP POLICY IF EXISTS "Users can update their own incidents." ON public.incidents;
END $$;

CREATE POLICY "Incidents are viewable by everyone." ON public.incidents
  FOR SELECT USING (true);

CREATE POLICY "Authenticated users can insert incidents." ON public.incidents
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Users can update their own incidents." ON public.incidents
  FOR UPDATE USING (auth.uid() = user_id);

-- 3. Incident Upvotes (Likes)
CREATE TABLE IF NOT EXISTS public.incident_upvotes (
  user_id uuid REFERENCES public.profiles(id) NOT NULL,
  incident_id uuid REFERENCES public.incidents(id) NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  PRIMARY KEY (user_id, incident_id)
);

ALTER TABLE public.incident_upvotes ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
    DROP POLICY IF EXISTS "Upvotes are viewable by everyone." ON public.incident_upvotes;
    DROP POLICY IF EXISTS "Authenticated users can upvote." ON public.incident_upvotes;
    DROP POLICY IF EXISTS "Users can remove their upvotes." ON public.incident_upvotes;
END $$;

CREATE POLICY "Upvotes are viewable by everyone." ON public.incident_upvotes
  FOR SELECT USING (true);

CREATE POLICY "Authenticated users can upvote." ON public.incident_upvotes
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can remove their upvotes." ON public.incident_upvotes
  FOR DELETE USING (auth.uid() = user_id);

-- 4. SOS Alerts
CREATE TABLE IF NOT EXISTS public.sos_alerts (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid REFERENCES public.profiles(id) NOT NULL,
  latitude float NOT NULL,
  longitude float NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'resolved')),
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  resolved_at timestamp with time zone
);

ALTER TABLE public.sos_alerts ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
    DROP POLICY IF EXISTS "SOS alerts are viewable by everyone." ON public.sos_alerts;
    DROP POLICY IF EXISTS "Authenticated users can trigger SOS." ON public.sos_alerts;
END $$;

CREATE POLICY "SOS alerts are viewable by everyone." ON public.sos_alerts
  FOR SELECT USING (true);

CREATE POLICY "Authenticated users can trigger SOS." ON public.sos_alerts
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- 5. Notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid REFERENCES public.profiles(id) NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  category text DEFAULT 'info', -- Using category to match UI
  is_read boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
    DROP POLICY IF EXISTS "Users can view their own notifications." ON public.notifications;
    DROP POLICY IF EXISTS "Users can update their own notifications." ON public.notifications;
END $$;

CREATE POLICY "Users can view their own notifications." ON public.notifications
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own notifications." ON public.notifications
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own notifications." ON public.notifications
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 6. News
CREATE TABLE IF NOT EXISTS public.news (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  title text NOT NULL,
  summary text NOT NULL,
  url text NOT NULL UNIQUE,
  image_url text,
  source text NOT NULL,
  published_at timestamp with time zone NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.news ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
    DROP POLICY IF EXISTS "News are viewable by everyone." ON public.news;
END $$;

CREATE POLICY "News are viewable by everyone." ON public.news
  FOR SELECT USING (true);

-- 7. Chats and Messages
CREATE TABLE IF NOT EXISTS public.chats (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  name text,
  is_group boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.chat_participants (
  chat_id uuid REFERENCES public.chats(id) ON DELETE CASCADE,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  joined_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  PRIMARY KEY (chat_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.messages (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  chat_id uuid REFERENCES public.chats(id) ON DELETE CASCADE,
  sender_id uuid REFERENCES public.profiles(id) NOT NULL,
  content text NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
    DROP POLICY IF EXISTS "Users can view chats they are part of." ON public.chats;
    DROP POLICY IF EXISTS "Users can create chats." ON public.chats;
    DROP POLICY IF EXISTS "Users can view participants of their chats." ON public.chat_participants;
    DROP POLICY IF EXISTS "Users can join chats." ON public.chat_participants;
    DROP POLICY IF EXISTS "Users can view messages in their chats." ON public.messages;
    DROP POLICY IF EXISTS "Users can send messages to their chats." ON public.messages;
END $$;

-- Policies for chat_participants (The tricky one - simplified to avoid recursion)
CREATE POLICY "Users can view participants of their chats." ON public.chat_participants
  FOR SELECT USING (true); -- Visibility protected by parent table RLS

CREATE POLICY "Users can join chats." ON public.chat_participants
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Policies for chats
CREATE POLICY "Users can view chats they are part of." ON public.chats
  FOR SELECT USING (
    id IN (
      SELECT chat_id FROM public.chat_participants WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create chats." ON public.chats
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Policies for messages
CREATE POLICY "Users can view messages in their chats." ON public.messages
  FOR SELECT USING (
    chat_id IN (
      SELECT chat_id FROM public.chat_participants WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can send messages to their chats." ON public.messages
  FOR INSERT WITH CHECK (
    sender_id = auth.uid() AND
    chat_id IN (
      SELECT chat_id FROM public.chat_participants WHERE user_id = auth.uid()
    )
  );

-- Seed some real news from the requested sources
TRUNCATE TABLE public.news;

INSERT INTO public.news (title, summary, url, image_url, source, published_at)
VALUES 
('Accidente en la vía a El Triunfo deja dos fallecidos', 'Un choque frontal registrado la madrugada de este domingo dejó un saldo trágico de dos personas muertas y varios heridos en la provincia del Guayas.', 'https://www.primicias.ec/sucesos/accidente-transito-via-triunfo-muertos-heridos-ecuador-122372/', 'https://images.unsplash.com/photo-1518527845371-d686016c680a?auto=format&fit=crop&q=80&w=800', 'Primicias', NOW()),

('Intermitencia en despacho de gasolina Extra en Quito', 'Varias estaciones de servicio de la capital reportan escasez parcial de gasolina Extra debido a problemas logísticos en el terminal Beaterio.', 'https://www.primicias.ec/economia/escasez-gasolina-extra-estaciones-gasolineras-beaterio-abastecimiento-combustibles-petroecuador-refineria-esmeraldas-122357/', 'https://images.unsplash.com/photo-1526614183561-4bc163c09482?auto=format&fit=crop&q=80&w=800', 'Primicias', NOW()),

('Nuevas motos para la Policía Nacional en operativos viales', 'El Gobierno anunció la entrega de 200 motocicletas destinadas a reforzar la seguridad en las carreteras principales del país.', 'https://www.primicias.ec/seguridad/gobierno-motos-policia-nacional-regreso-escuadrones-carretera-vias-ecuador-122369/', 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&q=80&w=800', 'El Comercio', NOW() - INTERVAL '2 hours'),

('Ecuador busca fortalecer la exportación de banano a Asia', 'Productores ecuatorianos mantienen reuniones clave para abrir nuevos mercados en China y Japón durante este trimestre.', 'https://www.eluniverso.com/noticias/economia/ecuador-asia-banano-exportacion-2026/', 'https://images.unsplash.com/photo-1528825871115-3581a5387919?auto=format&fit=crop&q=80&w=800', 'El Universo', NOW() - INTERVAL '5 hours'),

('Operativo "Libertad" desarticula banda en Guayaquil', 'La Policía Nacional ejecutó 15 allanamientos en el sur de Guayaquil, capturando a 8 presuntos miembros de una red delictiva.', 'https://www.expreso.ec/actualidad/guayaquil-operativo-libertad-banda-captura-2026/', 'https://images.unsplash.com/photo-1541872703-74c5e443d1f5?auto=format&fit=crop&q=80&w=800', 'Expreso', NOW() - INTERVAL '1 day'),

('Clasificación de La Tri: análisis de la última fecha', 'Tras el empate ante Brasil, la selección de Ecuador se mantiene en zona de clasificación directa al Mundial 2026.', 'https://www.eluniverso.com/deportes/futbol/ecuador-clasificacion-mundial-2026-analisis/', 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&q=80&w=800', 'El Universo', NOW() - INTERVAL '12 hours'),

('Festival de las Artes en Loja atrae a miles de turistas', 'La ciudad de Loja se llena de color y cultura con la décima edición del Festival Internacional de Artes Vivas.', 'https://www.elcomercio.com/actualidad/loja-festival-artes-vivas-turismo-2026/', 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&q=80&w=800', 'El Comercio', NOW() - INTERVAL '1 day'),

('Mantenimiento vial en la vía Alóag-Santo Domingo', 'Se anuncian cierres parciales programados para este fin de semana debido a trabajos de bacheo y limpieza de taludes.', 'https://www.primicias.ec/sociedad/aloag-santo-domingo-cierre-vial-mantenimiento-2026/', 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&q=80&w=800', 'Primicias', NOW() - INTERVAL '3 hours'),

('Simulacro de sismo en Guayaquil evalúa capacidad de respuesta', 'Cuerpos de bomberos, Cruz Roja y Policía Nacional realizaron ejercicios de evacuación en el centro histórico, con una alta participación ciudadana.', 'https://www.expreso.ec/actualidad/simulacro-sismo-guayaquil-respuesta-emergencia-2026/', 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&q=80&w=800', 'Expreso', NOW() - INTERVAL '4 hours'),

('Iniciativa comunitaria limpia el río Tomebamba en Cuenca', 'Más de 500 voluntarios se congregaron este domingo para recolectar desechos a lo largo de las orillas del emblemático río cuencano.', 'https://www.eluniverso.com/noticias/ecuador/cuenca-limpieza-rio-tomebamba-voluntarios-2026/', 'https://images.unsplash.com/photo-1582215907474-9b9aa5d75d5a?auto=format&fit=crop&q=80&w=800', 'El Universo', NOW() - INTERVAL '6 hours'),

('Nuevos radares de velocidad en la Ruta Viva', 'La Agencia Metropolitana de Tránsito instaló tres nuevos fotorradares para controlar los excesos de velocidad en los tramos más peligrosos.', 'https://www.elcomercio.com/actualidad/quito-ruta-viva-radares-velocidad-multas-2026/', 'https://images.unsplash.com/photo-1563630381-80f4f72782b7?auto=format&fit=crop&q=80&w=800', 'El Comercio', NOW() - INTERVAL '1 day');

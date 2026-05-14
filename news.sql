-- Supabase Schema for News Table

CREATE TABLE public.news (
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

-- Allow anyone to read news
CREATE POLICY "News are viewable by everyone." 
ON public.news FOR SELECT 
USING (true);

-- Note: In a production environment, only the service_role (Edge Function) 
-- should be able to insert or update news. We don't create insert policies for public/anon.

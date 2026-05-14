-- 1. News Upvotes (Likes)
CREATE TABLE IF NOT EXISTS public.news_upvotes (
  user_id uuid REFERENCES public.profiles(id) NOT NULL,
  news_id uuid REFERENCES public.news(id) NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  PRIMARY KEY (user_id, news_id)
);

ALTER TABLE public.news_upvotes ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
    DROP POLICY IF EXISTS "News upvotes are viewable by everyone." ON public.news_upvotes;
    DROP POLICY IF EXISTS "Authenticated users can like news." ON public.news_upvotes;
    DROP POLICY IF EXISTS "Users can remove their news likes." ON public.news_upvotes;
END $$;

CREATE POLICY "News upvotes are viewable by everyone." ON public.news_upvotes FOR SELECT USING (true);
CREATE POLICY "Authenticated users can like news." ON public.news_upvotes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can remove their news likes." ON public.news_upvotes FOR DELETE USING (auth.uid() = user_id);

-- 2. News Comments
CREATE TABLE IF NOT EXISTS public.news_comments (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid REFERENCES public.profiles(id) NOT NULL,
  news_id uuid REFERENCES public.news(id) NOT NULL,
  content text NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.news_comments ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
    DROP POLICY IF EXISTS "News comments are viewable by everyone." ON public.news_comments;
    DROP POLICY IF EXISTS "Authenticated users can comment on news." ON public.news_comments;
END $$;

CREATE POLICY "News comments are viewable by everyone." ON public.news_comments FOR SELECT USING (true);
CREATE POLICY "Authenticated users can comment on news." ON public.news_comments FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 3. Incident Comments
CREATE TABLE IF NOT EXISTS public.incident_comments (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id uuid REFERENCES public.profiles(id) NOT NULL,
  incident_id uuid REFERENCES public.incidents(id) NOT NULL,
  content text NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.incident_comments ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
    DROP POLICY IF EXISTS "Incident comments are viewable by everyone." ON public.incident_comments;
    DROP POLICY IF EXISTS "Authenticated users can comment on incidents." ON public.incident_comments;
END $$;

CREATE POLICY "Incident comments are viewable by everyone." ON public.incident_comments FOR SELECT USING (true);
CREATE POLICY "Authenticated users can comment on incidents." ON public.incident_comments FOR INSERT WITH CHECK (auth.uid() = user_id);

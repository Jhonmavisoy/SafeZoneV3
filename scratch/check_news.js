import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://mhcwprrorbfzrheurqfe.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1oY3dwcnJvcmJmenJoZXVycWZlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgzMzU2NjQsImV4cCI6MjA5MzkxMTY2NH0.GwngyBHCAhhUkLI9UakhN1BMc5idmF3lLd44TOSEm2E';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function checkNews() {
  const { data, error } = await supabase.from('news').select('title, image_url').limit(10);
  if (error) console.error(error);
  else console.log(JSON.stringify(data, null, 2));
}

checkNews();

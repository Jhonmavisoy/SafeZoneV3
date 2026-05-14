import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://mhcwprrorbfzrheurqfe.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1oY3dwcnJvcmJmenJoZXVycWZlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgzMzU2NjQsImV4cCI6MjA5MzkxMTY2NH0.GwngyBHCAhhUkLI9UakhN1BMc5idmF3lLd44TOSEm2E';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function updateNewsImages() {
  console.log('Fetching news items from Supabase...');
  const { data: newsItems, error } = await supabase
    .from('news')
    .select('id, url, title')
    .limit(10);

  if (error) {
    console.error('Error fetching news:', error);
    return;
  }

  for (const item of newsItems) {
    console.log(`Processing: ${item.title}`);
    try {
      const response = await fetch(item.url);
      const html = await response.text();
      
      const ogImageMatch = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ||
                           html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
      
      const imageUrl = ogImageMatch ? ogImageMatch[1] : null;

      if (imageUrl) {
        console.log(`Found image: ${imageUrl}`);
        const { error: updateError } = await supabase
          .from('news')
          .update({ image_url: imageUrl })
          .eq('id', item.id);
        
        if (updateError) console.error(`Error updating ${item.id}:`, updateError);
        else console.log(`Successfully updated: ${item.title}`);
      } else {
        console.log(`No image found for: ${item.title}`);
      }
    } catch (err) {
      console.error(`Failed to fetch ${item.url}:`, err.message);
    }
  }
}

updateNewsImages();

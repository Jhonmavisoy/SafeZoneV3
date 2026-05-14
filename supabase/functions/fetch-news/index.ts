// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"


const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // 1. Setup Supabase Client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // 2. Fetch News from public RSS sources
    const sources = [
      { name: "El Universo", url: "https://www.eluniverso.com/arc/outboundfeeds/rss/categoria/noticias/" },
      { name: "Primicias", url: "https://www.primicias.ec/rss/sucesos.xml" }
    ]
    
    let allNewsItems = []

    for (const source of sources) {
      const apiUrl = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(source.url)}`
      const response = await fetch(apiUrl)
      const data = await response.json()

      if (data.status === 'ok') {
        const items = await Promise.all(data.items.slice(0, 5).map(async (item: any) => {
          let imageUrl = item.enclosure?.link || item.thumbnail || null;
          
          // If no image in RSS, try to scrape it from the article page
          if (!imageUrl) {
            try {
              const pageRes = await fetch(item.link);
              const html = await pageRes.text();
              const ogImageMatch = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ||
                                   html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
              if (ogImageMatch) imageUrl = ogImageMatch[1];
            } catch (e) {
              console.error(`Scraping failed for ${item.link}:`, e.message);
            }
          }

          return {
            title: item.title,
            summary: item.description.replace(/<[^>]*>?/gm, '').substring(0, 200) + "...",
            url: item.link,
            image_url: imageUrl,
            source: source.name,
            published_at: new Date(item.pubDate).toISOString(),
          }
        }))
        allNewsItems.push(...items)
      }
    }

    // 4. Upsert into Supabase
    const { error } = await supabaseClient
      .from('news')
      .upsert(allNewsItems, { onConflict: 'url' })

    if (error) throw error

    return new Response(
      JSON.stringify({ message: "News updated successfully", count: allNewsItems.length }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error: any) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})


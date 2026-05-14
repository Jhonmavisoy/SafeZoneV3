import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://mhcwprrorbfzrheurqfe.supabase.co'
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1oY3dwcnJvcmJmenJoZXVycWZlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgzMzU2NjQsImV4cCI6MjA5MzkxMTY2NH0.GwngyBHCAhhUkLI9UakhN1BMc5idmF3lLd44TOSEm2E'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

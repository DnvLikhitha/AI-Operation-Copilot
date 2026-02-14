import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://mgzjvylukysosltlufbs.supabase.co'
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1nemp2eWx1a3lzb3NsdGx1ZmJzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEwNTgxODIsImV4cCI6MjA4NjYzNDE4Mn0.mZJJoOzv0SjlTcNMvP0vDQrJgVJfOAEvEE88SotnnCw'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

import { createClient } from '@supabase/supabase-js';

// The env var may include the /rest/v1/ path — strip it to get the base project URL.
const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/rest\/v1\/?$/, '');
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Null when not configured; callers check for it and show an error instead of crashing the page.
export const supabase = supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;

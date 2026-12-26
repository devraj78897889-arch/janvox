import { createClient } from '@supabase/supabase-js';

// Supabase publishable keys are designed for browser use.
// Never put a service_role or secret key in this file.
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const configured = Boolean(url && key && url.startsWith('https://'));
export const supabase = configured ? createClient(url!, key!) : null;

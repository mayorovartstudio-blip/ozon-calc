import { createClient } from '@supabase/supabase-js';

// ⚠️ ЗАМЕНИ ЭТИ ЗНАЧЕНИЯ НА СВОИ!
const SUPABASE_URL = 'https://cczjcohhhhvofbpfwirbp.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_u7wSue354vv64H5bmgwFOA_jZZaQwmY';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
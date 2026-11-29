import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://zhycqeiysojsxjehrwzq.supabase.co'
const supabaseAnonKey = 'sb_publishable_rZciRY4sTgpo3CzL-TscPg_VYQJ5_TJ'

export const supabase = createClient(
  supabaseUrl,
  supabaseAnonKey,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
)
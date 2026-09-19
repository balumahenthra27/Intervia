const SUPABASE_URL =
    "https://iowghwzrmdqzrepvuxeg.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
    "sb_publishable_5LCCnwnG6hT4bJLzxtMaeQ_yFHz_hgk";

const supabaseClient =
    window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_PUBLISHABLE_KEY,
        {
            auth: {
                persistSession: true,
                autoRefreshToken: true,
                detectSessionInUrl: true,
                storage: window.localStorage
            }
        }
    );
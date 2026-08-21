// ============================================================
// CONFIGURAÇÃO DO SUPABASE
// ============================================================
const SUPABASE_URL = 'https://aqgkgatbvaesbbirhtja.supabase.co';
const SUPABASE_KEY = 'sb_publishable_rHPFibRbrHF414o2zewqww_h4-BiU2U';

const { createClient } = supabase;
const db = createClient(SUPABASE_URL, SUPABASE_KEY);

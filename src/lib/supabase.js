import { createClient } from '@supabase/supabase-js'

// Во фронтенде — только публичные URL и anon/publishable ключ (SPEC.md §7).
// Доступ ограничивается RLS: anon читает только активные товары.
const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Без переменных окружения сайт работает на демо-данных (src/data/products.js).
export const supabase = url && anonKey
  ? createClient(url, anonKey, { auth: { persistSession: false } })
  : null

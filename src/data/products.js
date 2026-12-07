// Демо-товары в формате таблицы `products` (SPEC.md, раздел 8).
// Используются, пока не заданы VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY.
import { supabase } from '../lib/supabase'

const u = (id, w = 900) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=75`

const raw = [
  {
    title: 'Футболка Basic Oversize',
    description: 'Щільна бавовна 220 г/м², вільний крій, спущене плече. Базова річ на кожен день.',
    price: 650, discount_price: 520, sizes: ['S', 'M', 'L', 'XL'], category: 'tshirts',
    photos: ['photo-1521572163474-6864f9cf17ab', 'photo-1503341504253-dff4815485f1'],
  },
  {
    title: 'Куртка шкіряна Biker',
    description: 'Екошкіра преміум-якості, металева фурнітура, підкладка з віскози.',
    price: 2500, discount_price: null, sizes: ['S', 'M', 'L'], category: 'jackets',
    photos: ['photo-1551028719-00167b16eac5', 'photo-1591047139829-d91aecb6caea'],
  },
  {
    title: 'Джинси Straight Fit',
    description: 'Класичні прямі джинси з високою посадкою. 100% бавовна.',
    price: 1450, discount_price: 1190, sizes: ['XS', 'S', 'M', 'L'], category: 'pants',
    photos: ['photo-1542272604-787c3835535d', 'photo-1624378439575-d8705ad7ae80'],
  },
  {
    title: 'Шорти денім Relaxed',
    description: 'Легкі джинсові шорти з необробленим краєм. Ідеальні для літа.',
    price: 890, discount_price: null, sizes: ['S', 'M', 'L', 'XL'], category: 'shorts',
    photos: ['photo-1591195853828-11db59a44f6b'],
  },
  {
    title: 'Шапка-біні Rib Knit',
    description: "М'яка в'язана шапка в рубчик. Тепла та не колеться.",
    price: 420, discount_price: null, sizes: ['One size'], category: 'hats',
    photos: ['photo-1576871337622-98d48d1cf531'],
  },
  {
    title: 'Лонгслів Essential',
    description: 'Лонгслів з довгим рукавом, щільний трикотаж, круглий виріз.',
    price: 790, discount_price: 690, sizes: ['XS', 'S', 'M', 'L', 'XL'], category: 'longsleeves',
    photos: ['photo-1618354691373-d851c5c3a990', 'photo-1620799140408-edc6dcb6d633'],
  },
  {
    title: 'Бомбер Classic',
    description: 'Легкий бомбер на демісезон. Трикотажні манжети, кишені на блискавці.',
    price: 1990, discount_price: null, sizes: ['M', 'L', 'XL', 'XXL'], category: 'jackets',
    photos: ['photo-1591047139829-d91aecb6caea', 'photo-1551028719-00167b16eac5'],
  },
  {
    title: 'Футболка Graphic Print',
    description: 'Футболка з принтом, класичний крій, 100% бавовна.',
    price: 590, discount_price: null, sizes: ['S', 'M', 'L'], category: 'tshirts',
    photos: ['photo-1503341504253-dff4815485f1', 'photo-1521572163474-6864f9cf17ab'],
  },
  {
    title: 'Штани карго Utility',
    description: 'Широкі штани карго з об’ємними кишенями. Щільний котон.',
    price: 1350, discount_price: 1150, sizes: ['S', 'M', 'L', 'XL'], category: 'pants',
    photos: ['photo-1624378439575-d8705ad7ae80', 'photo-1542272604-787c3835535d'],
  },
  {
    title: 'Кепка Logo Cap',
    description: 'Бейсболка з вишитим логотипом та регульованою застібкою.',
    price: 480, discount_price: 390, sizes: ['One size'], category: 'hats',
    photos: ['photo-1588850561407-ed78c282e89b'],
  },
  {
    title: 'Лонгслів Stripe',
    description: 'Лонгслів у смужку з бавовняного трикотажу. Вільна посадка.',
    price: 850, discount_price: null, sizes: ['S', 'M', 'L'], category: 'longsleeves',
    photos: ['photo-1620799140408-edc6dcb6d633', 'photo-1618354691373-d851c5c3a990'],
  },
  {
    title: 'Шорти спортивні Jogger',
    description: 'Трикотажні шорти на резинці з кулісою. Зручні для дому та спорту.',
    price: 690, discount_price: 590, sizes: ['M', 'L', 'XL'], category: 'shorts',
    photos: ['photo-1591195853828-11db59a44f6b'],
  },
]

export const PRODUCTS = raw.map((p, i) => ({
  id: `demo-${String(i + 1).padStart(2, '0')}`,
  title: p.title,
  description: p.description,
  price: p.price,
  discount_price: p.discount_price,
  sizes: p.sizes,
  category: p.category,
  main_image_url: u(p.photos[0]),
  gallery_urls: p.photos.map((id) => u(id)),
  is_active: true,
  created_at: new Date(Date.now() - i * 86400000).toISOString(),
}))

const COLUMNS = 'id, title, description, price, discount_price, sizes, category, main_image_url, gallery_urls, is_active, created_at'

// Каталог: только активные товары, новые сверху (SPEC.md §4.1).
// Если Supabase не настроен (нет VITE_SUPABASE_*), отдаём демо-товары.
export async function fetchProducts() {
  if (!supabase) {
    return PRODUCTS.filter((p) => p.is_active).sort((a, b) => b.created_at.localeCompare(a.created_at))
  }
  const { data, error } = await supabase
    .from('products')
    .select(COLUMNS)
    .eq('is_active', true)
    .order('created_at', { ascending: false })
  if (error) throw error
  // numeric может прийти строкой — приводим к числам
  return data.map((p) => ({
    ...p,
    price: Number(p.price),
    discount_price: p.discount_price == null ? null : Number(p.discount_price),
    gallery_urls: p.gallery_urls?.length ? p.gallery_urls : [p.main_image_url],
  }))
}

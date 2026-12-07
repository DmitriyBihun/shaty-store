// ⚠️ ЗАГЛУШКИ: заменить на реальные данные заказчика (SPEC.md, раздел 13).
export const STORE = {
  name: 'Shaty.Store',
  slogan: 'Стиль великих брендів — з доставкою по всій Україні', // TODO: слоган заказчика
  phone: '+380 00 000 00 00', // TODO: телефон заказчика
  phoneHref: 'tel:+380000000000',
  instagram: 'https://instagram.com/shaty.store', // TODO: реальная ссылка
  instagramHandle: '@shaty.store',
  city: 'Київ', // TODO: город
  address: 'вул. Прикладна, 1', // TODO: адрес офлайн-магазина
  hours: 'Пн–Нд: 10:00–20:00', // TODO: график
  siteUrl: 'https://shaty-store.netlify.app', // TODO: финальный поддомен
  delivery: [
    // TODO: условия доставки/оплаты от заказчика
    'Доставка Новою Поштою по всій Україні — 1–3 дні.',
    'Оплата при отриманні (накладений платіж) або за домовленістю.',
    'Вартість доставки — за тарифами Нової Пошти.',
    'Обмін та повернення — протягом 14 днів.',
  ],
  heroImage:
    'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1600&q=80', // TODO: фото заказчика
}

export const CATEGORIES = [
  { id: 'pants', label: 'Штани', image: 'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=600&q=70' },
  { id: 'shorts', label: 'Шорти', image: 'https://images.unsplash.com/photo-1591195853828-11db59a44f6b?auto=format&fit=crop&w=600&q=70' },
  { id: 'jackets', label: 'Куртки', image: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=600&q=70' },
  { id: 'tshirts', label: 'Футболки', image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=600&q=70' },
  { id: 'hats', label: 'Шапки', image: 'https://images.unsplash.com/photo-1576871337622-98d48d1cf531?auto=format&fit=crop&w=600&q=70' },
  { id: 'longsleeves', label: 'Лонгсліви', image: 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=600&q=70' },
]

export const categoryLabel = (id) => CATEGORIES.find((c) => c.id === id)?.label ?? id

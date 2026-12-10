import heroImg1 from './assets/heroImg_1.jpg'
import heroImg2 from './assets/heroImg_2.jpg'
import heroImg3 from './assets/heroImg_3.jpg'

// Данные заказчика (SPEC.md, раздел 13). Поддомен — пока заглушка.
export const STORE = {
  name: 'Shaty.Store',
  slogan: 'Стиль великих брендів — з доставкою по всій Україні',
  phone: '+38 012 345 67 89',
  phoneHref: 'tel:+380123456789',
  instagram: 'https://instagram.com/illya.sergeevich',
  instagramHandle: '@illya.sergeevich',
  city: 'Житомир',
  address: 'вул. Михайлівська, 11',
  mapHref: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Житомир, вулиця Михайлівська, 11'),
  hours: 'Пн–Нд: 10:00–20:00 · Online 24/7',
  siteUrl: 'https://shaty-store.netlify.app', // TODO: финальный поддомен
  // Пункты блока «Доставка та оплата» (главная + аккордеон на странице товара).
  // Порядок важен: InfoPoster раскладывает их по сетке по позиции.
  delivery: [
    { title: 'Нова Пошта', text: 'Відправляємо щодня по всій Україні.' },
    { title: 'Оплата при отриманні', text: 'Накладений платіж — оплата у відділенні Нової Пошти.' },
    { title: 'Вартість доставки', text: 'За тарифами Нової Пошти.' },
    { title: 'Обмін', text: 'Є обмін — умови уточнюйте у менеджера.' },
  ],
  // Слайды hero на главной (01, 02, 03).
  // target — id секции на главной, к которой скроллит ссылка слайда.
  heroSlides: [
    { image: heroImg1, label: 'Shop Now', title: 'Нова колекція вже тут', target: 'catalog' },
    { image: heroImg2, label: 'Collection', title: 'Те, що в тренді зараз', target: 'collection' },
    { image: heroImg3, label: 'About Us', title: 'Стиль великих брендів для кожного', target: 'about' },
  ],
}

export const CATEGORIES = [
  { id: 'pants', label: 'Штани' },
  { id: 'shorts', label: 'Шорти' },
  { id: 'jackets', label: 'Куртки' },
  { id: 'tshirts', label: 'Футболки' },
  { id: 'hats', label: 'Шапки' },
  { id: 'longsleeves', label: 'Лонгсліви' },
]

export const categoryLabel = (id) => CATEGORIES.find((c) => c.id === id)?.label ?? id

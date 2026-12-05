// Демо-витрины магазинов одежды: типичный малый бизнес Казахстана, всё придумано. Совпадения с реальными магазинами случайны.
// Фото стоковые с Pexels (лицензия Pexels: бесплатно, в том числе для коммерции, без указания автора), цены ориентировочные.
// Витрины конкретных магазинов, которым мы показываем сервис, лежат в scripts/demo-shops/local-shops.ts (в git не попадает).
import type { DemoProduct, DemoShop } from "./data";

type Template = Omit<DemoProduct, "price"> & { price: number };

/** Заготовки товаров: каждая даёт карточку на двух языках с одним стоковым фото. */
const T: Record<string, Template> = {
  dressRed: { title: "Платье красное миди", category: "Платья", price: 18900, price_mode: "fixed", art: "dress", accent: "#b5495b", photo: "red-dress-on-hanger-19895956",
    description_ru: "Приталенный силуэт, мягкая ткань, длина до колена. Подходит и на каждый день, и на праздник.",
    description_kz: "Денеге жапсыра тігілген, жұмсақ мата, тізеге дейін. Күнделікті де, мерекеге де лайық." },
  dressSatin: { title: "Атласное платье", category: "Платья", price: 24500, price_mode: "fixed", art: "dress", accent: "#8a5a7a", photo: "satin-dress-on-a-hanger-under-the-lamps-11813835",
    description_ru: "Платье из атласа с лёгким блеском. Размеры 42–54, подскажем по параметрам.",
    description_kz: "Жылтырлығы бар атластан тігілген көйлек. Өлшемі 42–54, параметріңізге қарай айтамыз." },
  dressFloral: { title: "Платье в цветочный принт", category: "Платья", price: 16900, price_mode: "fixed", art: "dress", accent: "#c98a7a", photo: "elegant-vintage-floral-dress-hanging-in-closet-31683080",
    description_ru: "Лёгкое платье с мелким цветочным рисунком. Удобный крой, не мнётся.",
    description_kz: "Ұсақ гүлді жеңіл көйлек. Ыңғайлы пішім, мыжылмайды." },
  dressBlack: { title: "Чёрное платье-футляр", category: "Платья", price: 19900, price_mode: "fixed", art: "dress", accent: "#2d2a2e", photo: "dress-in-wardrobe-18984479",
    description_ru: "Классическое чёрное платье на любой случай: офис, ужин, праздник.",
    description_kz: "Кез келген жағдайға лайық классикалық қара көйлек: кеңсе, кешкі ас, мереке." },
  dressWhite: { title: "Белое платье с рукавом", category: "Платья", price: 17500, price_mode: "fixed", art: "dress", accent: "#e9e3da", photo: "close-up-photo-of-a-person-holding-a-black-hanger-8459362",
    description_ru: "Светлое платье с рукавом три четверти. Хорошо сочетается с жакетом.",
    description_kz: "Үштен төрт жеңді ашық түсті көйлек. Жакетпен жақсы үйлеседі." },
  dressPolka: { title: "Платье в горошек", category: "Платья", price: 18500, price_mode: "fixed", art: "dress", accent: "#3b3b4f", photo: "black-and-white-polka-dot-long-sleeved-dress-hung-on-wall-hook-1943846",
    description_ru: "Чёрное платье в белый горошек с длинным рукавом. Универсальная длина миди.",
    description_kz: "Ақ дақты қара көйлек, жеңі ұзын. Әмбебап миди ұзындығы." },
  dressEvening: { title: "Нарядное платье с пайетками", category: "Нарядные", price: 32900, price_mode: "fixed", art: "dress", accent: "#7a6a3a", photo: "various-dresses-hanging-on-coathangers-15893780",
    description_ru: "Вечерний вариант для праздника и торжества. Примерка в бутике по записи.",
    description_kz: "Мереке мен той үшін кешкі көйлек. Бутикте жазылып киіп көруге болады." },
  dressRack: { title: "Платье на каждый день", category: "Платья", price: 15900, price_mode: "fixed", art: "dress", accent: "#6a8a7a", photo: "dresses-hanging-on-a-clothing-rack-19733576",
    description_ru: "Свободный крой, комфортно в течение всего дня. В наличии несколько цветов.",
    description_kz: "Еркін пішім, күні бойы жайлы. Бірнеше түсі бар." },
  blazerBeige: { title: "Жакет бежевый", category: "Жакеты", price: 21900, price_mode: "fixed", art: "jacket", accent: "#c9b79c", photo: "white-blazer-hanging-on-black-metal-rack-7671167",
    description_ru: "Лёгкий жакет прямого кроя. Сочетается с платьями, брюками и джинсами.",
    description_kz: "Түзу пішімді жеңіл жакет. Көйлекпен, шалбармен және джинсімен үйлеседі." },
  blazerWhite: { title: "Жакет белый классический", category: "Жакеты", price: 23900, price_mode: "fixed", art: "jacket", accent: "#e6e0d6", photo: "elegant-white-suit-jacket-hanging-on-wooden-rack-30005364",
    description_ru: "Белый жакет для офиса и выходов. Плотная ткань, держит форму.",
    description_kz: "Кеңсе мен серуенге арналған ақ жакет. Тығыз мата, пішінін сақтайды." },
  blazerOrange: { title: "Пиджак яркий", category: "Жакеты", price: 22900, price_mode: "fixed", art: "jacket", accent: "#d9772e", photo: "orange-coat-3093408",
    description_ru: "Яркий пиджак, который оживит базовый образ.",
    description_kz: "Базалық киімді жандандыратын жарқын пиджак." },
  blazerRack: { title: "Жакет на подкладке", category: "Жакеты", price: 20900, price_mode: "fixed", art: "jacket", accent: "#6a6a72", photo: "blazer-and-empty-hangers-on-clothes-rack-13160289",
    description_ru: "Деловой жакет с подкладкой, подходит на межсезонье.",
    description_kz: "Астарлы іскерлік жакет, маусымаралыққа лайық." },
  sweater1: { title: "Свитер вязаный", category: "Трикотаж", price: 12900, price_mode: "fixed", art: "sweater", accent: "#cdb79e", photo: "stack-of-sweaters-13889763",
    description_ru: "Тёплый вязаный свитер нейтральных оттенков. Мягкий, не колется.",
    description_kz: "Бейтарап түсті жылы тоқыма жемпір. Жұмсақ, шаншымайды." },
  sweater2: { title: "Джемпер из мягкой пряжи", category: "Трикотаж", price: 13900, price_mode: "fixed", art: "sweater", accent: "#d8d0c4", photo: "stack-of-folded-sweaters-on-white-background-30569741",
    description_ru: "Джемпер на каждый день. Несколько цветов, размеры 42–56.",
    description_kz: "Күнделікті киетін жемпір. Бірнеше түсі, өлшемі 42–56." },
  sweater3: { title: "Кардиган тёплый", category: "Трикотаж", price: 15900, price_mode: "fixed", art: "sweater", accent: "#b69a7c", photo: "cozy-folded-sweaters-in-warm-autumn-colors-30263570",
    description_ru: "Кардиган в осенних тонах. Хорошо слоится под верхнюю одежду.",
    description_kz: "Күзгі түсті кардиган. Сырт киімнің астына жақсы киіледі." },
  sweater4: { title: "Свитер крупной вязки", category: "Трикотаж", price: 14900, price_mode: "fixed", art: "sweater", accent: "#8a6a4a", photo: "a-brown-knitted-sweaters-on-wooden-table-5602974",
    description_ru: "Свитер крупной вязки, коричневые тона. Плотный и тёплый.",
    description_kz: "Ірі тоқылған жемпір, қоңыр реңк. Тығыз әрі жылы." },
  sweater5: { title: "Набор тёплых свитеров", category: "Трикотаж", price: 13500, price_mode: "fixed", art: "sweater", accent: "#a88a6a", photo: "cozy-stack-of-winter-knit-sweaters-close-up-35210034",
    description_ru: "Зимние свитеры разных цветов. Цена за один свитер.",
    description_kz: "Әр түрлі түсті қысқы жемпірлер. Бағасы бір жемпірге." },
  jeans1: { title: "Джинсы прямые", category: "Джинсы", price: 14900, price_mode: "fixed", art: "jeans", accent: "#3b5b8a", photo: "a-stack-of-folded-denim-pants-4546763",
    description_ru: "Классические прямые джинсы, высокая посадка. Размеры от 42.",
    description_kz: "Классикалық түзу джинсы, биік бел. Өлшемі 42-ден бастап." },
  jeans2: { title: "Джинсы в нескольких оттенках", category: "Джинсы", price: 15900, price_mode: "fixed", art: "jeans", accent: "#4a6a96", photo: "stack-of-jeans-on-white-marble-surface-4210857",
    description_ru: "Одна модель в светлом, синем и тёмном оттенках. Выбирайте по настроению.",
    description_kz: "Бір үлгі ашық, көк және қою түсті. Көңіл-күйіңізге қарай таңдаңыз." },
  jeans3: { title: "Джинсы тёмно-синие", category: "Джинсы", price: 16500, price_mode: "fixed", art: "jeans", accent: "#243a5c", photo: "stack-of-blue-jeans-on-chair-4210850",
    description_ru: "Тёмные джинсы, плотный деним. Хорошо держат форму после стирки.",
    description_kz: "Қою джинсы, тығыз деним. Жуғаннан кейін пішінін сақтайды." },
  jacket: { title: "Куртка стёганая серая", category: "Верхняя одежда", price: 29900, price_mode: "fixed", art: "jacket", accent: "#7a7f88", photo: "close-up-photo-of-gray-jackets-7026778",
    description_ru: "Лёгкая стёганая куртка для межсезонья. Не сковывает движения.",
    description_kz: "Маусымаралыққа арналған жеңіл түймелі күрте. Қимылды шектемейді." },
  coats: { title: "Тёплые куртки на выбор", category: "Верхняя одежда", price: 34900, price_mode: "fixed", art: "jacket", accent: "#4a5a6a", photo: "jackets-hanging-on-hooks-21624612",
    description_ru: "Зимние куртки нескольких моделей. Размеры уточняйте в WhatsApp.",
    description_kz: "Қысқы күртелердің бірнеше үлгісі. Өлшемін WhatsApp-та нақтылаңыз." },
  kidSet: { title: "Комплект для мальчика: футболка и шорты", category: "Детская одежда", price: 6900, price_mode: "fixed", art: "kidsuit", accent: "#6b8fb5", photo: "stylish-clothes-for-boy-near-ball-of-thread-5693888",
    description_ru: "Хлопковый комплект на лето. Приятный к телу, легко стирается.",
    description_kz: "Жазғы мақта жиынтық. Денеге жағымды, оңай жуылады." },
  kidDress: { title: "Платье для малышки с туфельками", category: "Детская одежда", price: 7900, price_mode: "fixed", art: "kidsuit", accent: "#e08a9a", photo: "pink-baby-dress-and-shoes-set-for-girls-30791355",
    description_ru: "Нарядное платье и блестящие туфельки. Хороший подарок на праздник.",
    description_kz: "Әдемі көйлек пен жылтыр туфли. Мерекеге жақсы сыйлық." },
  kidBaby: { title: "Набор для малыша", category: "Детская одежда", price: 5500, price_mode: "fixed", art: "kidsuit", accent: "#f0b8c2", photo: "photo-of-baby-clothes-near-flowers-4858394",
    description_ru: "Боди и ползунки из мягкого хлопка. Подойдут для первых месяцев.",
    description_kz: "Жұмсақ мақтадан тігілген бодилер мен жорғалауыштар. Алғашқы айларға лайық." },
  kidBright: { title: "Яркая детская одежда", category: "Детская одежда", price: 8900, price_mode: "fixed", art: "kidsuit", accent: "#e0a34a", photo: "colorful-children-s-clothes-on-display-outdoors-40679108",
    description_ru: "Яркие вещи, которые нравятся детям. Размеры от 92 до 134.",
    description_kz: "Балаларға ұнайтын жарқын киімдер. Өлшемі 92-ден 134-ке дейін." },
  kidDresses: { title: "Нарядные детские платья", category: "Детская одежда", price: 9900, price_mode: "fixed", art: "kidsuit", accent: "#d98aa0", photo: "children-clothes-on-hangers-in-shop-15625985",
    description_ru: "Платья на праздник и в школу. Подберём размер по росту.",
    description_kz: "Мереке мен мектепке арналған көйлектер. Өлшемін бойына қарай таңдаймыз." },
};

export type Spec = {
  slug: string;
  name: string;
  city: string;
  address: string;
  hours: string;
  /** Одно предложение о магазине. */
  kind: string;
  bg: string;
  avatar: string;
  picks: (keyof typeof T)[];
  /** Витрина показывает сервис конкретному магазину: в описании будет пометка «так мог бы выглядеть каталог магазина …». */
  personal?: boolean;
};

const PAYMENT = "Kaspi-перевод или наличными в бутике";

export function shop(spec: Spec): DemoShop {
  return {
    slug: spec.slug,
    name: spec.name,
    city: spec.city,
    address: spec.address,
    hours: spec.hours,
    about: spec.personal
      ? `Демонстрационная витрина SÖRE: так мог бы выглядеть онлайн-каталог магазина «${spec.name}». ${spec.kind} Товары, цены и фото примерные.`
      : `${spec.kind} Товары, цены и фото примерные.`,
    lead_days: 0,
    payment: PAYMENT,
    delivery: "Самовывоз, доставка по городу и по Казахстану",
    bg: spec.bg,
    avatar: spec.avatar,
    products: spec.picks.map((key) => T[key]),
  };
}

/** Фото вешалок с одеждой для аватаров магазинов (Pexels). */
export const RACK = "clothes-hanging-on-a-clothing-rack-8386652";
export const RACK2 = "clothes-hanging-on-wooden-hangers-5531551";
export const RACK3 = "apparels-hanging-on-racks-in-a-boutique-5531746";
export const RACK4 = "a-variety-of-clothes-on-hangers-10689371";

export const CLOTHING_SHOPS: DemoShop[] = [
  shop({ slug: "demo-moda-sana", name: "Мода Сана", city: "Астана", address: "Самовывоз по договорённости", hours: "Ежедневно 10:00–20:00", bg: "#f2e4e1", avatar: RACK,
    kind: "Женская одежда на каждый день и на праздник.", picks: ["dressRed", "dressFloral", "dressWhite", "blazerBeige", "sweater1", "jeans1", "dressPolka", "sweater3"] }),
  shop({ slug: "demo-bazovyy", name: "Базовый гардероб", city: "Караганда", address: "Шоурум, по записи", hours: "Ежедневно 11:00–19:00", bg: "#ede6dc", avatar: RACK3,
    kind: "Трикотаж, джинсы и верхняя одежда в спокойных тонах.", picks: ["blazerWhite", "blazerRack", "sweater2", "sweater4", "jeans2", "jeans3", "jacket", "coats"] }),
  shop({ slug: "demo-balapan-kids", name: "Балапан Kids", city: "Алматы", address: "Доставка по городу", hours: "Ежедневно 9:00–21:00", bg: "#f2ead9", avatar: RACK4,
    kind: "Детская одежда для малышей и школьников.", picks: ["kidSet", "kidDress", "kidBaby", "kidBright", "kidDresses"] }),
];

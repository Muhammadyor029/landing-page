import aerodriftImg from '../assets/images/projects/aerodrift.png';
import strideImg from '../assets/images/projects/stride.png';
import hushlyImg from '../assets/images/projects/hushly.png';
import embersfoundryImg from '../assets/images/projects/embersfoundry.png';
import huquqolamiImg from '../assets/images/projects/huquqolami.png';
import vesnaImg from '../assets/images/projects/vesna.png';
import novaInformatikaImg from '../assets/images/projects/nova-informatika.png';
import nurImg from '../assets/images/projects/nur.png';
import paimonAcademyImg from '../assets/images/projects/paimon-academy.png';
import type { Language } from './i18n';

export type ProjectCategory =
  | 'All'
  | 'WebGL / Interactive'
  | 'Full-Stack'
  | 'Design Systems';

export type LocalizedText = Record<Language, string>;

export interface PortfolioProject {
  id: string;
  indexLabel: string;
  title: LocalizedText;
  category: Exclude<ProjectCategory, 'All'>;
  year: LocalizedText;
  description: LocalizedText;
  architectureNote: LocalizedText;
  stack: readonly string[];
  image: string;
  imageAlt: LocalizedText;
  moodHex: string;
  /** Optional live project URL (https://...). */
  liveUrl: string | null;
  /** Optional GitHub repository URL (https://github.com/...). */
  githubUrl: string | null;
}

export interface ContactChannel {
  id: 'email' | 'github' | 'linkedin' | 'telegram' | 'other';
  handle: string;
  url: string | null;
}

export const HERO_PROFILE = {
  brandName: 'RAKHMANALIYEV PORTFOLIO',
} as const;

export const PROJECT_CATEGORIES: readonly ProjectCategory[] = [
  'All',
  'WebGL / Interactive',
  'Full-Stack',
  'Design Systems',
];

const Y = {
  uz: '2026',
  kaa: '2026',
  en: '2026',
  ru: '2026',
  tr: '2026',
  ja: '2026',
  fa: '2026',
} as const;

/**
 * Portfolio archive entries.
 */
export const PORTFOLIO_PROJECTS: readonly PortfolioProject[] = [
  {
    id: 'aerodrift',
    indexLabel: '01',
    title: {
      uz: 'Aero Drift — Sneakers',
      kaa: 'Aero Drift — Sneakers',
      en: 'Aero Drift — Sneakers',
      ru: 'Aero Drift — Sneakers',
      tr: 'Aero Drift — Sneakers',
      ja: 'Aero Drift — Sneakers',
      fa: 'Aero Drift — Sneakers',
    },
    category: 'WebGL / Interactive',
    year: Y,
    description: {
      uz: "Krossovkalar brendi uchun mahsulot taqdimoti va katalog ko'rinishidagi landing sahifa.",
      kaa: "Krossovkalar brendi ushin onim taqdimoti ham katalog korinisindegi landing bet.",
      en: 'A product landing page for a sneaker brand, combining presentation and catalog layout.',
      ru: 'Лендинг для бренда кроссовок с презентацией продукта и каталогом.',
      tr: 'Bir spor ayakkabı markası için ürün sunumu ve katalog düzenine sahip açılış sayfası.',
      ja: 'スニーカーブランドのための、商品紹介とカタログ構成を備えたランディングページ。',
      fa: 'صفحه فرود برای یک برند کفش ورزشی با معرفی محصول و چینش کاتالوگ.',
    },
    architectureNote: {
      uz: "Mahsulot kartalari, vizual hero blok va harakatli interfeys elementlari.",
      kaa: "Onim kartalari, vizual hero blok ham qozgaliwshi interfeys elementleri.",
      en: 'Product cards, a visual hero block, and animated interface elements.',
      ru: 'Карточки товаров, визуальный hero-блок и анимированные элементы интерфейса.',
      tr: 'Ürün kartları, görsel hero bloğu ve animasyonlu arayüz öğeleri.',
      ja: '商品カード、ビジュアルヒーローブロック、アニメーション付きUI要素で構成。',
      fa: 'کارت‌های محصول، بلوک هیرو تصویری و المان‌های متحرک رابط کاربری.',
    },
    stack: ['React', 'TypeScript', 'Vite', 'CSS'],
    image: aerodriftImg,
    imageAlt: {
      uz: 'Aero Drift krossovkalar sayti skrinshoti',
      kaa: 'Aero Drift krossovkalar sayti skrinshoti',
      en: 'Screenshot of the Aero Drift sneakers website',
      ru: 'Скриншот сайта кроссовок Aero Drift',
      tr: 'Aero Drift spor ayakkabı sitesinin ekran görüntüsü',
      ja: 'Aero Drift スニーカーサイトのスクリーンショット',
      fa: 'نماگرفت وب‌سایت کفش Aero Drift',
    },
    moodHex: '#8a8f98',
    liveUrl: 'https://brat1shka.netlify.app',
    githubUrl: null,
  },
  {
    id: 'stride',
    indexLabel: '02',
    title: {
      uz: 'Stride — Protein Bars',
      kaa: 'Stride — Protein Bars',
      en: 'Stride — Protein Bars',
      ru: 'Stride — Protein Bars',
      tr: 'Stride — Protein Bars',
      ja: 'Stride — Protein Bars',
      fa: 'Stride — Protein Bars',
    },
    category: 'Design Systems',
    year: Y,
    description: {
      uz: "O'simlik oqsilli batonchiklar brendi uchun mahsulot sahifasi va taqdimot landing.",
      kaa: "Osimlik aqilli batonchiklar brendi ushin onim beti ham taqdimot landing.",
      en: 'A product presentation landing page for a plant-protein snack brand.',
      ru: 'Лендинг-презентация продукта для бренда батончиков с растительным белком.',
      tr: 'Bitkisel protein bar markası için ürün tanıtım açılış sayfası.',
      ja: '植物性プロテインバーのブランド向け商品プレゼンテーションページ。',
      fa: 'صفحه فرود معرفی محصول برای برند ناتبار پروتئین گیاهی.',
    },
    architectureNote: {
      uz: "Brend ranglari, mahsulot bloklari va sotib olishga yo'naltirilgan tartib.",
      kaa: "Brend reńleri, onim bloklari ham satip aliwga bagitlangan tartip.",
      en: 'Brand color system, product sections, and a purchase-oriented layout.',
      ru: 'Фирменная цветовая система, продуктовые секции и структура, ориентированная на покупку.',
      tr: 'Marka renk sistemi, ürün bölümleri ve satın almaya yönelik düzen.',
      ja: 'ブランドカラー、商品セクション、購入導線を意識したレイアウト。',
      fa: 'سیستم رنگ برند، بخش‌های محصول و چیدمان متمرکز بر خرید.',
    },
    stack: ['React', 'TypeScript', 'Vite', 'Tailwind CSS'],
    image: strideImg,
    imageAlt: {
      uz: 'Stride protein batonchiklari sayti skrinshoti',
      kaa: 'Stride protein batonchiklari sayti skrinshoti',
      en: 'Screenshot of the Stride protein bars website',
      ru: 'Скриншот сайта протеиновых батончиков Stride',
      tr: 'Stride protein bar sitesinin ekran görüntüsü',
      ja: 'Stride プロテインバーサイトのスクリーンショット',
      fa: 'نماگرفت وب‌سایت ناتبار Stride',
    },
    moodHex: '#8fb36a',
    liveUrl: 'https://chocolatew.netlify.app',
    githubUrl: null,
  },
  {
    id: 'hushly',
    indexLabel: '03',
    title: {
      uz: 'Hushly — Collectibles',
      kaa: 'Hushly — Collectibles',
      en: 'Hushly — Collectibles',
      ru: 'Hushly — Collectibles',
      tr: 'Hushly — Collectibles',
      ja: 'Hushly — Collectibles',
      fa: 'Hushly — Collectibles',
    },
    category: 'WebGL / Interactive',
    year: Y,
    description: {
      uz: "Raqamiy kolleksiya obyektlari uchun atmosferali vitrina va mahsulot taqdimoti.",
      kaa: "Sanliq kollekciya obyektleri ushin atmosferali vitrina ham onim taqdimoti.",
      en: 'An atmospheric showcase and product page for collectible digital objects.',
      ru: 'Атмосферная витрина и страница продукта для коллекционных цифровых объектов.',
      tr: 'Koleksiyonluk dijital objeler için atmosferik vitrin ve ürün sayfası.',
      ja: 'コレクタブルなデジタルオブジェクトのための雰囲気あるショーケース。',
      fa: 'ویترین اتمسفریک و صفحه محصول برای اشیای دیجیتال کلکسیونی.',
    },
    architectureNote: {
      uz: "Vizual hikoya, mahsulot kartasi va to'q rangli interfeys kompozitsiyasi.",
      kaa: "Vizual hikoya, onim kartasi ham qoyu reńli interfeys kompoziciyasi.",
      en: 'Visual storytelling, product card layout, and a dark interface composition.',
      ru: 'Визуальное повествование, карточка продукта и тёмная интерфейсная композиция.',
      tr: 'Görsel anlatı, ürün kartı düzeni ve koyu arayüz kompozisyonu.',
      ja: 'ビジュアルストーリーテリング、商品カード、ダークなUI構成。',
      fa: 'روایت بصری، چیدمان کارت محصول و ترکیب‌بندی رابط کاربری تیره.',
    },
    stack: ['React', 'TypeScript', 'Vite', 'GSAP'],
    image: hushlyImg,
    imageAlt: {
      uz: 'Hushly kolleksiya sayti skrinshoti',
      kaa: 'Hushly kollekciya sayti skrinshoti',
      en: 'Screenshot of the Hushly collectibles website',
      ru: 'Скриншот сайта коллекций Hushly',
      tr: 'Hushly koleksiyon sitesinin ekran görüntüsü',
      ja: 'Hushly コレクションサイトのスクリーンショット',
      fa: 'نماگرفت وب‌سایت کلکسیون Hushly',
    },
    moodHex: '#6f8fb8',
    liveUrl: 'https://hush1y.netlify.app',
    githubUrl: null,
  },
  {
    id: 'embers-foundry',
    indexLabel: '04',
    title: {
      uz: 'Embers Foundry',
      kaa: 'Embers Foundry',
      en: 'Embers Foundry',
      ru: 'Embers Foundry',
      tr: 'Embers Foundry',
      ja: 'Embers Foundry',
      fa: 'Embers Foundry',
    },
    category: 'WebGL / Interactive',
    year: Y,
    description: {
      uz: "Hunarmandchilik brendi uchun vizual taqdimot sahifasi, material va atmosfera urg'usi bilan.",
      kaa: "Qol oner brendi ushin vizual taqdimot beti, material ham atmosfera basim menen.",
      en: 'A visual brand presentation page for a craft foundry, focused on material and atmosphere.',
      ru: 'Визуальная презентация бренда мастерской с акцентом на материал и атмосферу.',
      tr: 'Malzeme ve atmosfere odaklanan bir zanaat atölyesi için görsel marka sunumu.',
      ja: '素材と雰囲気に焦点を当てた、工房ブランドのビジュアルプレゼンテーション。',
      fa: 'صفحه معرفی بصری برای یک برند کارگاهی با تمرکز بر متریال و اتمسفر.',
    },
    architectureNote: {
      uz: "To'liq ekranli hero, tipografik iyerarxiya va galereya uslubidagi bo'limlar.",
      kaa: "Toliq ekranli hero, tipografikali iyerarxiya ham galereya usilindegi bolimler.",
      en: 'Full-screen hero, typographic hierarchy, and gallery-style sections.',
      ru: 'Полноэкранный hero-блок, типографическая иерархия и секции в формате галереи.',
      tr: 'Tam ekran hero, tipografik hiyerarşi ve galeri tarzı bölümler.',
      ja: 'フルスクリーンのヒーロー、タイポグラフィ階層、ギャラリー形式のセクション。',
      fa: 'هیرو تمام‌صفحه، سلسله‌مراتب تایپوگرافی و بخش‌های گالری‌مانند.',
    },
    stack: ['HTML', 'CSS', 'JavaScript', 'GSAP'],
    image: embersfoundryImg,
    imageAlt: {
      uz: 'Embers Foundry sayti skrinshoti',
      kaa: 'Embers Foundry sayti skrinshoti',
      en: 'Screenshot of the Embers Foundry website',
      ru: 'Скриншот сайта Embers Foundry',
      tr: 'Embers Foundry sitesinin ekran görüntüsü',
      ja: 'Embers Foundry サイトのスクリーンショット',
      fa: 'نماگرفت وب‌سایت Embers Foundry',
    },
    moodHex: '#c46a3a',
    liveUrl: 'https://sakur4.netlify.app',
    githubUrl: null,
  },
  {
    id: 'huquq-olami',
    indexLabel: '05',
    title: {
      uz: "Huquq Olami",
      kaa: "Huquq Alami",
      en: "Huquq Olami",
      ru: "Huquq Olami",
      tr: "Huquq Olami",
      ja: "Huquq Olami",
      fa: "Huquq Olami",
    },
    category: 'Full-Stack',
    year: Y,
    description: {
      uz: "Davlat va huquq asoslari bo'yicha interaktiv ta'lim platformasi.",
      kaa: "Memleket ham huqiq tiykarlari boyinsha interaktiv talim platformasi.",
      en: 'An interactive learning platform about the basics of state and law.',
      ru: 'Интерактивная обучающая платформа по основам государства и права.',
      tr: 'Devlet ve hukuk temelleri üzerine etkileşimli bir eğitim platformu.',
      ja: '国家と法の基礎を学ぶインタラクティブな教育プラットフォーム。',
      fa: 'پلتفرم آموزشی تعاملی درباره مبانی دولت و حقوق.',
    },
    architectureNote: {
      uz: "Dars bo'limlari, testlar va foydalanuvchi uchun qulay navigatsiya tuzilmasi.",
      kaa: "Dars bolimleri, testler ham paydalaniwshi ushin qolayli navigaciya duzilisi.",
      en: 'Lesson sections, quizzes, and a clear navigation structure for learners.',
      ru: 'Разделы уроков, тесты и понятная навигационная структура для учащихся.',
      tr: 'Ders bölümleri, testler ve öğrenciler için anlaşılır gezinme yapısı.',
      ja: 'レッスンセクション、クイズ、学習者向けの明確なナビゲーション構成。',
      fa: 'بخش‌های درس، آزمون‌ها و ساختار ناوبری روشن برای یادگیرندگان.',
    },
    stack: ['React', 'TypeScript', 'Node.js', 'PostgreSQL'],
    image: huquqolamiImg,
    imageAlt: {
      uz: 'Huquq Olami platformasi skrinshoti',
      kaa: 'Huquq Alami platformasi skrinshoti',
      en: 'Screenshot of the Huquq Olami platform',
      ru: 'Скриншот платформы Huquq Olami',
      tr: 'Huquq Olami platformunun ekran görüntüsü',
      ja: 'Huquq Olami プラットフォームのスクリーンショット',
      fa: 'نماگرفت پلتفرم Huquq Olami',
    },
    moodHex: '#5aa37a',
    liveUrl: 'https://huquqolami.onrender.com',
    githubUrl: null,
  },
  {
    id: 'vesna',
    indexLabel: '06',
    title: {
      uz: 'Vesna — Informatika',
      kaa: 'Vesna — Informatika',
      en: 'Vesna — Informatics',
      ru: 'Vesna — Информатика',
      tr: 'Vesna — Bilişim',
      ja: 'Vesna — Informatics',
      fa: 'Vesna — Informatika',
    },
    category: 'Full-Stack',
    year: Y,
    description: {
      uz: "Informatika va metodik o'yinlar uchun interaktiv o'quv platformasi.",
      kaa: "Informatika ham metodikaliq oyinlar ushin interaktiv oqiw platformasi.",
      en: 'An interactive learning platform for informatics and methodical games.',
      ru: 'Интерактивная учебная платформа по информатике и методическим играм.',
      tr: 'Bilişim ve metodik oyunlar için etkileşimli bir öğrenme platformu.',
      ja: '情報学と学習ゲームのためのインタラクティブな学習プラットフォーム。',
      fa: 'پلتفرم یادگیری تعاملی برای انفورماتیک و بازی‌های آموزشی.',
    },
    architectureNote: {
      uz: "O'yinli mashqlar, dars modullari va o'qituvchi uchun qulay tuzilma.",
      kaa: "Oyinli mashqalar, dars modulleri ham oqitiwshi ushin qolayli duzilis.",
      en: 'Game-based exercises, lesson modules, and a structure suited for classroom use.',
      ru: 'Игровые упражнения, учебные модули и структура, удобная для занятий.',
      tr: 'Oyun tabanlı alıştırmalar, ders modülleri ve sınıf kullanımına uygun yapı.',
      ja: 'ゲーム形式の演習、レッスンモジュール、授業で使いやすい構成。',
      fa: 'تمرین‌های بازی‌محور، ماژول‌های درس و ساختاری مناسب برای کلاس.',
    },
    stack: ['React', 'TypeScript', 'Node.js', 'REST API'],
    image: vesnaImg,
    imageAlt: {
      uz: 'Vesna informatika platformasi skrinshoti',
      kaa: 'Vesna informatika platformasi skrinshoti',
      en: 'Screenshot of the Vesna informatics platform',
      ru: 'Скриншот платформы Vesna',
      tr: 'Vesna bilişim platformunun ekran görüntüsü',
      ja: 'Vesna 学習プラットフォームのスクリーンショット',
      fa: 'نماگرفت پلتفرم Vesna',
    },
    moodHex: '#d4873a',
    liveUrl: 'https://informatic-tfdz.onrender.com',
    githubUrl: null,
  },
  {
    id: 'nova-informatika',
    indexLabel: '07',
    title: {
      uz: 'NOVA INFORMATIKA 5–11',
      kaa: 'NOVA INFORMATIKA 5–11',
      en: 'NOVA INFORMATIKA 5–11',
      ru: 'NOVA INFORMATIKA 5–11',
      tr: 'NOVA INFORMATIKA 5–11',
      ja: 'NOVA INFORMATIKA 5–11',
      fa: 'NOVA INFORMATIKA 5–11',
    },
    category: 'Full-Stack',
    year: Y,
    description: {
      uz: "5–11-sinflar uchun informatika fanidan interaktiv ta'lim platformasi.",
      kaa: "5–11-klasslar ushin informatika paninen interaktiv talim platformasi.",
      en: 'An interactive informatics learning platform for grades 5–11.',
      ru: 'Интерактивная платформа для обучения информатике в 5–11 классах.',
      tr: '5–11. sınıflar için etkileşimli bilişim öğrenme platformu.',
      ja: '5〜11年生向けの情報科インタラクティブ学習プラットフォーム。',
      fa: 'پلتفرم تعاملی آموزش انفورماتیک برای پایه‌های ۵ تا ۱۱.',
    },
    architectureNote: {
      uz: "Sinf va mavzular bo'yicha tartiblangan kontent, mashqlar va testlar.",
      kaa: "Klass ham temalar boyinsha tartiplengen kontent, mashqalar ham testler.",
      en: 'Content organized by grade and topic, with exercises and tests.',
      ru: 'Контент по классам и темам, упражнения и тесты.',
      tr: 'Sınıf ve konuya göre düzenlenmiş içerik, alıştırmalar ve testler.',
      ja: '学年・トピック別のコンテンツ、演習、テストで構成。',
      fa: 'محتوای سازمان‌دهی‌شده بر اساس پایه و موضوع، همراه با تمرین و آزمون.',
    },
    stack: ['React', 'TypeScript', 'Vite', 'REST API'],
    image: novaInformatikaImg,
    imageAlt: {
      uz: 'NOVA INFORMATIKA platformasi skrinshoti',
      kaa: 'NOVA INFORMATIKA platformasi skrinshoti',
      en: 'Screenshot of the NOVA INFORMATIKA platform',
      ru: 'Скриншот платформы NOVA INFORMATIKA',
      tr: 'NOVA INFORMATIKA platformunun ekran görüntüsü',
      ja: 'NOVA INFORMATIKA プラットフォームのスクリーンショット',
      fa: 'نماگرفت پلتفرم NOVA INFORMATIKA',
    },
    moodHex: '#4aa3b5',
    liveUrl: 'https://nova-informatika.onrender.com',
    githubUrl: null,
  },
  {
    id: 'nur',
    indexLabel: '08',
    title: {
      uz: 'Nur — Bilim va Ibrat',
      kaa: 'Nur — Bilim ha\'m Ibrat',
      en: 'Nur — Knowledge & Reflection',
      ru: 'Nur — Знание и назидание',
      tr: 'Nur — Bilgi ve İbret',
      ja: 'Nur — Knowledge & Reflection',
      fa: 'Nur — دانش و عبرت',
    },
    category: 'Full-Stack',
    year: Y,
    description: {
      uz: "Bilim va ibrat mavzularini taqdim etuvchi kontent platformasi.",
      kaa: "Bilim ham ibrat temalarin usinis etiwshi kontent platformasi.",
      en: 'A content platform presenting educational and reflective materials.',
      ru: 'Контент-платформа с образовательными и назидательными материалами.',
      tr: 'Eğitici ve düşündürücü içerikler sunan bir içerik platformu.',
      ja: '学びと省察のためのコンテンツを提供するプラットフォーム。',
      fa: 'پلتفرم محتوایی برای ارائه مطالب آموزشی و تأمل‌برانگیز.',
    },
    architectureNote: {
      uz: "Maqola va materiallar bo'limi, o'qish uchun qulay sahifa tuzilmasi.",
      kaa: "Maqala ham materiallar bolimi, oqiw ushin qolayli bet duzilisi.",
      en: 'Article and material sections with a reading-friendly page structure.',
      ru: 'Разделы статей и материалов со структурой, удобной для чтения.',
      tr: 'Okuma dostu sayfa yapısıyla makale ve materyal bölümleri.',
      ja: '読みやすいページ構成の記事・資料セクション。',
      fa: 'بخش‌های مقاله و مطالب با ساختار صفحه مناسب برای مطالعه.',
    },
    stack: ['React', 'TypeScript', 'Vite', 'Tailwind CSS'],
    image: nurImg,
    imageAlt: {
      uz: 'Nur platformasi skrinshoti',
      kaa: 'Nur platformasi skrinshoti',
      en: 'Screenshot of the Nur platform',
      ru: 'Скриншот платформы Nur',
      tr: 'Nur platformunun ekran görüntüsü',
      ja: 'Nur プラットフォームのスクリーンショット',
      fa: 'نماگرفت پلتفرم Nur',
    },
    moodHex: '#7a8fc2',
    liveUrl: 'https://nur18.onrender.com',
    githubUrl: null,
  },
  {
    id: 'paimon-academy',
    indexLabel: '09',
    title: {
      uz: 'Paimon Academy',
      kaa: 'Paimon Academy',
      en: 'Paimon Academy',
      ru: 'Paimon Academy',
      tr: 'Paimon Academy',
      ja: 'Paimon Academy',
      fa: 'Paimon Academy',
    },
    category: 'Full-Stack',
    year: Y,
    description: {
      uz: "O'quv kurslari va materiallari uchun onlayn akademiya platformasi.",
      kaa: "Oqiw kurslari ham materiallari ushin onlayn akademiya platformasi.",
      en: 'An online academy platform for courses and learning materials.',
      ru: 'Онлайн-платформа академии для курсов и учебных материалов.',
      tr: 'Kurslar ve öğrenme materyalleri için çevrimiçi akademi platformu.',
      ja: 'コースと学習教材のためのオンラインアカデミープラットフォーム。',
      fa: 'پلتفرم آکادمی آنلاین برای دوره‌ها و مطالب آموزشی.',
    },
    architectureNote: {
      uz: "Kurs ro'yxati, dars sahifalari va foydalanuvchi kabineti elementlari.",
      kaa: "Kurs dizimi, dars betleri ham paydalaniwshi kabineti elementleri.",
      en: 'Course listings, lesson pages, and user dashboard elements.',
      ru: 'Список курсов, страницы уроков и элементы личного кабинета.',
      tr: 'Kurs listeleri, ders sayfaları ve kullanıcı paneli öğeleri.',
      ja: 'コース一覧、レッスンページ、ユーザーダッシュボード要素。',
      fa: 'فهرست دوره‌ها، صفحه‌های درس و المان‌های داشبورد کاربر.',
    },
    stack: ['React', 'TypeScript', 'Node.js', 'MongoDB'],
    image: paimonAcademyImg,
    imageAlt: {
      uz: 'Paimon Academy platformasi skrinshoti',
      kaa: 'Paimon Academy platformasi skrinshoti',
      en: 'Screenshot of the Paimon Academy platform',
      ru: 'Скриншот платформы Paimon Academy',
      tr: 'Paimon Academy platformunun ekran görüntüsü',
      ja: 'Paimon Academy プラットフォームのスクリーンショット',
      fa: 'نماگرفت پلتفرم Paimon Academy',
    },
    moodHex: '#6b7fd6',
    liveUrl: 'https://paimon-academy.onrender.com',
    githubUrl: null,
  },
];

export const PORTFOLIO_CONTACT: {
  placeholderEmail: string;
  realEmail: string | null;
  channels: readonly ContactChannel[];
} = {
  placeholderEmail: '',
  realEmail: null,
  channels: [
    {
      id: 'telegram',
      handle: 't.me/iRakhmanaliyev',
      url: 'https://t.me/iRakhmanaliyev',
    },
    {
      id: 'github',
      handle: 'github.com/Muhammadyor029',
      url: 'https://github.com/Muhammadyor029',
    },
    {
      id: 'other',
      handle: 'instagram.com/wirakhq',
      url: 'https://instagram.com/wirakhq?igsh=cTBoamZ3Mmo0Mmhy&utm_source=qr',
    },
    {
      id: 'linkedin',
      handle: 'linkedin.com/in/irakhmanaliyev',
      url: 'https://www.linkedin.com/feed/',
    },
    {
      id: 'email',
      handle: 'x.com/wirakhq',
      url: 'https://x.com/wirakhq',
    },
  ],
};

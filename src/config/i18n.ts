export type Language = 'uz' | 'kaa' | 'en' | 'ru' | 'tr' | 'ja' | 'fa';

export const SUPPORTED_LANGUAGES: ReadonlyArray<{
  code: Language;
  shortLabel: string;
  nativeName: string;
}> = [
  { code: 'uz', shortLabel: 'ЎЗ', nativeName: 'Ўзбекча' },
  { code: 'kaa', shortLabel: 'QQ', nativeName: 'Qaraqalpaqsha' },
  { code: 'en', shortLabel: 'EN', nativeName: 'English' },
  { code: 'ru', shortLabel: 'RU', nativeName: 'Русский' },
  { code: 'tr', shortLabel: 'TR', nativeName: 'Türkçe' },
  { code: 'ja', shortLabel: 'JA', nativeName: '日本語' },
  { code: 'fa', shortLabel: 'FA', nativeName: 'فارسی' },
];

export const DEFAULT_LANGUAGE: Language = 'uz';
export const LANGUAGE_STORAGE_KEY = 'rakhmanaliyev_portfolio_lang';

export interface SiteTranslations {
  metaTitle: string;
  loaderAria: string;
  loaderAudioHint: string;
  navAria: string;
  menuAria: string;
  openMenuAria: string;
  closeMenuAria: string;
  returnToTopAria: string;
  soundEnableAria: string;
  soundMuteAria: string;
  languageSelectorAria: string;
  nav: {
    hero: string;
    projects: string;
    about: string;
    contact: string;
    viewWork: string;
  };
  hero: {
    developerName: string;
    exhibitionLabel: string;
    role: string;
    headline: string;
    headlineLines: readonly [string, string];
    subheadline: string;
    primaryCta: string;
    secondaryCta: string;
    scrollCue: string;
    scrollCueAria: string;
  };
  projects: {
    sectionIndex: string;
    heading: string;
    archiveCaption: string;
    filterAria: string;
    categories: {
      All: string;
      'WebGL / Interactive': string;
      'Full-Stack': string;
      'Design Systems': string;
    };
    stackAria: string;
    openLive: string;
    details: string;
    viewProject: string;
    github: string;
    inspectAriaPrefix: string;
    openLiveAriaPrefix: string;
  };
  modal: {
    closeAria: string;
    openLiveProject: string;
    githubRepository: string;
    archiveNote: string;
  };
  about: {
    sectionIndex: string;
    heading: string;
    bio: readonly [string, string];
    philosophyHeading: string;
    philosophy: ReadonlyArray<{
      index: string;
      title: string;
      detail: string;
    }>;
    skillsHeading: string;
    skillGroups: ReadonlyArray<{
      group: string;
      items: readonly string[];
    }>;
    interestsHeading: string;
    interests: readonly string[];
  };
  contact: {
    sectionIndex: string;
    eyebrow: string;
    heading: string;
    subtext: string;
    copyEmail: string;
    copied: string;
    emailNoticePrefix: string;
    channelPrivateNotice: string;
    backToTop: string;
    channelLabels: {
      email: string;
      github: string;
      linkedin: string;
      telegram: string;
      other: string;
    };
  };
  webglFallback: {
    reloadButton: string;
  };
}

export const TRANSLATIONS: Record<Language, SiteTranslations> = {
  uz: {
    metaTitle: 'RAKHMANALIYEV PORTFOLIO — Рақамли лойиҳалар архиви',
    loaderAria: 'RAKHMANALIYEV PORTFOLIO юкланмоқда',
    loaderAudioHint: 'Фон овозини ёқиш учун босинг',
    navAria: 'Асосий навигация',
    menuAria: 'Навигация менюси',
    openMenuAria: 'Навигация менюсини очиш',
    closeMenuAria: 'Навигация менюсини ёпиш',
    returnToTopAria: 'Бош саҳифага қайтиш',
    soundEnableAria: 'Фон шамол товушини ёқиш',
    soundMuteAria: 'Фон шамол товушини ўчириш',
    languageSelectorAria: 'Тилни танлаш',
    nav: {
      hero: 'Умумий кўриниш',
      projects: 'Лойиҳалар',
      about: 'Маълумот',
      contact: 'Алоқа',
      viewWork: 'Архив',
    },
    hero: {
      developerName: 'RAKHMANALIYEV',
      exhibitionLabel: 'Лойиҳалар архиви',
      role: 'Тугалланган ишлар',
      headline: 'Тугалланган веб-лойиҳалар рақамли кўргазмаси.',
      headlineLines: [
        'Тугалланган веб-лойиҳалар',
        'рақамли кўргазмаси.',
      ],
      subheadline:
        'Веб-иловалар, WebGL саҳналари ва интерфейс тизимларининг тартибланган архиви.',
      primaryCta: 'Лойиҳаларни кўриш',
      secondaryCta: 'Алоқа',
      scrollCue: 'Кўриш учун пастга айлантиринг ёки ↓ / S босинг',
      scrollCueAria: 'Лойиҳалар бўлимига ўтиш',
    },
    projects: {
      sectionIndex: '01. Танланган лойиҳалар',
      heading: 'Тугалланган ишлар',
      archiveCaption:
        'WebGL графикаси, интерфейс архитектураси ва full-stack веб-иловалар тўплами.',
      filterAria: 'Лойиҳаларни тоифа бўйича саралаш',
      categories: {
        All: 'Барчаси',
        'WebGL / Interactive': 'WebGL / Интерактив',
        'Full-Stack': 'Full-Stack',
        'Design Systems': 'Дизайн тизимлари',
      },
      stackAria: 'Технологиялар',
      openLive: 'Лойиҳани очиш',
      details: 'Тавсиф',
      viewProject: 'Лойиҳани очиш',
      github: 'Манба коди',
      inspectAriaPrefix: 'Лойиҳа тавсифини очиш:',
      openLiveAriaPrefix: 'Лойиҳага ўтиш:',
    },
    modal: {
      closeAria: 'Ойнани ёпиш',
      openLiveProject: 'Лойиҳани очиш',
      githubRepository: 'Манба коди',
      archiveNote:
        'Лойиҳа таркиби ва техник қисмлари юқорида келтирилган.',
    },
    about: {
      sectionIndex: '02. Маълумот',
      heading: 'Техник таркиб ва ёндашув',
      bio: [
        'Ушбу архивда 3D графика, интерфейс тизимлари ва full-stack веб-ишлаб чиқиш йўналишларидаги тугалланган браузер лойиҳалари жамланган.',
        'Ҳар бир иш TypeScript тузилмаси, мослашувчан экран жойлашуви ва турли қурилмалардаги барқарор ишлаш асосида қурилган.',
      ],
      philosophyHeading: 'Техник тамойиллар',
      philosophy: [
        {
          index: '01',
          title: 'Тузилма',
          detail:
            'TypeScript турлари, ажратилган ҳолат бошқаруви ва модулли компонентлар.',
        },
        {
          index: '02',
          title: 'Ҳаракат',
          detail:
            'Ўқилишга халақит бермайдиган скролл ўтишлари ва WebGL саҳналари.',
        },
        {
          index: '03',
          title: 'Қулайлик',
          detail:
            'Мослашувчан ўлчамлар, клавиатура бошқаруви ва ҳаракатни камайтириш созламаларини қўллаш.',
        },
      ],
      skillsHeading: 'Технологиялар',
      skillGroups: [
        {
          group: 'Frontend ва Интерактив',
          items: [
            'TypeScript',
            'React',
            'Three.js / WebGL',
            'GSAP & ScrollTrigger',
            'GLSL шейдерлари',
            'Tailwind CSS',
          ],
        },
        {
          group: 'Backend ва Маълумотлар',
          items: [
            'Node.js',
            'Express',
            'PostgreSQL',
            'REST & GraphQL API',
            'Аутентификация',
            'Ҳолат бошқаруви',
          ],
        },
        {
          group: 'Интерфейс ва Воситалар',
          items: [
            'Дизайн тизимлари',
            'Типографика',
            'Ҳаракат прототиплари',
            'Vite',
            'Git',
            'Унумдорлик',
          ],
        },
      ],
      interestsHeading: 'Йўналишлар',
      interests: [
        'Реал вақтдаги WebGL графикаси',
        'UI компонентлар тизими',
        'Маълумотлар визуализацияси',
        'Кўп тилли типографика',
      ],
    },
    contact: {
      sectionIndex: '03. Алоқа',
      eyebrow: 'Алоқа',
      heading: 'Алоқа ва ҳаволалар',
      subtext:
        'Электрон почта манзили ва ташқи профил ҳаволалари.',
      copyEmail: 'Почтани нусхалаш',
      copied: 'Нусхаланди',
      emailNoticePrefix: 'Электрон почта:',
      channelPrivateNotice:
        'Ушбу ҳавола оммавий тарзда очиқ эмас.',
      backToTop: 'Юқорига қайтиш',
      channelLabels: {
        email: 'Электрон почта',
        github: 'GitHub',
        linkedin: 'LinkedIn',
        telegram: 'Telegram',
        other: 'Веб-сайт / X',
      },
    },
    webglFallback: {
      reloadButton: 'Қайта юклаш',
    },
  },
  kaa: {
    metaTitle: 'RAKHMANALIYEV PORTFOLIO — Cifrlı joybarlar arxivi',
    loaderAria: 'RAKHMANALIYEV PORTFOLIO júklenbekte',
    loaderAudioHint: 'Fon dawısın qosıw ushın basıń',
    navAria: 'Tiykarǵı navigaciya',
    menuAria: 'Navigaciya menyusı',
    openMenuAria: 'Navigaciya menyusın ashıw',
    closeMenuAria: 'Navigaciya menyusın jabıw',
    returnToTopAria: 'Bas betke qaytıw',
    soundEnableAria: 'Fon samal dawısın qosıw',
    soundMuteAria: 'Fon samal dawısın óshiriw',
    languageSelectorAria: 'Tildi tańlaw',
    nav: {
      hero: 'Bas bet',
      projects: 'Joybarlar',
      about: 'Maǵlıwmat',
      contact: 'Baylanıs',
      viewWork: 'Arxiv',
    },
    hero: {
      developerName: 'RAKHMANALIYEV',
      exhibitionLabel: 'Joybarlar arxivi',
      role: 'Tamamlanǵan jumıslar',
      headline: 'Tamamlanǵan veb-joybarlardıń cifrlı kórgezbesi.',
      headlineLines: [
        'Tamamlanǵan veb-joybarlardıń',
        'cifrlı kórgezbesi.',
      ],
      subheadline:
        'Veb-qosımshalar, WebGL saxnaları hám interfeys sistemalarınıń tártiplengen arxivi.',
      primaryCta: 'Joybarlardı kóriw',
      secondaryCta: 'Baylanıs',
      scrollCue: 'Kóriw ushın tómenge jıljıtıń yamasa ↓ / S basıń',
      scrollCueAria: 'Joybarlar bólimine ótiw',
    },
    projects: {
      sectionIndex: '01. Tańlanǵan joybarlar',
      heading: 'Tamamlanǵan jumıslar',
      archiveCaption:
        'WebGL grafikası, interfeys arxitekturası hám full-stack veb-qosımshalar toplamı.',
      filterAria: 'Joybarlardı kategoriya boyınsha saralaw',
      categories: {
        All: 'Bárshesi',
        'WebGL / Interactive': 'WebGL / Interaktiv',
        'Full-Stack': 'Full-Stack',
        'Design Systems': 'Dizayn sistemaları',
      },
      stackAria: 'Texnologiyalar',
      openLive: 'Joybardı ashıw',
      details: 'Sıpatlama',
      viewProject: 'Joybardı ashıw',
      github: 'Derek kodı',
      inspectAriaPrefix: 'Joybar sıpatlamasın ashıw:',
      openLiveAriaPrefix: 'Joybarǵa ótiw:',
    },
    modal: {
      closeAria: 'Aynanı jabıw',
      openLiveProject: 'Joybardı ashıw',
      githubRepository: 'Derek kodı',
      archiveNote:
        'Joybar dúzilisi hám texnikalıq bólimleri joqarıda keltirilgen.',
    },
    about: {
      sectionIndex: '02. Maǵlıwmat',
      heading: 'Texnikalıq dúzilis hám quram',
      bio: [
        'Bul arxivte 3D grafika, interfeys sistemaları hám full-stack veb-baǵdarlamaw baǵdarlarındaǵı tamamlanǵan brauzer joybarları jıynalǵan.',
        'Hár bir jumıs TypeScript dúzilisi, beyimlesiwshi jaylasıw hám hár túrli qurılmalardaǵı turaqlı islew tiykarında qurılǵan.',
      ],
      philosophyHeading: 'Texnikalıq tiykarlar',
      philosophy: [
        {
          index: '01',
          title: 'Dúzilis',
          detail:
            'TypeScript tipleri, ajıratılǵan halat basqarıwı hám modullik komponentler.',
        },
        {
          index: '02',
          title: 'Háreket',
          detail:
            'Oqılıwǵa kesent etpeytuǵın skroll ótiwleri hám WebGL saxnaları.',
        },
        {
          index: '03',
          title: 'Qolaylılıq',
          detail:
            'Beyimlesiwshi ólshemler, klaviatura basqarıwı hám háreketti azaytıw sazlawların qollaw.',
        },
      ],
      skillsHeading: 'Texnologiyalar',
      skillGroups: [
        {
          group: 'Frontend hám Interaktiv',
          items: [
            'TypeScript',
            'React',
            'Three.js / WebGL',
            'GSAP & ScrollTrigger',
            'GLSL sheyderleri',
            'Tailwind CSS',
          ],
        },
        {
          group: 'Backend hám Maǵlıwmatlar',
          items: [
            'Node.js',
            'Express',
            'PostgreSQL',
            'REST & GraphQL API',
            'Autentifikaciya',
            'Halat basqarıwı',
          ],
        },
        {
          group: 'Interfeys hám Qurallar',
          items: [
            'Dizayn sistemaları',
            'Tipografika',
            'Háreket prototipleri',
            'Vite',
            'Git',
            'Ónimlilik',
          ],
        },
      ],
      interestsHeading: 'Baǵdarlar',
      interests: [
        'Real waqıttaǵı WebGL grafikası',
        'UI komponentler sisteması',
        'Maǵlıwmatlar vizualizaciyası',
        'Kóp tilli tipografika',
      ],
    },
    contact: {
      sectionIndex: '03. Baylanıs',
      eyebrow: 'Baylanıs',
      heading: 'Baylanıs hám siltemeler',
      subtext:
        'Elektron pochta mánzili hám sırtqı profil siltemeleri.',
      copyEmail: 'Pochtanı kóshiriw',
      copied: 'Kóshirildi',
      emailNoticePrefix: 'Elektron pochta:',
      channelPrivateNotice:
        'Bul silteme házirshe ashıq emes.',
      backToTop: 'Joqarıǵa qaytıw',
      channelLabels: {
        email: 'Elektron pochta',
        github: 'GitHub',
        linkedin: 'LinkedIn',
        telegram: 'Telegram',
        other: 'Veb-sayt / X',
      },
    },
    webglFallback: {
      reloadButton: 'Qayta júklew',
    },
  },
  en: {
    metaTitle: 'RAKHMANALIYEV PORTFOLIO — Digital Project Archive',
    loaderAria: 'Loading RAKHMANALIYEV PORTFOLIO',
    loaderAudioHint: 'Click anywhere to enable ambient audio',
    navAria: 'Primary Navigation',
    menuAria: 'Navigation Menu',
    openMenuAria: 'Open navigation menu',
    closeMenuAria: 'Close navigation menu',
    returnToTopAria: 'Return to top',
    soundEnableAria: 'Enable ambient wind audio',
    soundMuteAria: 'Mute ambient wind audio',
    languageSelectorAria: 'Select language',
    nav: {
      hero: 'Overview',
      projects: 'Projects',
      about: 'About',
      contact: 'Contact',
      viewWork: 'Archive',
    },
    hero: {
      developerName: 'RAKHMANALIYEV',
      exhibitionLabel: 'Project Archive',
      role: 'Completed Works',
      headline: 'Digital exhibition of completed web projects.',
      headlineLines: [
        'Digital exhibition of',
        'completed web projects.',
      ],
      subheadline:
        'An archive of completed web applications, WebGL studies, and interface systems.',
      primaryCta: 'Selected Projects',
      secondaryCta: 'Contact',
      scrollCue: 'Scroll or press ↓ / S',
      scrollCueAria: 'Scroll down to projects',
    },
    projects: {
      sectionIndex: '01. Selected Projects',
      heading: 'Completed Works',
      archiveCaption:
        'Browser-based projects across WebGL graphics, interface systems, and full-stack web applications.',
      filterAria: 'Filter projects by category',
      categories: {
        All: 'All',
        'WebGL / Interactive': 'WebGL / Interactive',
        'Full-Stack': 'Full-Stack',
        'Design Systems': 'Design Systems',
      },
      stackAria: 'Technologies',
      openLive: 'Open Project',
      details: 'Overview',
      viewProject: 'Open Project',
      github: 'Source Code',
      inspectAriaPrefix: 'Open overview for',
      openLiveAriaPrefix: 'Open project:',
    },
    modal: {
      closeAria: 'Close project overview',
      openLiveProject: 'Open Project',
      githubRepository: 'Source Code',
      archiveNote:
        'Project overview and technical components are listed above.',
    },
    about: {
      sectionIndex: '02. About',
      heading: 'Technical Overview',
      bio: [
        'This archive presents completed browser-based projects across 3D graphics, user interface engineering, and full-stack web development.',
        'Each work is built with typed TypeScript modules, responsive layouts, and consistent typography across viewports.',
      ],
      philosophyHeading: 'Implementation Notes',
      philosophy: [
        {
          index: '01',
          title: 'Structure',
          detail:
            'TypeScript codebases with separated state boundaries and modular components.',
        },
        {
          index: '02',
          title: 'Motion',
          detail:
            'Scroll-linked transitions and WebGL scenes designed to stay clear and unobtrusive.',
        },
        {
          index: '03',
          title: 'Accessibility',
          detail:
            'Responsive sizing, keyboard navigation, and support for reduced-motion settings.',
        },
      ],
      skillsHeading: 'Technologies',
      skillGroups: [
        {
          group: 'Frontend & Interactive',
          items: [
            'TypeScript',
            'React',
            'Three.js / WebGL',
            'GSAP & ScrollTrigger',
            'GLSL Shaders',
            'Tailwind CSS',
          ],
        },
        {
          group: 'Backend & Data',
          items: [
            'Node.js',
            'Express',
            'PostgreSQL',
            'REST & GraphQL APIs',
            'Authentication',
            'State Management',
          ],
        },
        {
          group: 'Interface & Tooling',
          items: [
            'Design Systems',
            'Typography',
            'Motion Prototyping',
            'Vite',
            'Git',
            'Performance',
          ],
        },
      ],
      interestsHeading: 'Focus Areas',
      interests: [
        'Real-time WebGL graphics',
        'UI component architecture',
        'Data visualization',
        'Multilingual typography',
      ],
    },
    contact: {
      sectionIndex: '03. Contact',
      eyebrow: 'Contact',
      heading: 'Contact & Links',
      subtext:
        'Email address and external repository or profile links.',
      copyEmail: 'Copy Email',
      copied: 'Copied',
      emailNoticePrefix: 'Email address:',
      channelPrivateNotice:
        'This link is not publicly listed.',
      backToTop: 'Back to top',
      channelLabels: {
        email: 'Email',
        github: 'GitHub',
        linkedin: 'LinkedIn',
        telegram: 'Telegram',
        other: 'Website / X',
      },
    },
    webglFallback: {
      reloadButton: 'Reload',
    },
  },
  ru: {
    metaTitle: 'RAKHMANALIYEV PORTFOLIO — Архив цифровых проектов',
    loaderAria: 'Загрузка RAKHMANALIYEV PORTFOLIO',
    loaderAudioHint: 'Нажмите в любом месте для включения звука',
    navAria: 'Основная навигация',
    menuAria: 'Меню навигации',
    openMenuAria: 'Открыть меню навигации',
    closeMenuAria: 'Закрыть меню навигации',
    returnToTopAria: 'Вернуться наверх',
    soundEnableAria: 'Включить фоновый звук ветра',
    soundMuteAria: 'Выключить фоновый звук ветра',
    languageSelectorAria: 'Выбор языка',
    nav: {
      hero: 'Обзор',
      projects: 'Проекты',
      about: 'Сведения',
      contact: 'Контакты',
      viewWork: 'Архив',
    },
    hero: {
      developerName: 'RAKHMANALIYEV',
      exhibitionLabel: 'Архив проектов',
      role: 'Завершённые работы',
      headline: 'Цифровая экспозиция завершённых веб-проектов.',
      headlineLines: [
        'Цифровая экспозиция',
        'завершённых веб-проектов.',
      ],
      subheadline:
        'Собрание завершённых веб-приложений, сцен WebGL и систем пользовательских интерфейсов.',
      primaryCta: 'Выбранные проекты',
      secondaryCta: 'Контакты',
      scrollCue: 'Прокрутите или нажмите ↓ / S',
      scrollCueAria: 'Перейти к разделу проектов',
    },
    projects: {
      sectionIndex: '01. Выбранные проекты',
      heading: 'Завершённые работы',
      archiveCaption:
        'Браузерные проекты в области графики WebGL, дизайн-систем и full-stack веб-приложений.',
      filterAria: 'Фильтр проектов по категориям',
      categories: {
        All: 'Все',
        'WebGL / Interactive': 'WebGL / Интерактив',
        'Full-Stack': 'Full-Stack',
        'Design Systems': 'Дизайн-системы',
      },
      stackAria: 'Технологии',
      openLive: 'Открыть проект',
      details: 'Обзор',
      viewProject: 'Открыть проект',
      github: 'Исходный код',
      inspectAriaPrefix: 'Открыть обзор проекта:',
      openLiveAriaPrefix: 'Открыть проект:',
    },
    modal: {
      closeAria: 'Закрыть обзор проекта',
      openLiveProject: 'Открыть проект',
      githubRepository: 'Исходный код',
      archiveNote:
        'Описание проекта и технические компоненты приведены выше.',
    },
    about: {
      sectionIndex: '02. Сведения',
      heading: 'Технический обзор',
      bio: [
        'В данном архиве собраны завершённые браузерные проекты в области 3D-графики, проектирования интерфейсов и full-stack веб-разработки.',
        'Каждая работа построена на модульной структуре TypeScript, адаптивной вёрстке и единообразной типографике.',
      ],
      philosophyHeading: 'Принципы реализации',
      philosophy: [
        {
          index: '01',
          title: 'Структура',
          detail:
            'Кодовые базы на TypeScript с чёткими границами состояний и модульными компонентами.',
        },
        {
          index: '02',
          title: 'Движение',
          detail:
            'Переходы по прокрутке и сцены WebGL, не отвлекающие от основного содержания.',
        },
        {
          index: '03',
          title: 'Доступность',
          detail:
            'Адаптивные размеры, навигация с клавиатуры и поддержка режима уменьшенного движения.',
        },
      ],
      skillsHeading: 'Технологии',
      skillGroups: [
        {
          group: 'Frontend и Интерактив',
          items: [
            'TypeScript',
            'React',
            'Three.js / WebGL',
            'GSAP & ScrollTrigger',
            'GLSL шейдеры',
            'Tailwind CSS',
          ],
        },
        {
          group: 'Backend и Данные',
          items: [
            'Node.js',
            'Express',
            'PostgreSQL',
            'REST & GraphQL API',
            'Аутентификация',
            'Управление состоянием',
          ],
        },
        {
          group: 'Интерфейс и Инструменты',
          items: [
            'Дизайн-системы',
            'Типографика',
            'Прототипы анимации',
            'Vite',
            'Git',
            'Производительность',
          ],
        },
      ],
      interestsHeading: 'Направления',
      interests: [
        'Графика WebGL в реальном времени',
        'Архитектура UI-компонентов',
        'Визуализация данных',
        'Многоязычная типографика',
      ],
    },
    contact: {
      sectionIndex: '03. Контакты',
      eyebrow: 'Контакты',
      heading: 'Контакты и ссылки',
      subtext:
        'Адрес электронной почты и ссылки на внешние профили.',
      copyEmail: 'Копировать почту',
      copied: 'Скопировано',
      emailNoticePrefix: 'Электронная почта:',
      channelPrivateNotice:
        'Эта ссылка не размещена в открытом доступе.',
      backToTop: 'Наверх',
      channelLabels: {
        email: 'Почта',
        github: 'GitHub',
        linkedin: 'LinkedIn',
        telegram: 'Telegram',
        other: 'Сайт / X',
      },
    },
    webglFallback: {
      reloadButton: 'Обновить',
    },
  },
  tr: {
    metaTitle: 'RAKHMANALIYEV PORTFOLIO — Dijital Proje Arşivi',
    loaderAria: 'RAKHMANALIYEV PORTFOLIO yükleniyor',
    loaderAudioHint: 'Ortam sesini açmak için tıklayın',
    navAria: 'Ana Navigasyon',
    menuAria: 'Navigasyon Menüsü',
    openMenuAria: 'Navigasyon menüsünü aç',
    closeMenuAria: 'Navigasyon menüsünü kapat',
    returnToTopAria: 'Başa dön',
    soundEnableAria: 'Ortam rüzgar sesini aç',
    soundMuteAria: 'Ortam rüzgar sesini kapat',
    languageSelectorAria: 'Dil seçin',
    nav: {
      hero: 'Genel Bakış',
      projects: 'Projeler',
      about: 'Bilgi',
      contact: 'İletişim',
      viewWork: 'Arşiv',
    },
    hero: {
      developerName: 'RAKHMANALIYEV',
      exhibitionLabel: 'Proje Arşivi',
      role: 'Tamamlanan Çalışmalar',
      headline: 'Tamamlanmış web projelerinin dijital sergisi.',
      headlineLines: [
        'Tamamlanmış web projelerinin',
        'dijital sergisi.',
      ],
      subheadline:
        'Web uygulamaları, WebGL çalışmaları ve arayüz sistemlerinden oluşan arşiv.',
      primaryCta: 'Seçili Projeler',
      secondaryCta: 'İletişim',
      scrollCue: 'Kaydırın veya ↓ / S tuşuna basın',
      scrollCueAria: 'Projelere kaydır',
    },
    projects: {
      sectionIndex: '01. Seçili Projeler',
      heading: 'Tamamlanan Çalışmalar',
      archiveCaption:
        'WebGL grafikleri, arayüz sistemleri ve full-stack web uygulamaları alanında tamamlanmış projeler.',
      filterAria: 'Projeleri kategoriye göre filtrele',
      categories: {
        All: 'Tümü',
        'WebGL / Interactive': 'WebGL / Etkileşimli',
        'Full-Stack': 'Full-Stack',
        'Design Systems': 'Tasarım Sistemleri',
      },
      stackAria: 'Teknolojiler',
      openLive: 'Projeyi Aç',
      details: 'Genel Bakış',
      viewProject: 'Projeyi Aç',
      github: 'Kaynak Kodu',
      inspectAriaPrefix: 'Proje özetini aç:',
      openLiveAriaPrefix: 'Projeyi aç:',
    },
    modal: {
      closeAria: 'Proje özetini kapat',
      openLiveProject: 'Projeyi Aç',
      githubRepository: 'Kaynak Kodu',
      archiveNote:
        'Proje özeti ve teknik bileşenler yukarıda listelenmiştir.',
    },
    about: {
      sectionIndex: '02. Bilgi',
      heading: 'Teknik Genel Bakış',
      bio: [
        'Bu arşiv, 3D grafikler, arayüz mühendisliği ve full-stack web geliştirme alanlarında tamamlanmış tarayıcı projelerini sunar.',
        'Her çalışma, tipli TypeScript modülleri, duyarlı yerleşimler ve tutarlı tipografi üzerine kuruludur.',
      ],
      philosophyHeading: 'Uygulama Notları',
      philosophy: [
        {
          index: '01',
          title: 'Yapı',
          detail:
            'Ayrılmış durum sınırlarına ve modüler bileşenlere sahip TypeScript kod tabanları.',
        },
        {
          index: '02',
          title: 'Hareket',
          detail:
            'Okunabilirliği bozmayan kaydırma bağlantılı geçişler ve WebGL sahneleri.',
        },
        {
          index: '03',
          title: 'Erişilebilirlik',
          detail:
            'Duyarlı boyutlandırma, klavye navigasyonu ve azaltılmış hareket desteği.',
        },
      ],
      skillsHeading: 'Teknolojiler',
      skillGroups: [
        {
          group: 'Frontend ve Etkileşim',
          items: [
            'TypeScript',
            'React',
            'Three.js / WebGL',
            'GSAP & ScrollTrigger',
            'GLSL Gölgelendiriciler',
            'Tailwind CSS',
          ],
        },
        {
          group: 'Backend ve Veri',
          items: [
            'Node.js',
            'Express',
            'PostgreSQL',
            'REST & GraphQL API',
            'Kimlik Doğrulama',
            'Durum Yönetimi',
          ],
        },
        {
          group: 'Arayüz ve Araçlar',
          items: [
            'Tasarım Sistemleri',
            'Tipografi',
            'Hareket Prototipleri',
            'Vite',
            'Git',
            'Performans',
          ],
        },
      ],
      interestsHeading: 'Odak Alanları',
      interests: [
        'Gerçek zamanlı WebGL grafikleri',
        'UI bileşen mimarisi',
        'Veri görselleştirme',
        'Çok dilli tipografi',
      ],
    },
    contact: {
      sectionIndex: '03. İletişim',
      eyebrow: 'İletişim',
      heading: 'İletişim ve Bağlantılar',
      subtext:
        'E-posta adresi ve harici profil bağlantıları.',
      copyEmail: 'E-postayı Kopyala',
      copied: 'Kopyalandı',
      emailNoticePrefix: 'E-posta adresi:',
      channelPrivateNotice:
        'Bu bağlantı herkese açık olarak listelenmemektedir.',
      backToTop: 'Başa dön',
      channelLabels: {
        email: 'E-posta',
        github: 'GitHub',
        linkedin: 'LinkedIn',
        telegram: 'Telegram',
        other: 'Web / X',
      },
    },
    webglFallback: {
      reloadButton: 'Yenile',
    },
  },
  ja: {
    metaTitle: 'RAKHMANALIYEV PORTFOLIO — デジタルプロジェクト・アーカイブ',
    loaderAria: 'RAKHMANALIYEV PORTFOLIO を読み込み中',
    loaderAudioHint: 'クリックして環境音を有効にします',
    navAria: 'メインナビゲーション',
    menuAria: 'ナビゲーションメニュー',
    openMenuAria: 'ナビゲーションメニューを開く',
    closeMenuAria: 'ナビゲーションメニューを閉じる',
    returnToTopAria: 'トップへ戻る',
    soundEnableAria: '環境音をオンにする',
    soundMuteAria: '環境音をオフにする',
    languageSelectorAria: '言語を選択',
    nav: {
      hero: '概要',
      projects: 'プロジェクト',
      about: '情報',
      contact: '連絡先',
      viewWork: 'アーカイブ',
    },
    hero: {
      developerName: 'RAKHMANALIYEV',
      exhibitionLabel: 'プロジェクト・アーカイブ',
      role: '完成作品',
      headline: '完成済み Web プロジェクトのデジタル展示。',
      headlineLines: [
        '完成済み Web プロジェクトの',
        'デジタル展示。',
      ],
      subheadline:
        'Web アプリケーション、WebGL スタディ、および UI システムのアーカイブ。',
      primaryCta: 'プロジェクト一覧',
      secondaryCta: '連絡先',
      scrollCue: 'スクロールまたは ↓ / S キー',
      scrollCueAria: 'プロジェクトセクションへ移動',
    },
    projects: {
      sectionIndex: '01. プロジェクト一覧',
      heading: '完成作品',
      archiveCaption:
        'WebGL グラフィックス、UI システム、フルスタック Web アプリケーションの各プロジェクト。',
      filterAria: 'カテゴリ別に絞り込む',
      categories: {
        All: 'すべて',
        'WebGL / Interactive': 'WebGL / インタラクティブ',
        'Full-Stack': 'フルスタック',
        'Design Systems': 'デザインシステム',
      },
      stackAria: '使用技術',
      openLive: 'プロジェクトを開く',
      details: '概要',
      viewProject: 'プロジェクトを開く',
      github: 'ソースコード',
      inspectAriaPrefix: 'プロジェクト概要を開く:',
      openLiveAriaPrefix: 'プロジェクトを開く:',
    },
    modal: {
      closeAria: '概要を閉じる',
      openLiveProject: 'プロジェクトを開く',
      githubRepository: 'ソースコード',
      archiveNote:
        'プロジェクトの概要および技術構成は上記のとおりです。',
    },
    about: {
      sectionIndex: '02. 情報',
      heading: '技術概要',
      bio: [
        'このアーカイブには、3D グラフィックス、ユーザーインターフェース設計、フルスタック Web 開発における完成済みブラウザプロジェクトを収録しています。',
        '各作品は TypeScript のモジュール構成、レスポンシブレイアウト、画面サイズに応じた組版によって構築されています。',
      ],
      philosophyHeading: '実装ノート',
      philosophy: [
        {
          index: '01',
          title: '構造',
          detail:
            '明確な状態境界とモジュラーコンポーネントを備えた TypeScript コードベース。',
        },
        {
          index: '02',
          title: 'モーション',
          detail:
            '閲覧の妨げにならないスクロール連動トランジションおよび WebGL シーン。',
        },
        {
          index: '03',
          title: 'アクセシビリティ',
          detail:
            'レスポンシブサイズ、キーボード操作、および視覚効果軽減設定への対応。',
        },
      ],
      skillsHeading: '使用技術',
      skillGroups: [
        {
          group: 'フロントエンド＆インタラクション',
          items: [
            'TypeScript',
            'React',
            'Three.js / WebGL',
            'GSAP & ScrollTrigger',
            'GLSL シェーダー',
            'Tailwind CSS',
          ],
        },
        {
          group: 'バックエンド＆データ',
          items: [
            'Node.js',
            'Express',
            'PostgreSQL',
            'REST & GraphQL API',
            '認証基盤',
            '状態管理',
          ],
        },
        {
          group: 'インターフェース＆ツール',
          items: [
            'デザインシステム',
            'タイポグラフィ',
            'モーション試作',
            'Vite',
            'Git',
            'パフォーマンス',
          ],
        },
      ],
      interestsHeading: '対象領域',
      interests: [
        'リアルタイム WebGL グラフィックス',
        'UI コンポーネント設計',
        'データビジュアライゼーション',
        '多言語タイポグラフィ',
      ],
    },
    contact: {
      sectionIndex: '03. 連絡先',
      eyebrow: '連絡先',
      heading: '連絡先とリンク',
      subtext:
        'メールアドレスおよび外部プロフィールの案内。',
      copyEmail: 'メールをコピー',
      copied: 'コピーしました',
      emailNoticePrefix: 'メールアドレス:',
      channelPrivateNotice:
        'このリンクは現在公開されていません。',
      backToTop: '先頭へ戻る',
      channelLabels: {
        email: 'メール',
        github: 'GitHub',
        linkedin: 'LinkedIn',
        telegram: 'Telegram',
        other: 'Web / X',
      },
    },
    webglFallback: {
      reloadButton: '再読み込み',
    },
  },
  fa: {
    metaTitle: 'RAKHMANALIYEV PORTFOLIO — آرشیو پروژه‌های دیجیتال',
    loaderAria: 'در حال بارگذاری RAKHMANALIYEV PORTFOLIO',
    loaderAudioHint: 'برای فعال‌سازی صدای محیط کلیک کنید',
    navAria: 'ناوبری اصلی',
    menuAria: 'منوی ناوبری',
    openMenuAria: 'باز کردن منوی ناوبری',
    closeMenuAria: 'بستن منوی ناوبری',
    returnToTopAria: 'بازگشت به بالا',
    soundEnableAria: 'فعال کردن صدای باد محیط',
    soundMuteAria: 'بی‌صدا کردن صدای باد محیط',
    languageSelectorAria: 'انتخاب زبان',
    nav: {
      hero: 'نمای کلی',
      projects: 'پروژه‌ها',
      about: 'اطلاعات',
      contact: 'تماس',
      viewWork: 'آرشیو',
    },
    hero: {
      developerName: 'RAKHMANALIYEV',
      exhibitionLabel: 'آرشیو پروژه‌ها',
      role: 'آثار تکمیل‌شده',
      headline: 'نمایشگاه دیجیتال پروژه‌های تکمیل‌شده وب.',
      headlineLines: [
        'نمایشگاه دیجیتال',
        'پروژه‌های تکمیل‌شده وب.',
      ],
      subheadline:
        'مجموعه‌ای از وب‌اپلیکیشن‌ها، پژوهش‌های WebGL و سیستم‌های رابط کاربری.',
      primaryCta: 'پروژه‌های منتخب',
      secondaryCta: 'تماس',
      scrollCue: 'اسکرول کنید یا کلید ↓ / S را بزنید',
      scrollCueAria: 'رفتن به بخش پروژه‌ها',
    },
    projects: {
      sectionIndex: '۰۱. پروژه‌های منتخب',
      heading: 'آثار تکمیل‌شده',
      archiveCaption:
        'پروژه‌های تحت مرورگر در حوزه‌های گرافیک WebGL، سیستم‌های رابط کاربری و وب‌اپلیکیشن‌های فول‌استک.',
      filterAria: 'پالایش پروژه‌ها بر اساس دسته‌بندی',
      categories: {
        All: 'همه',
        'WebGL / Interactive': 'WebGL / تعاملی',
        'Full-Stack': 'فول‌استک',
        'Design Systems': 'سیستم‌های طراحی',
      },
      stackAria: 'فناوری‌ها',
      openLive: 'باز کردن پروژه',
      details: 'نمای کلی',
      viewProject: 'باز کردن پروژه',
      github: 'کد منبع',
      inspectAriaPrefix: 'مشاهده نمای کلی پروژه:',
      openLiveAriaPrefix: 'باز کردن پروژه:',
    },
    modal: {
      closeAria: 'بستن نمای کلی پروژه',
      openLiveProject: 'باز کردن پروژه',
      githubRepository: 'کد منبع',
      archiveNote:
        'خلاصه پروژه و اجزای فنی آن در بالا فهرست شده‌اند.',
    },
    about: {
      sectionIndex: '۰۲. اطلاعات',
      heading: 'نمای کلی فنی',
      bio: [
        'این آرشیو شامل پروژه‌های تکمیل‌شده تحت مرورگر در زمینه‌های گرافیک سه‌بعدی، مهندسی رابط کاربری و توسعه فول‌استک وب است.',
        'هر پروژه بر پایه ماژول‌های TypeScript، چیدمان واکنش‌گرا و تایپوگرافی یکنواخت در اندازه‌های مختلف صفحه پیاده‌سازی شده است.',
      ],
      philosophyHeading: 'یادداشت‌های پیاده‌سازی',
      philosophy: [
        {
          index: '۰۱',
          title: 'ساختار',
          detail:
            'کدبیس‌های TypeScript با مرزهای مشخص وضعیت و اجزای ماژولار.',
        },
        {
          index: '۰۲',
          title: 'حرکت',
          detail:
            'گذارهای هماهنگ با اسکرول و صحنه‌های WebGL بدون ایجاد حواس‌پرتی در مطالعه محتوا.',
        },
        {
          index: '۰۳',
          title: 'دسترس‌پذیری',
          detail:
            'اندازه‌بندی واکنش‌گرا، ناوبری با صفحه‌کلید و پشتیبانی از تنظیمات کاهش حرکت.',
        },
      ],
      skillsHeading: 'فناوری‌ها',
      skillGroups: [
        {
          group: 'فرانت‌اند و فضاهای تعاملی',
          items: [
            'TypeScript',
            'React',
            'Three.js / WebGL',
            'GSAP & ScrollTrigger',
            'شیدرهای GLSL',
            'Tailwind CSS',
          ],
        },
        {
          group: 'بک‌اند و داده‌ها',
          items: [
            'Node.js',
            'Express',
            'PostgreSQL',
            'REST & GraphQL API',
            'احراز هویت',
            'مدیریت وضعیت',
          ],
        },
        {
          group: 'رابط کاربری و ابزارها',
          items: [
            'سیستم‌های طراحی',
            'تایپوگرافی',
            'نمونه‌سازی حرکت',
            'Vite',
            'Git',
            'کارایی',
          ],
        },
      ],
      interestsHeading: 'حوزه‌ها',
      interests: [
        'گرافیک بلادرنگ WebGL',
        'معماری اجزای رابط کاربری',
        'بصری‌سازی داده‌ها',
        'تایپوگرافی چندزبانه',
      ],
    },
    contact: {
      sectionIndex: '۰۳. تماس',
      eyebrow: 'تماس',
      heading: 'تماس و پیوندها',
      subtext:
        'نشانی ایمیل و پیوندهای پروفایل‌های بیرونی.',
      copyEmail: 'رونوشت ایمیل',
      copied: 'رونوشت شد',
      emailNoticePrefix: 'نشانی ایمیل:',
      channelPrivateNotice:
        'این پیوند به‌صورت عمومی درج نشده است.',
      backToTop: 'بازگشت به بالا',
      channelLabels: {
        email: 'ایمیل',
        github: 'GitHub',
        linkedin: 'LinkedIn',
        telegram: 'Telegram',
        other: 'وب‌سایت / X',
      },
    },
    webglFallback: {
      reloadButton: 'بارگذاری مجدد',
    },
  },
};

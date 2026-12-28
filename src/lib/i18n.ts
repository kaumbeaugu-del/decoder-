export type AppLanguage = 'en' | 'sw';

export const LANG_STORAGE_KEY = 'my_decoder_lang_v1';

export interface Translations {
  decoder: string;
  chart: string;
  history: string;
  settings: string;
  methods: string;
  language: string;
  update: string;
  contactSupport: string;
  about: string;
  guide: string;
  decode: string;
  encode: string;
  paste: string;
  sample: string;
  swap: string;
  clear: string;
  copy: string;
  copied: string;
  share: string;
  skip: string;
  next: string;
  back: string;
  finish: string;
  useMethod: string;
  activeMethod: string;
  openMenu: string;
  explainMethods: string;
  cipherMethodLabel: string;
  installApp: string;
}

export const I18N: Record<AppLanguage, Translations> = {
  en: {
    decoder: 'Decoder',
    chart: 'Chart',
    history: 'History',
    settings: 'Settings',
    methods: 'Encode Methods',
    language: 'Language',
    update: 'Update',
    contactSupport: 'Contact & Support',
    about: 'About',
    guide: 'How to Use Guide',
    decode: 'Decode',
    encode: 'Encode',
    paste: 'Paste',
    sample: 'Sample',
    swap: 'Swap',
    clear: 'Clear',
    copy: 'Copy',
    copied: 'Copied',
    share: 'Share',
    skip: 'Skip',
    next: 'Next',
    back: 'Back',
    finish: 'Start Using App',
    useMethod: 'Use this method',
    activeMethod: 'Selected',
    openMenu: 'Open menu',
    explainMethods: 'Explain all',
    cipherMethodLabel: 'Cipher Method',
    installApp: 'Install App',
  },
  sw: {
    decoder: 'Kisimbuzi',
    chart: 'Jedwali',
    history: 'Historia',
    settings: 'Mipangilio',
    methods: 'Njia za Kuficha',
    language: 'Lugha',
    update: 'Sasisha',
    contactSupport: 'Mawasiliano & Msaada',
    about: 'Kuhusu',
    guide: 'Mwongozo wa Matumizi',
    decode: 'Simbua',
    encode: 'Ficha',
    paste: 'Bandika',
    sample: 'Mfano',
    swap: 'Badili',
    clear: 'Futa',
    copy: 'Nakili',
    copied: 'Imenakiliwa',
    share: 'Shiriki',
    skip: 'Ruka',
    next: 'Inayofuata',
    back: 'Rudi',
    finish: 'Anza Kutumia',
    useMethod: 'Tumia njia hii',
    activeMethod: 'Imechaguliwa',
    openMenu: 'Fungua menyu',
    explainMethods: 'Eleza zote',
    cipherMethodLabel: 'Njia ya Kuficha',
    installApp: 'Sakinisha App',
  },
};

export function loadSavedLanguage(): AppLanguage {
  if (typeof window === 'undefined') return 'en';
  try {
    const val = window.localStorage.getItem(LANG_STORAGE_KEY);
    return val === 'sw' ? 'sw' : 'en';
  } catch {
    return 'en';
  }
}

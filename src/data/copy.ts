import type { Kind, Status } from './works';

export type Language = 'en' | 'ja';

const en = {
  title: 'Hikaru Gyoji | Software engineer',
  nav: { apps: 'Apps', experience: 'Experience', earlier: 'Earlier work', contact: 'Contact' },
  menu: 'Menu',
  close: 'Close',
  language: 'Language',
  skip: 'Skip to content',
  hero: {
    name: 'Hikaru Gyoji',
    role: 'Software engineer in Vancouver',
    /** The character in the middle is a button that calls the stars together. */
    lead: ['My first name, ', ', means light, so I turned my apps into stars. Seven are live on the App\u00a0Store and Google\u00a0Play. I design, build, and run them all.'],
    gather: 'Watch the stars form the character 光',
    apps: 'See the apps',
    contact: 'Get in touch',
    caption: 'Stars and mountains as seen from Canada Place, Vancouver, at 6:14 p.m. on December 26, 2026',
  },
  apps: { heading: 'Seven live apps', built: 'How it’s built', website: 'Website', screen: (name: string) => `${name} on a phone` },
  dipper: { label: 'Apps in the Big Dipper' },
  experience: {
    title: 'Experience',
    intro: 'In Go, the marked points on the board are called stars. These are my moves so far.',
    now: 'Now',
    board: 'A Go board with five numbered stones on its star points',
  },
  skills: {
    title: 'Skills',
    certifications: 'Certifications',
    all: (n: number) => `Show all ${n}`,
    fewer: 'Show fewer',
    rows: [
      ['Front end', 'TypeScript, React, Next.js, Vue'],
      ['Mobile', 'React Native, Expo, Flutter, Swift, Unity'],
      ['Backend', 'Cloudflare Workers, Supabase, Node.js, Python, SQL'],
      ['Infrastructure', 'AWS, Docker'],
      ['Product', 'UI design, in-app purchases, ads, store releases'],
    ],
    sky: 'How this sky is made',
    skyPoints: [
      '21,224 real stars from the Hipparcos catalogue, placed as seen from Vancouver at 6:14 p.m. on December 26, 2026',
      'Mountains from open elevation data, seen from Canada Place',
      'An aurora calculated pixel by pixel in a shader. The stars, cards, and Go board are drawn live, too, with three.js and GLSL',
      'Lower resolution on slower devices, and still pictures for anyone who prefers less motion',
    ],
  },
  products: { title: 'One in the works, four retired', intro: 'An app I am rebuilding and four products I have wrapped up, on the five stars of Cassiopeia.' },
  status: { building: 'In development', ended: 'Ended' } as Record<Status, string>,
  earlier: { title: 'Earlier work', intro: 'Websites, first apps, stickers, and flyers from the early years, along the back of Draco, the dragon.', list: 'Earlier work' },
  kinds: { web: 'Web', app: 'App', illustration: 'Illustration', design: 'Design' } as Record<Kind, string>,
  contact: {
    title: 'Get in touch',
    intro: 'Polaris hardly moves all night, so it is easy to find. You can always reach me here.',
    name: 'Name',
    email: 'Email',
    message: 'Message',
    send: 'Send message',
    sending: 'Sending…',
    sent: 'Your message is on its way. Thank you.',
    failed: 'The message could not be sent. Check your connection and try again.',
  },
  footer: {
    credits: 'Star positions: the Hipparcos Catalogue (ESA, 1997). Mountains: Terrain Tiles by Mapzen, with data from Natural Resources Canada (Open Government Licence – Canada), USGS, NASA, and NOAA. Rabbit and crates: Kenney (CC0).',
    made: 'Designed and built by Hikaru Gyoji.',
  },
};

const ja: typeof en = {
  title: '行事 光 | ソフトウェアエンジニア',
  nav: { apps: 'アプリ', experience: '経歴', earlier: 'これまでの制作', contact: 'お問い合わせ' },
  menu: 'メニュー',
  close: '閉じる',
  language: '言語',
  skip: '本文へ移動',
  hero: {
    name: '行事 光',
    role: 'バンクーバーのソフトウェアエンジニア',
    lead: ['名前は「', '」。だから、作ったアプリを星にしました。App\u00a0Store と Google\u00a0Play で公開中の7つは、企画から運営まで、すべて一人で手がけています。'],
    gather: '星が集まって「光」の字になるのを見る',
    apps: 'アプリを見る',
    contact: 'お問い合わせ',
    caption: '星と山は、2026年12月26日18時14分にカナダ・プレイスから見える、実際の位置です。',
  },
  apps: { heading: '公開中の7つのアプリ', built: '技術のポイント', website: '公式サイト', screen: (name: string) => `${name} の画面` },
  dipper: { label: '北斗七星に並べたアプリ' },
  experience: {
    title: '経歴',
    intro: '碁盤の黒い点は「星」と呼びます。ここまでの五手です。',
    now: '現在',
    board: '星の位置に、番号の付いた石が5つ置かれた碁盤',
  },
  skills: {
    title: 'スキル',
    certifications: '資格',
    all: (n: number) => `${n}件すべて見る`,
    fewer: '表示を減らす',
    rows: [
      ['フロントエンド', 'TypeScript, React, Next.js, Vue'],
      ['モバイル', 'React Native, Expo, Flutter, Swift, Unity'],
      ['バックエンド', 'Cloudflare Workers, Supabase, Node.js, Python, SQL'],
      ['インフラ', 'AWS, Docker'],
      ['プロダクト', 'UI デザイン、アプリ内課金、広告、ストア公開'],
    ],
    sky: 'この星空のしくみ',
    skyPoints: [
      '星は、ヒッパルコス星表にある実在の21,224個。2026年12月26日18時14分のバンクーバーの空に合わせて配置',
      '山は、公開されている標高データから作成。カナダ・プレイスからの眺め',
      'オーロラは、シェーダーで1画素ずつ計算。星もカードも碁盤も、three.js と GLSL でその場で描画',
      '処理が重い端末では解像度を下げ、動きを減らす設定の方には静止画を表示',
    ],
  },
  products: { title: '開発中の1つと、終えた4つ', intro: '作り直しているアプリと、終了したプロダクト。カシオペヤ座の5つの星に並べました。' },
  status: { building: '開発中', ended: '終了' },
  earlier: { title: 'これまでの制作', intro: 'サイト、最初のころのアプリ、スタンプ、チラシなど。りゅう座の背中に並べました。', list: 'これまでの制作の一覧' },
  kinds: { web: 'ウェブ', app: 'アプリ', illustration: 'イラスト', design: 'デザイン' },
  contact: {
    title: 'お問い合わせ',
    intro: '北極星は、一晩中ほとんど動きません。ご連絡は、いつでもここへどうぞ。',
    name: 'お名前',
    email: 'メールアドレス',
    message: 'メッセージ',
    send: '送信する',
    sending: '送信中…',
    sent: '送信しました。ありがとうございます。',
    failed: '送信できませんでした。通信状況を確認して、もう一度お試しください。',
  },
  footer: {
    credits: '星の位置: ヒッパルコス星表（ESA、1997年）。山の形: Mapzen の Terrain Tiles（カナダ天然資源省〔Open Government Licence – Canada〕、USGS、NASA、NOAA のデータを含む）。うさぎと箱: Kenney（CC0）。',
    made: 'デザインと開発: 行事 光',
  },
};

export const copy = { en, ja };

export const profiles = [
  ['GitHub', 'https://github.com/HikaruGyoji'],
  ['LinkedIn', 'https://www.linkedin.com/in/hikarugyoji'],
  ['X', 'https://x.com/hikarugyoji'],
  ['Instagram', 'https://www.instagram.com/hikarugyoji'],
] as const;

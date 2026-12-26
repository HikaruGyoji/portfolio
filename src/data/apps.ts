import type { StarName } from '../sky/catalog';
import type { Localized } from './profile';

export interface App {
  id: string;
  name: Localized;
  star: StarName;
  tagline: Localized;
  text: Localized;
  /** Engineering details worth a look. */
  points: Localized[];
  stack: string;
  /** Icon file, still picture for the quiet view, and whether that picture is landscape. */
  icon: string;
  still: Localized;
  wide?: true;
  appStoreId: number;
  playId: string;
  site?: Localized;
  /** Light around the phone, and the tint of the star itself. */
  color: string;
  light: string;
}

const same = (value: string): Localized => ({ en: value, ja: value });
const stills = (name: string): Localized => ({ en: `${name}-en`, ja: `${name}-ja` });

/** Seven live apps, seven stars: from the bowl of the Big Dipper to the end of its handle. */
export const apps: App[] = [
  {
    id: 'hiiter',
    name: same('HIITer'),
    star: 'Dubhe',
    tagline: { en: 'Start with just 20 seconds.', ja: 'まずは、20秒だけ。' },
    text: {
      en: 'An interval timer that alternates exercise and rest. Follow along with the videos or build your own workout from your favorite moves.',
      ja: '運動と休憩を交互に繰り返すインターバルタイマー。お手本の動きに合わせて体を動かしたり、好きな種目で自分だけのメニューを組んだりできます。',
    },
    points: [
      { en: 'A timer engine that stays accurate even when the app is busy', ja: '処理が重いときも時間がずれないタイマーを設計' },
      { en: 'More than 700 automated tests', ja: '700件を超える自動テスト' },
    ],
    stack: 'React Native, Expo, SQLite, Zustand, RevenueCat',
    icon: 'hiiter',
    still: stills('hiiter'),
    appStoreId: 6847835544,
    playId: 'com.hiiter.app',
    site: { en: 'https://www.hiiter.jp/en/', ja: 'https://www.hiiter.jp/app/' },
    color: '#f47668',
    light: '#ff9d90',
  },
  {
    id: 'kanau',
    name: same('Kanau'),
    star: 'Merak',
    tagline: { en: 'Collect 100 things you want to do in life.', ja: '人生でやりたい100のことを、カードに。' },
    text: {
      en: 'Open a pack and save the cards that catch your eye. Build a bucket list of places to visit and things to try, then add photos and notes as you check them off.',
      ja: 'いつか見たい景色、挑戦したいこと。パックを開いて心に残ったカードを集めると、自分だけのリストができあがります。叶えた日には、写真や言葉で思い出を残せます。',
    },
    points: [
      { en: 'Foil cards that react to tilt, drawn live with custom Skia shaders', ja: '傾けると光るカードを、Skia の自作シェーダーでリアルタイムに描画' },
      { en: 'iCloud backup through a native module written in Swift', ja: 'Swift で書いたネイティブモジュールで iCloud にバックアップ' },
    ],
    stack: 'React Native, Expo, Skia, Swift',
    icon: 'kanau',
    still: stills('kanau'),
    appStoreId: 6842822320,
    playId: 'com.hiiter.kanau',
    site: { en: 'https://kanau.hiiter.jp/en/', ja: 'https://kanau.hiiter.jp/' },
    color: '#827bc6',
    light: '#b4adff',
  },
  {
    id: 'hiramevo',
    name: same('Hiramevo'),
    star: 'Phecda',
    tagline: { en: 'Where could this idea go?', ja: 'ひらめきを、進化させる。' },
    text: {
      en: 'Keep passing thoughts in one notebook. Leave the sorting to AI, see what happens when you combine ideas, and make a plan for the one you want to try.',
      ja: '思いついたら、ひとまずここに。たまったメモの整理はAIに頼めます。メモを組み合わせて別の案を考えたり、気に入った案から計画を立てたりできるアイデア帳です。',
    },
    points: [
      { en: 'An Apple Watch app and a Home Screen widget written in Swift', ja: 'Apple Watch アプリとホーム画面ウィジェットを Swift で実装' },
      { en: 'AI backend on Cloudflare Workers with rate limits and usage credits', ja: 'AI のサーバーは Cloudflare Workers。回数制限とクレジット管理も実装' },
    ],
    stack: 'React Native, Expo, Swift, Cloudflare Workers, Hono, D1',
    icon: 'hiramevo',
    still: stills('hiramevo'),
    appStoreId: 6837009433,
    playId: 'com.hiiter.hiramevo',
    site: same('https://hiramevo.com/'),
    color: '#4f5fe8',
    light: '#9aa6ff',
  },
  {
    id: 'pace',
    name: same('PACE.'),
    star: 'Megrez',
    tagline: { en: 'Three-second sentence drills. Build an instinct for English.', ja: '3秒で瞬間英作文。英語を、反射に。' },
    text: {
      en: 'A speaking trainer built around three-second sentence prompts. Repeat at your own pace and develop the reflex to speak before overthinking.',
      ja: '考える前に、口から出る。3秒で答える瞬間英作文を、自分のペースで繰り返しながら、英語を反射で話す力を育てるスピーキングトレーニングアプリです。',
    },
    points: [{ en: '1,800 sentences with 7,200 audio clips', ja: '1,800の例文に、7,200件の音声' }],
    stack: 'React Native, Expo, RevenueCat',
    icon: 'pace',
    still: same('pace-home'),
    appStoreId: 6825985844,
    playId: 'com.hiiter.pace',
    site: same('https://pace.hiiter.jp/'),
    color: '#1d77f0',
    light: '#8cc4ff',
  },
  {
    id: 'pace-ko',
    name: { en: 'PACE. Korean', ja: 'PACE. 韓国語' },
    star: 'Alioth',
    tagline: { en: 'Find the words in Korean, in three seconds.', ja: 'とっさのひと言を、韓国語で。' },
    text: {
      en: 'Read a Japanese prompt, say it in Korean, then listen to the example. Practice everyday conversations and travel phrases at your own pace.',
      ja: '日本語を見たら、3秒で韓国語にして声に出す。お手本の音声を聞いて、もう一度。旅行や日常会話で使うフレーズを、自分のペースで繰り返し練習できます。',
    },
    points: [{ en: 'Two apps from one codebase: PACE. and PACE. Korean share the same engine', ja: 'PACE. と同じコードから、2つのアプリを作り分け' }],
    stack: 'React Native, Expo, RevenueCat',
    icon: 'pace-ko',
    still: same('pace-ko-home'),
    appStoreId: 6846599153,
    playId: 'com.hiiter.pace.korean',
    site: same('https://pace.hiiter.jp/ko/'),
    color: '#ed3859',
    light: '#ff9ab0',
  },
  {
    id: 'wobbly',
    name: { en: 'Wobbly Animal Delivery', ja: 'よたよた どうぶつ便' },
    star: 'Mizar',
    tagline: { en: 'A tilt-to-carry, nail-biting cute delivery game.', ja: 'かたむけて運ぶ、ハラハラかわいいおとどけゲーム' },
    text: {
      en: 'Tilt your phone to keep a wobbly stack steady and deliver it to the animals. A cute balance game across 5 areas and 50 stages.',
      ja: 'スマホをかたむけて、つみあげた荷物のバランスをとりながら、どうぶつたちへおとどけ。5つのエリア・50ステージを旅する、かわいくてハラハラするバランスゲームです。',
    },
    points: [
      { en: 'All 50 stages are assembled in code from short definitions', ja: '50ステージすべてを、短い設計データからコードで組み立て' },
      { en: 'An autopilot plays the stages to check that each one can be cleared', ja: '自動操縦のプログラムが実際に遊び、クリアできるかを確認' },
    ],
    stack: 'Unity, C#',
    icon: 'wobbly',
    still: same('wobbly'),
    wide: true,
    appStoreId: 6829510782,
    playId: 'com.hiiter.wobblyanimaldelivery',
    site: same('https://wobbly.hiiter.jp/'),
    color: '#e8743b',
    light: '#ffbe8f',
  },
  {
    id: 'rakuwari',
    name: { en: 'Rakuwari', ja: 'ラクわり' },
    star: 'Alkaid',
    tagline: { en: 'Split trip expenses across currencies.', ja: '旅の立て替え、通貨が違ってもまとめて精算。' },
    text: {
      en: 'You paid for the hotel in yen. A friend picked up dinner in dollars. Log each expense in the currency it was paid in, and Rakuwari works out who owes whom, in the one currency you choose.',
      ja: 'ホテル代は私が円で、食事代は友だちがドルで。支払った通貨のまま記録すると、選んだ通貨にまとめて換算し、誰が誰にいくら払えばいいかを自動で計算します。',
    },
    points: [
      { en: 'A shared link lets the whole group edit one calculation', ja: 'リンクひとつで、グループ全員が同じ計算を編集' },
    ],
    stack: 'Flutter, Riverpod, Supabase',
    icon: 'rakuwari',
    still: stills('rakuwari'),
    appStoreId: 6753788004,
    playId: 'com.hiiter.rakuwari',
    color: '#2b66d9',
    light: '#94b8ff',
  },
];

export const storeLinks = ({ appStoreId, playId }: App) => ({
  apple: `https://apps.apple.com/app/id${appStoreId}`,
  google: `https://play.google.com/store/apps/details?id=${playId}`,
});

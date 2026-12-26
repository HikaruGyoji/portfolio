import type { StarName } from '../sky/catalog';
import type { Localized } from './profile';

export type Kind = 'web' | 'app' | 'illustration' | 'design';
export type Status = 'building' | 'ended';

export interface Work {
  star: StarName;
  name: Localized;
  text: Localized;
  image: string;
  href?: string;
  kind?: Kind;
  status?: Status;
}

const same = (value: string): Localized => ({ en: value, ja: value });
const here = (path: string) => `${import.meta.env.BASE_URL}static/${path}`;

/** One product being rebuilt and four that have ended, on the five stars of Cassiopeia. */
export const products: Work[] = [
  {
    star: 'Segin',
    name: { en: 'Wasureboushi', ja: 'わすれぼうし' },
    text: { en: 'Reminds you what to bring before you leave home. I am rebuilding it for iPhone and Android.', ja: '出かける前に、持ち物をお知らせ。iPhone と Android 向けに作り直しています。' },
    image: here('works/wasureboushi.webp'),
    status: 'building',
  },
  {
    star: 'Ruchbah',
    name: same('Ima Focus Todo'),
    text: { en: 'A to-do app with app blocking and Pomodoro sessions, for today only.', ja: 'アプリブロックとポモドーロで「今」に没頭するTODO。' },
    image: here('works/ima.webp'),
    status: 'ended',
  },
  {
    star: 'Navi',
    name: same('IdeaBank'),
    text: { en: 'A simple place to capture and organize ideas, on any device.', ja: 'どの端末でも使える、シンプルなアイデア管理。' },
    image: here('works/ideabank.webp'),
    status: 'ended',
  },
  {
    star: 'Schedar',
    name: same('VocaBoost'),
    text: { en: 'Vocabulary practice on the web and on phones.', ja: 'ウェブとスマホで使える単語学習。' },
    image: here('thumbs/vocaboost.webp'),
    status: 'ended',
  },
  {
    star: 'Caph',
    name: { en: 'HIITer, first version', ja: 'HIITer（初代）' },
    text: { en: 'HIIT on the web, before today’s app.', ja: '今のアプリの前に作った、HIIT のウェブアプリ。' },
    image: here('thumbs/hiiter.webp'),
    status: 'ended',
  },
];

/** Earlier work, along the back of Draco. */
export const earlier: Work[] = [
  { star: 'Giausar', kind: 'web', name: same('Nature Coffee'), text: { en: 'Top page for a café', ja: 'カフェのトップページ' }, image: here('thumbs/nature-coffee.webp') },
  { star: 'Kappa Draconis', kind: 'web', name: same('FUTURE'), text: { en: 'Small corporate website', ja: '小規模な会社のホームページ' }, image: here('thumbs/future.webp') },
  { star: 'Thuban', kind: 'web', name: same('JDC'), text: { en: 'Special site for a seminar', ja: 'セミナー用のウェブサイト' }, image: here('thumbs/jdc.webp') },
  { star: 'Edasich', kind: 'web', name: same('GYM ENG'), text: { en: 'Mobile-first gym website', ja: 'スマホにも対応したジムのサイト' }, image: here('thumbs/gymeng.webp') },
  { star: 'Theta Draconis', kind: 'web', name: same('Space World'), text: { en: 'Game website', ja: 'ゲームのサイト' }, image: here('thumbs/spaceworld.webp') },
  { star: 'Athebyne', kind: 'web', name: same('GYO DESIGN'), text: { en: 'Eight-page corporate website', ja: 'デザイン会社のホームページ' }, image: here('thumbs/gyo-design.webp') },
  {
    star: 'Aldhibah', kind: 'app', name: { en: 'Pocket Money TODO', ja: 'おこづかい TODO' },
    text: { en: 'Finish tasks, earn virtual pocket money', ja: 'タスクをこなすと、おこづかいが貯まる' },
    image: here('thumbs/pocket_money_todo.webp'), href: here('img/app/pocket_money_todo.png'),
  },
  {
    star: 'Omega Draconis', kind: 'app', name: { en: 'News & Weather', ja: 'ニュース & 天気' },
    text: { en: 'Today’s news and weather', ja: 'ニュースと天気を表示' },
    image: here('thumbs/news.webp'), href: here('img/app/news.gif'),
  },
  {
    star: 'Dziban', kind: 'app', name: { en: 'Search Movie', ja: '映画検索' },
    text: { en: 'Look up films and TV shows', ja: '映画とテレビ番組を検索' },
    image: here('thumbs/movie.webp'), href: here('img/app/movie.gif'),
  },
  {
    star: 'Batentaban', kind: 'app', name: { en: 'Memo App', ja: 'メモアプリ' },
    text: { en: 'A simple memo app', ja: 'シンプルなメモアプリ' },
    image: here('thumbs/memoapp.webp'), href: here('img/app/memoapp.gif'),
  },
  {
    star: 'Tyl', kind: 'illustration', name: { en: 'Super cute sea creatures', ja: '超かわいい海の生き物たち' },
    text: { en: 'Stickers for LINE', ja: 'LINE スタンプ' },
    image: here('thumbs/sea-creature.webp'), href: 'https://store.line.me/stickershop/product/23031136/ja',
  },
  {
    star: 'Altais', kind: 'illustration', name: { en: 'Mikan', ja: 'みかん' },
    text: { en: 'An orange I felt like drawing', ja: 'なんとなく描いてみたみかん' },
    image: here('thumbs/mikan.webp'), href: here('img/illustration/mikan.png'),
  },
  {
    star: 'Grumium', kind: 'design', name: { en: 'Business card', ja: '個人名刺' },
    text: { en: 'My own card', ja: '自分の名刺' },
    image: here('thumbs/business-card.webp'), href: 'https://hikarugyoji.github.io/business-card/',
  },
  {
    star: 'Kuma', kind: 'design', name: { en: 'Business card 2', ja: '個人名刺 2' },
    text: { en: 'For a personal trainer', ja: 'パーソナルトレーナーの名刺' },
    image: here('thumbs/business-card-2.webp'), href: 'https://hikarugyoji.github.io/business-card-2/',
  },
  {
    star: 'Rastaban', kind: 'design', name: { en: 'Sutekina Camp', ja: '素敵なキャンプ' },
    text: { en: 'Campground flyer', ja: 'キャンプ場のチラシ' },
    image: here('thumbs/sutekinacamp.webp'), href: here('img/design/sutekinacamp.png'),
  },
  {
    star: 'Eltanin', kind: 'design', name: { en: 'Uminoie', ja: '海の家' },
    text: { en: 'Beach house flyer', ja: '海の家のチラシ' },
    image: here('thumbs/uminoie.webp'), href: here('img/design/uminoie.png'),
  },
];

export type Localized = { en: string; ja: string };

/** Five moves on the board, oldest first. */
export const timeline: { year?: string; title: Localized; description: Localized; now?: true }[] = [
  {
    year: '2021',
    title: { en: 'Master’s degree, Tokyo University of Science', ja: '東京理科大学大学院 修了' },
    description: { en: 'Research on AI, mainly computer vision.', ja: 'AI の応用、主にコンピュータビジョンを研究。' },
  },
  {
    year: '2021',
    title: { en: 'Infrastructure engineer, SoftBank', ja: 'インフラエンジニア、ソフトバンク' },
    description: { en: 'Ran and maintained customer management systems.', ja: '顧客管理システムの運用・保守を担当。' },
  },
  {
    year: '2021–2023',
    title: { en: 'Front-end engineer and designer', ja: 'フロントエンドエンジニア / デザイナー' },
    description: { en: 'Designed and built responsive web apps with React and TypeScript.', ja: 'React と TypeScript で、レスポンシブな Web アプリを設計・開発。' },
  },
  {
    year: '2024–2026',
    title: { en: 'Senior front-end engineer', ja: 'シニアフロントエンドエンジニア' },
    description: { en: 'Built apps for scientists, with clear interfaces and rich data visualization.', ja: '科学者向けのアプリを開発。直感的な画面と、高度なデータ可視化に注力。' },
  },
  {
    now: true,
    title: { en: 'Independent app developer, HIITer', ja: '個人アプリ開発者、HIITer' },
    description: { en: 'Planning, design, development, payments, and releases for seven apps.', ja: '7つのアプリの企画、デザイン、開発、課金、ストア公開まで。' },
  },
];

export const certifications: { year: number; name: Localized; issuer: Localized; highlight?: true }[] = [
  {
    "year": 2026,
    "name": {
      "en": "Nidan in Go Qualified",
      "ja": "囲碁二段"
    },
    "issuer": {
      "en": "The Nihon Ki-in",
      "ja": "日本棋院"
    }
  },
  {
    "year": 2026,
    "name": {
      "en": "EIKEN Grade Pre-1",
      "ja": "実用英語技能検定 準1級"
    },
    "issuer": {
      "en": "EIKEN",
      "ja": "公益財団法人 日本英語検定協会"
    }
  },
  {
    "year": 2026, "highlight": true,
    "name": {
      "en": "TOEIC Listening & Reading Score 865",
      "ja": "TOEIC Listening & Reading 865点"
    },
    "issuer": {
      "en": "The Institute for International Business Communication",
      "ja": "一般財団法人 国際ビジネスコミュニケーション協会"
    }
  },
  {
    "year": 2024,
    "name": {
      "en": "TOEIC Listening & Reading Score 815",
      "ja": "TOEIC Listening & Reading 815点"
    },
    "issuer": {
      "en": "The Institute for International Business Communication",
      "ja": "一般財団法人 国際ビジネスコミュニケーション協会"
    }
  },
  {
    "year": 2023,
    "name": {
      "en": "Shodan in Go Qualified",
      "ja": "囲碁初段"
    },
    "issuer": {
      "en": "The Nihon Ki-in",
      "ja": "日本棋院"
    }
  },
  {
    "year": 2023,
    "name": {
      "en": "Grade 1 in Go Qualified",
      "ja": "囲碁1級"
    },
    "issuer": {
      "en": "The Nihon Ki-in",
      "ja": "日本棋院"
    }
  },
  {
    "year": 2022, "highlight": true,
    "name": {
      "en": "2nd grade Certified Skilled Worker of Web Design",
      "ja": "ウェブデザイン検定2級"
    },
    "issuer": {
      "en": "Association for Net Skills Promotion and Certification",
      "ja": "インターネットスキル認定普及協会"
    }
  },
  {
    "year": 2020, "highlight": true,
    "name": {
      "en": "JDLA Deep Learning for GENERAL",
      "ja": "G検定"
    },
    "issuer": {
      "en": "Japan Deep Learning Association",
      "ja": "一般社団法人日本ディープラーニング協会"
    }
  },
  {
    "year": 2018, "highlight": true,
    "name": {
      "en": "Stanford University Machine Learning course on Coursera certificate",
      "ja": "スタンフォード大学機械学習コース（Coursera）修了"
    },
    "issuer": {
      "en": "Stanford University",
      "ja": "スタンフォード大学"
    }
  },
  {
    "year": 2018,
    "name": {
      "en": "Senior Virtual Reality Specialist",
      "ja": "上級バーチャルリアリティ技術者"
    },
    "issuer": {
      "en": "The Virtual Reality Society of Japan",
      "ja": "日本バーチャルリアリティ学会"
    }
  },
  {
    "year": 2018,
    "name": {
      "en": "3rd grade Certified Skilled Worker of Financial Planning",
      "ja": "3級ファイナンシャル・プランニング技能士"
    },
    "issuer": {
      "en": "Kinzai Institute for Financial Affairs,Inc",
      "ja": "一般社団法人 金融財政事情研究会"
    }
  },
  {
    "year": 2018,
    "name": {
      "en": "JUPA Japan Psychology Proficiency Test Grade 2",
      "ja": "心理学検定 ２級"
    },
    "issuer": {
      "en": "Japanese Union of Psychological Associations",
      "ja": "日本心理学諸各会連合"
    }
  },
  {
    "year": 2017,
    "name": {
      "en": "Virtual Reality Specialist",
      "ja": "バーチャルリアリティ技術者"
    },
    "issuer": {
      "en": "The Virtual Reality Society of Japan",
      "ja": "日本バーチャルリアリティ学会"
    }
  },
  {
    "year": 2017, "highlight": true,
    "name": {
      "en": "Japan Statistics Society Certificate Grade 2",
      "ja": "統計検定2級"
    },
    "issuer": {
      "en": "Japan Statistical Society Certificate",
      "ja": "日本統計学会公式認定"
    }
  }
];


/* ---- 三方体育模拟数据 / mock third-party sports API ---- */
export const THIRD_PARTY_SCORES = {
  hot: [
    { league: '欧冠 / UCL',   status: 'live',     clock: "73'",     home: '皇家马德里', away: '拜仁慕尼黑', hs: 2,   as: 2   },
    { league: '世界杯 / WC',  status: 'live',     clock: "55'",     home: '巴西',       away: '阿根廷',     hs: 1,   as: 0   },
    { league: '英超 / EPL',   status: 'live',     clock: "67'",     home: '曼城',       away: '利物浦',     hs: 2,   as: 1   },
    { league: 'NBA',          status: 'live',     clock: 'Q3',      home: '湖人',       away: '凯尔特人',   hs: 54,  as: 58  },
  ],
  football: [
    { league: '英超 / EPL',         status: 'live',     clock: "67'",      home: '曼城',       away: '利物浦',     hs: 2,  as: 1   },
    { league: '西甲 / La Liga',     status: 'upcoming', clock: '明 03:00', home: '皇家马德里', away: '巴塞罗那',   hs: null, as: null },
    { league: '意甲 / Serie A',     status: 'finished', clock: 'FT',       home: '国际米兰',   away: '尤文图斯',   hs: 1,  as: 1   },
    { league: '德甲 / Bundesliga',  status: 'live',     clock: "40'",      home: '拜仁慕尼黑', away: '多特蒙德',   hs: 3,  as: 1   },
    { league: '法甲 / Ligue 1',     status: 'finished', clock: 'FT',       home: '巴黎圣日耳曼', away: '马赛',     hs: 2,  as: 0   },
    { league: '欧冠 / UCL',         status: 'live',     clock: "73'",      home: '皇家马德里', away: '拜仁慕尼黑', hs: 2,  as: 2   },
    { league: '世界杯 / WC',        status: 'live',     clock: "55'",      home: '巴西',       away: '阿根廷',     hs: 1,  as: 0   },
    { league: '中超 / CSL',         status: 'finished', clock: 'FT',       home: '上海海港',   away: '北京国安',   hs: 2,  as: 1   },
  ],
  basket: [
    { league: 'NBA', status: 'live',     clock: 'Q3', home: '湖人', away: '凯尔特人', hs: 54,  as: 58  },
    { league: 'NBA', status: 'finished', clock: 'FT', home: '勇士', away: '掘金',     hs: 112, as: 108 },
  ],
  esport: [
    { league: 'KPL', status: 'live',     clock: 'BO7 1-2', home: '成都AG', away: 'KSG', hs: 1, as: 2 },
    { league: 'LPL', status: 'finished', clock: '完',       home: 'JDG',    away: 'BLG', hs: 2, as: 0 },
  ],
};
export const THIRD_PARTY_STANDINGS = {
  epl: [
    { rank: 1, team: '阿森纳',   w: 18, d: 6, l: 2,  pts: 60 },
    { rank: 2, team: '利物浦',   w: 17, d: 5, l: 4,  pts: 56 },
    { rank: 3, team: '曼城',     w: 16, d: 6, l: 4,  pts: 54 },
    { rank: 4, team: '切尔西',   w: 14, d: 6, l: 6,  pts: 48 },
    { rank: 5, team: '热刺',     w: 13, d: 5, l: 8,  pts: 44 },
    { rank: 6, team: '曼联',     w: 12, d: 4, l: 10, pts: 40 },
  ],
};

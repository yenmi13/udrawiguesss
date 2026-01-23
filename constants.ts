export const HARDCODED_WORDS = [
  // Animals
  "貓", "狗", "兔子", "大象", "長頸鹿", "獅子", "老虎", "熊", "熊貓", "無尾熊",
  "袋鼠", "企鵝", "海豚", "鯨魚", "鯊魚", "章魚", "烏龜", "蛇", "鱷魚", "恐龍",
  "蝴蝶", "蜜蜂", "蜘蛛", "螞蟻", "蝸牛", "青蛙", "雞", "鴨", "鵝", "老鷹",
  "貓頭鷹", "鸚鵡", "孔雀", "天鵝", "駱駝", "斑馬", "猴子", "猩猩", "狐狸", "狼",
  "松鼠", "刺蝟", "倉鼠", "豬", "牛", "羊", "馬", "海馬", "水母", "螃蟹",

  // Food & Drink
  "蘋果", "香蕉", "葡萄", "西瓜", "草莓", "櫻桃", "鳳梨", "檸檬", "橘子", "桃子",
  "漢堡", "披薩", "熱狗", "三明治", "薯條", "炸雞", "牛排", "壽司", "拉麵", "餃子",
  "包子", "火鍋", "義大利麵", "麵包", "蛋糕", "甜甜圈", "冰淇淋", "巧克力", "餅乾", "糖果",
  "咖啡", "牛奶", "可樂", "果汁", "茶", "啤酒", "紅酒", "爆米花", "雞蛋", "起司",
  "胡蘿蔔", "玉米", "花椰菜", "蘑菇", "番茄", "馬鈴薯", "洋蔥", "南瓜", "茄子", "辣椒",

  // Objects
  "桌子", "椅子", "沙發", "床", "燈", "時鐘", "鏡子", "窗戶", "門", "鑰匙",
  "電腦", "手機", "電視", "相機", "耳機", "手錶", "眼鏡", "帽子", "鞋子", "襪子",
  "衣服", "褲子", "裙子", "外套", "雨傘", "包包", "錢包", "書", "筆", "剪刀",
  "尺", "橡皮擦", "杯子", "碗", "盤子", "筷子", "湯匙", "叉子", "刀子", "鍋子",
  "牙刷", "牙膏", "毛巾", "肥皂", "洗髮精", "衛生紙", "垃圾桶", "掃把", "拖把", "吸塵器",
  "吉他", "鋼琴", "小提琴", "鼓", "麥克風", "籃球", "足球", "棒球", "網球", "羽毛球",

  // Transport
  "汽車", "公車", "計程車", "警車", "救護車", "消防車", "卡車", "摩托車", "腳踏車", "火車",
  "地鐵", "高鐵", "飛機", "直升機", "熱氣球", "船", "帆船", "潛水艇", "火箭", "飛碟",

  // Nature & Places
  "太陽", "月亮", "星星", "雲", "彩虹", "雨", "雪", "閃電", "風", "火",
  "山", "海", "河", "湖", "樹", "花", "草", "石頭", "沙灘", "森林",
  "房子", "學校", "醫院", "警察局", "郵局", "銀行", "超市", "公園", "動物園", "遊樂園",
  "圖書館", "電影院", "餐廳", "飯店", "機場", "車站", "橋", "塔", "城堡", "金字塔"
];

// Fisher-Yates shuffle algorithm
const shuffleArray = <T>(array: T[]): T[] => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

// Get a shuffled copy of all words for a new game session
export const getShuffledWords = (): string[] => {
  return shuffleArray(HARDCODED_WORDS);
};

export const getRandomHardcodedWord = (excludeWords: string[] = []) => {
  const availableWords = HARDCODED_WORDS.filter(w => !excludeWords.includes(w));
  if (availableWords.length === 0) return HARDCODED_WORDS[0];
  return availableWords[Math.floor(Math.random() * availableWords.length)];
};

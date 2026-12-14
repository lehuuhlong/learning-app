/** Vietnamese labels for topic keys and parts of speech stored in the content. */
export const TOPIC_LABELS: Record<string, string> = {
  people: "Con người",
  family: "Gia đình",
  demonstratives: "Chỉ thị (này, đó…)",
  questions: "Từ để hỏi",
  greetings: "Chào hỏi",
  places: "Địa điểm",
  positions: "Vị trí, phương hướng",
  transport: "Giao thông",
  school: "Trường học",
  work: "Công việc",
  objects: "Đồ vật",
  home: "Nhà cửa",
  clothes: "Quần áo",
  time: "Thời gian",
  numbers: "Số đếm",
  counters: "Trợ từ đếm",
  food: "Ăn uống",
  shopping: "Mua sắm",
  weather: "Thời tiết",
  nature: "Thiên nhiên",
  animals: "Động vật",
  body: "Cơ thể",
  health: "Sức khỏe",
  hobbies: "Sở thích",
  verbs: "Động từ",
  adjectives: "Tính từ",
  adverbs: "Phó từ",
  colors: "Màu sắc",
  conjunctions: "Liên từ",
  drinks: "Đồ uống",
  travel: "Du lịch",
  feelings: "Cảm xúc, tính cách",
  society: "Xã hội",
  economy: "Kinh tế, kinh doanh",
  science: "Khoa học, kỹ thuật",
  culture: "Văn hóa, nghệ thuật",
  language: "Ngôn ngữ",
  law: "Pháp luật, chính trị",
};

export const POS_LABELS: Record<string, string> = {
  noun: "danh từ",
  pronoun: "đại từ",
  "verb-1": "động từ nhóm 1",
  "verb-2": "động từ nhóm 2",
  "verb-3": "động từ nhóm 3",
  "i-adj": "tính từ đuôi い",
  "na-adj": "tính từ đuôi な",
  adverb: "phó từ",
  particle: "trợ từ",
  expression: "cụm từ",
  counter: "trợ từ đếm",
  conjunction: "liên từ",
  suffix: "hậu tố",
  prefix: "tiền tố",
  adnominal: "liên thể từ",
  interjection: "thán từ",
};

export function topicLabel(key: string) {
  return TOPIC_LABELS[key] ?? key;
}

export function posLabel(key: string) {
  return POS_LABELS[key] ?? key;
}

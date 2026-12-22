// Satışa sunulan koçluk ve davranış eğitimi paketleri ile testler.

export type Lesson = { title: string; minutes: number; body: string; video?: string };
export type Course = {
  key: string; kind: "egitim"; group?: "paket" | "konu"; badge?: string; includes?: string[];
  title: string; age: string; price: number; color: string; photo: string;
  problem: string; promise: string; outcomes: string[]; behaviorKey?: string; lessons: Lesson[];
};
export type Package = {
  key: string; kind: "kocluk"; title: string; duration: string; price: number; featured?: boolean;
  badge?: string; summary: string; items: string[];
};


export type TestProduct = { key: "testler"; kind: "test"; title: string; price: number; summary: string; items: string[] };
export const TEST_PRODUCT: TestProduct = {
  key: "testler", kind: "test", title: "Mizaç ve Öğrenme Testleri", price: 750,
  summary: "Öğrencinin mizacını ve öğrenme stilini ortaya koyan iki test, ayrıntılı analiz ve veliye öneriler.",
  items: ["Mizaç Analiz Testi (12 soru)", "Öğrenme Stili Testi (10 soru)", "Ayrıntılı analiz ve çalışma önerileri", "Sonucun veliye e-posta ve WhatsApp ile iletilmesi"],
};

// Öğrenci koçluğu paketleri. duration boş bırakılırsa fiyatın yanında süre yazmaz.
export const PACKAGES: Package[] = [
  { key: "ogrenci-aylik", kind: "kocluk", title: "Aylık paket", duration: "ay", price: 15000,
    summary: "Öğrenci, aile ve koçun birlikte çalıştığı aylık koçluk programı.",
    items: ["4 öğrenci görüşmesi", "3 veli görüşmesi", "1 öğrenci-veli ortak görüşmesi", "Hedef belirleme ve haftalık takip"] },
  { key: "ogrenci-tam", kind: "kocluk", title: "Tam paket", duration: "", price: 150000, featured: true, badge: "En avantajlı",
    summary: "Kesintisiz takip isteyen aileler için kapsamlı koçluk programı.",
    items: ["Her ay 4 öğrenci görüşmesi", "Her ay 3 veli görüşmesi", "Her ay 1 öğrenci-veli ortak görüşmesi"] },
];

// Birebir davranış eğitimi paketleri (ebeveyne yönelik görüşmeler).
export const BEHAVIOR_PACKAGES: Package[] = [
  { key: "davranis-4", kind: "kocluk", title: "Aylık 4 görüşme", duration: "ay", price: 15000,
    summary: "Haftada bir birebir görüşmeyle davranış eğitimi.",
    items: ["Ayda 4 görüşme, haftada bir", "ABC yöntemi ve temel teknikler", "Davranış Programı ile ev takibi"] },
  { key: "davranis-8", kind: "kocluk", title: "Aylık 8 görüşme", duration: "ay", price: 25000, featured: true, badge: "Yoğun destek",
    summary: "Haftada iki birebir görüşmeyle yoğun davranış eğitimi.",
    items: ["Ayda 8 görüşme, haftada iki", "ABC yöntemi ve temel teknikler", "Davranış Programı ile daha sık takip"] },
];

// Video ders eğitimleri kaldırıldı; satın alınabilen ürünler koçluk paketleri ve testlerdir.
export const COURSES: Course[] = [];
export type Product = Course | Package | TestProduct;
export const PRODUCTS: Product[] = [...COURSES, ...PACKAGES, ...BEHAVIOR_PACKAGES, TEST_PRODUCT];
export const productByKey = (k: string) => PRODUCTS.find((p) => p.key === k);
export const courseByKey = (k: string) => COURSES.find((c) => c.key === k);

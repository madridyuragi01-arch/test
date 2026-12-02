import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  CalendarCheck,
  Check,
  ChevronDown,
  Clock,
  CreditCard,
  Gift,
  LayoutGrid,
  PhoneCall,
  ScanFace,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import { EduLogo } from './EduLogo';
import { UzbekistanMap, type MapBranchPoint } from './UzbekistanMap';
import type { AuthModalMode } from './AuthModal';

interface LandingPageProps {
  onOpenAuth: (mode: AuthModalMode) => void;
  onOpenAdmin: () => void;
}

const PARTNER_ROW_1 = [
  'Imperial Academy',
  'SGrade',
  'Registon',
  'IT House',
  "Gordon's Academy",
  'Hilal Edu',
  'Codevent',
  'Devops IT Center',
  'IELTS Zone',
  "Diyorbek's IELTS",
  'Target',
  'Galaktika',
  'Wunderkind',
];

const PARTNER_ROW_2 = [
  'Odil Ahmedov Akademiyasi',
  'Euro Education',
  'English Life',
  'Innovation School',
  'Nexus School',
  'Grand Edu',
  'Abco',
  'ALXIA',
  'Mendeleyev NTM',
  'FinSchool',
  'Finlite',
  'HDP',
];

const FEATURE_CARDS = [
  {
    icon: ScanFace,
    tint: 'bg-sky-50 text-[#127CE5]',
    title: 'Turniket bilan kirish nazorati',
    desc: "Hikvision turniketlari bilan integratsiya — o'quvchilarning markazga kirib-chiqishini nazorat qiling va kim kelganini real vaqtda kuzating.",
  },
  {
    icon: LayoutGrid,
    tint: 'bg-blue-50 text-blue-600',
    title: "To'liq CRM / Lead voronka",
    desc: "Lead'larni manbadan bitiruvgacha Kanban doskasida kuzating. Manba attributsiyasi, konversiya tahlili va maxsus maydonlar.",
  },
  {
    icon: CalendarCheck,
    tint: 'bg-emerald-50 text-emerald-600',
    title: 'Mavsumiy baholash',
    desc: "Davriy imtihonlar va baholar — o'quvchilar bilimini muntazam o'lchang, dinamikani kuzating va hisobot oling.",
  },
  {
    icon: BookOpen,
    tint: 'bg-amber-50 text-amber-600',
    title: 'Kutubxona',
    desc: "Darslik, PDF va video materiallar arxivi — o'quvchilar uchun yagona, tartibli bilim bazasi.",
  },
  {
    icon: Sparkles,
    tint: 'bg-violet-50 text-violet-600',
    title: 'AI yordamchisi (MCP)',
    desc: "Davomat, moliya va hisobotlar bo'yicha oddiy tilda savol bering, javobni jonli ma'lumotdan oling.",
  },
  {
    icon: Clock,
    tint: 'bg-rose-50 text-rose-600',
    title: 'Xodimlar ish jadvali',
    desc: "Smena va ish jadvali, vazifalar hamda KPI — jamoangiz ish vaqti va samaradorligini bir joydan nazorat qiling.",
  },
  {
    icon: Gift,
    tint: 'bg-fuchsia-50 text-fuchsia-600',
    title: 'Gamifikatsiya',
    desc: "Coin tizimi va mukofotlar do'koni — o'quvchilarni rag'batlantiring, davomat va faollikni o'yin orqali oshiring.",
  },
  {
    icon: Wallet,
    tint: 'bg-teal-50 text-teal-600',
    title: "Moliya va to'lovlar",
    desc: "To'lovlar, qarzdorlar, kassa va oylik hisob-kitob — markazingiz moliyasini real vaqtda avtomatik boshqaring.",
  },
  {
    icon: Users,
    tint: 'bg-indigo-50 text-indigo-600',
    title: 'Davomat va jurnal',
    desc: "Har bir dars uchun davomat jurnali, kelmagan o'quvchilar statistikasi va ota-onaga avtomatik SMS — barchasi bir joyda.",
  },
];

const TESTIMONIALS = [
  {
    metric: "+42% o'sish",
    quote:
      "\"EduTizim'ga o'tganimizdan keyin moliyaviy hisobotlar va dars jadvali bitta tizimga jamlandi. Endi har bir filialdagi vaziyatni real vaqtda ko'rib turamiz.\"",
    name: 'Avazbek Tulovov',
    role: 'Rahbar · Registon',
    avatar: '/src/assets/images/director_avatar_one_1796195328802.jpg',
  },
  {
    metric: '3.2x tezroq lidlar',
    quote:
      "\"Lidlar va sotuv voronkasi CRM'da to'liq ko'rinadi. Birorta ham mijoz e'tibordan chetda qolmaydi, natijada yangi o'quvchilar soni sezilarli oshdi.\"",
    name: 'Nilufar Sotimboyeva',
    role: 'Rahbar · English Life',
    avatar: '/src/assets/images/director_avatar_two_1796195327980.jpg',
  },
  {
    metric: '-68% xatolik',
    quote:
      "\"Avtomatik SMS eslatmalar va qulay interfeys menejerlik ishimni ancha osonlashtirdi. O'quvchilar bilan aloqa va to'lovlar uzilmaydi.\"",
    name: 'Ilyos Hayitmurodov',
    role: "Menejer · Diyorbek's IELTS",
    avatar: '/src/assets/images/director_avatar_three_1796195328564.jpg',
  },
];

const FAQS = [
  {
    q: "Ro'yxatdan o'tish va tasdiqlash qanday ishlaydi?",
    a: "Siz markazingiz ma'lumotlarini kiritib ariza yuborasiz. Arizangiz Super Admin paneliga tushadi va tasdiqlanganidan so'ng darhol shaxsiy kabinetingiz ochiladi.",
  },
  {
    q: "Bepul sinov davri va oylik to'lov qancha?",
    a: "Har bir yangi tasdiqlangan o'quv markazi uchun birinchi 1 hafta (7 kun) mutlaqo bepul. Sinov muddati tugagach, oylik obuna atigi 20 000 so'mni tashkil qiladi.",
  },
  {
    q: "Click va bank kartalari orqali to'lash mumkinmi?",
    a: "Ha! Obuna to'lovini Click ilovasi orqali SMS tasdiqlash bilan yoki Uzcard, Humo, Visa va Mastercard bank kartalari orqali bir zumda amalga oshirishingiz mumkin.",
  },
  {
    q: "Bir nechta filiallarimiz bo'lsa, xaritada alohida ko'ra olamizmi?",
    a: "Albatta. Tizim ichidagi interaktiv O'zbekiston xaritasi orqali har bir viloyatdagi filiallaringizni, o'quvchilar soni va manzillarini bitta ekranda boshqarishingiz mumkin.",
  },
  {
    q: "Moliyaviy hisob-kitob va qarzdorlar bilan ishlash qanday yo'lga qo'yilgan?",
    a: "Har bir o'quvchi balansi, Click/karta tushumlari va qarzdorlik avtomatik hisoblanadi. Darsga kelmagan o'quvchining ota-onasiga avtomatik SMS xabarnoma ketadi.",
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({ onOpenAuth, onOpenAdmin }) => {
  const [activeSolutionTab, setActiveSolutionTab] = useState<'sales' | 'attendance' | 'finance'>('sales');
  const [openFaqIndex, setOpenFaqIndex] = useState<number>(0);
  const [mapBranches, setMapBranches] = useState<MapBranchPoint[]>([]);

  useEffect(() => {
    fetch('/api/public/map')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.branches)) {
          setMapBranches(data.branches);
        }
      })
      .catch(() => {
        // Keep empty gracefully if offline
      });
  }, []);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0C0D10]">
      {/* Top Bar Contract: 3 zones */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a href="#top" className="whitespace-nowrap shrink-0">
            <EduLogo />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#imkoniyatlar"
              className="hover:text-[#0C0D10] transition-colors whitespace-nowrap shrink-0"
            >
              Imkoniyatlar
            </a>
            <a
              href="#integratsiyalar"
              className="hover:text-[#0C0D10] transition-colors whitespace-nowrap shrink-0"
            >
              Integratsiyalar
            </a>
            <a
              href="#xarita"
              className="hover:text-[#0C0D10] transition-colors whitespace-nowrap shrink-0"
            >
              Xarita
            </a>
            <a
              href="#tariflar"
              className="hover:text-[#0C0D10] transition-colors whitespace-nowrap shrink-0"
            >
              Tariflar
            </a>
            <a
              href="#savollar"
              className="hover:text-[#0C0D10] transition-colors whitespace-nowrap shrink-0"
            >
              Savollar
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('chooser')}
              className="px-5 py-2.5 rounded-full bg-[#127CE5] hover:bg-[#0E69C4] text-white text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Tizimni sinash
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="pt-16 pb-14 px-6">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[58px] font-extrabold tracking-tight text-[#0C0D10] leading-[1.08] [text-wrap:balance]">
              O'quv markazingiz uchun <span className="text-[#127CE5]">mukammal</span> boshqaruv
              tizimi
            </h1>
            <p className="mt-6 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
              Qo'lda yuritiladigan jadvallar, yo'qolgan to'lovlar va cheksiz qo'ng'iroqlarni
              unuting. EduTizim davomat, moliya, Click va karta to'lovlari hamda ota-onalar bilan
              aloqani avtomatlashtiradi.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="px-7 py-3.5 rounded-full bg-[#0C0D10] hover:bg-slate-800 text-white font-semibold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Tizimni sinab ko'rish (7 kun bepul)
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="px-7 py-3.5 rounded-full bg-white border border-slate-200 hover:border-slate-300 text-[#0C0D10] font-semibold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Tizimga kirish
              </button>
            </div>
            <p className="mt-4 text-xs text-slate-500">
              Ro'yxatdan o'tish admin tasdiqlashidan so'ng faollashadi · Keyinchalik oyiga atigi{' '}
              <strong className="text-[#0C0D10]">20 000 so'm</strong>
            </p>
          </div>
        </section>

        {/* Marquee Strip */}
        <section className="py-8 border-y border-slate-200/80 bg-white overflow-hidden">
          <p className="text-center text-xs sm:text-sm text-slate-500 px-6 mb-6">
            Bugungi kunda har kuni 200+ ta'lim markazlari dars jarayonlarini EduTizim orqali nazorat
            qilmoqda
          </p>
          <div className="space-y-3">
            <div className="flex w-max animate-marquee-left gap-4">
              {[...PARTNER_ROW_1, ...PARTNER_ROW_1].map((brand, i) => (
                <div
                  key={`${brand}-${i}`}
                  className="px-5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200/80 text-sm font-display font-semibold text-slate-700 whitespace-nowrap"
                >
                  {brand}
                </div>
              ))}
            </div>
            <div className="flex w-max animate-marquee-right gap-4">
              {[...PARTNER_ROW_2, ...PARTNER_ROW_2].map((brand, i) => (
                <div
                  key={`${brand}-${i}`}
                  className="px-5 py-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200/80 text-sm font-display font-semibold text-slate-700 whitespace-nowrap"
                >
                  {brand}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3 Key Metrics */}
        <section className="py-12 px-6 bg-white border-b border-slate-200/80">
          <div className="max-w-[1100px] mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            <div>
              <p className="font-display font-extrabold text-3xl sm:text-4xl text-[#0C0D10] tabular-nums">
                200+
              </p>
              <p className="font-semibold text-sm text-[#0C0D10] mt-1.5">O'quv markazlari</p>
              <p className="text-xs text-slate-500 mt-1">
                Tizimdan faol foydalanayotgan yetakchi markazlar
              </p>
            </div>
            <div>
              <p className="font-display font-extrabold text-3xl sm:text-4xl text-[#127CE5] tabular-nums">
                45 000+
              </p>
              <p className="font-semibold text-sm text-[#0C0D10] mt-1.5">Faol o'quvchilar</p>
              <p className="text-xs text-slate-500 mt-1">
                Har kuni dars jadvali va davomatini kuzatuvchi o'quvchilar
              </p>
            </div>
            <div>
              <p className="font-display font-extrabold text-3xl sm:text-4xl text-[#0C0D10] tabular-nums">
                24/7
              </p>
              <p className="font-semibold text-sm text-[#0C0D10] mt-1.5">Qo'llab-quvvatlash</p>
              <p className="text-xs text-slate-500 mt-1">
                Shaxsiy menejer va texnik yordam kechayu kunduz aloqada
              </p>
            </div>
          </div>
        </section>

        {/* 3-Tab Solution Showcase (1:1 EduTizim Architecture) */}
        <section id="imkoniyatlar" className="py-20 px-6">
          <div className="max-w-[1140px] mx-auto">
            <div className="text-center max-w-2xl mx-auto">
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0C0D10] [text-wrap:balance]">
                Har bir foydalanuvchi uchun professional yechimlar
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-600">
                Sotuv bo'limidan tortib eng murakkab moliyaviy tahlillargacha hammasini bir zumda
                avtomatlashtiring.
              </p>
            </div>

            <div className="mt-8 flex justify-center">
              <div
                role="tablist"
                aria-label="Asosiy modullar"
                className="inline-flex items-center gap-1.5 p-1.5 bg-white border border-slate-200 rounded-2xl shadow-sm"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeSolutionTab === 'sales'}
                  onClick={() => setActiveSolutionTab('sales')}
                  className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeSolutionTab === 'sales'
                      ? 'bg-[#127CE5] text-white'
                      : 'text-slate-600 hover:text-[#0C0D10]'
                  }`}
                >
                  <span className="font-mono opacity-75 mr-1.5">01</span> Sotuv bo'limi
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeSolutionTab === 'attendance'}
                  onClick={() => setActiveSolutionTab('attendance')}
                  className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeSolutionTab === 'attendance'
                      ? 'bg-[#127CE5] text-white'
                      : 'text-slate-600 hover:text-[#0C0D10]'
                  }`}
                >
                  <span className="font-mono opacity-75 mr-1.5">02</span> Davomat
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeSolutionTab === 'finance'}
                  onClick={() => setActiveSolutionTab('finance')}
                  className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeSolutionTab === 'finance'
                      ? 'bg-[#127CE5] text-white'
                      : 'text-slate-600 hover:text-[#0C0D10]'
                  }`}
                >
                  <span className="font-mono opacity-75 mr-1.5">03</span> Moliya
                </button>
              </div>
            </div>

            <div className="mt-8 bg-white border border-slate-200 rounded-3xl p-6 sm:p-10">
              {activeSolutionTab === 'sales' && (
                <div>
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-8 border-b border-slate-200">
                    <div className="max-w-xl">
                      <p className="text-xs font-medium text-slate-500">CRM va Lidlar</p>
                      <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#0C0D10] mt-1">
                        Sotuv bo'limi: har bir lid nazoratda
                      </h3>
                      <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                        Telegram, Instagram yoki qo'ng'iroq orqali kelgan har bir lid avtomatik
                        ravishda CRM voronkaga tushadi. Kim qaysi bosqichda va kim birinchi darsga
                        yozildi — hammasi bitta ekranda ko'rinadi.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-4 text-xs font-medium text-slate-700">
                      <span className="inline-flex items-center gap-1.5">
                        <Check className="w-4 h-4 text-emerald-600" /> Kanban voronka
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Check className="w-4 h-4 text-emerald-600" /> Qo'ng'iroqlar tarixi
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Check className="w-4 h-4 text-emerald-600" /> Konversiya hisoboti
                      </span>
                    </div>
                  </div>

                  {/* Interactive-style Kanban Preview */}
                  <div className="mt-8 grid grid-cols-1 md:grid-cols-4 gap-4">
                    {[
                      {
                        col: 'Yangi buyurtma',
                        count: 14,
                        items: ['Mubinabonu M. · IELTS', 'Jasur N. · Matematika'],
                      },
                      {
                        col: 'Dastlabki aloqa',
                        count: 9,
                        items: ['Temurbek U. · Frontend', 'Laylo S. · Ingliz tili'],
                      },
                      {
                        col: "Ma'lumot berildi",
                        count: 7,
                        items: ['Diyorbek X. · DTM', 'Umid R. · Python'],
                      },
                      {
                        col: 'Probniyga keladi',
                        count: 11,
                        items: ['Zaynab H. · Frontend', 'Kamron B. · IELTS'],
                      },
                    ].map((stage) => (
                      <div
                        key={stage.col}
                        className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-4"
                      >
                        <div className="flex items-center justify-between text-xs font-semibold text-[#0C0D10] mb-3">
                          <span>{stage.col}</span>
                          <span className="font-mono text-[#127CE5] tabular-nums">{stage.count}</span>
                        </div>
                        <div className="space-y-2.5">
                          {stage.items.map((item) => (
                            <div
                              key={item}
                              className="bg-white border border-slate-200 rounded-xl p-3 text-xs text-slate-700 font-medium"
                            >
                              {item}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeSolutionTab === 'attendance' && (
                <div>
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-8 border-b border-slate-200">
                    <div className="max-w-xl">
                      <p className="text-xs font-medium text-slate-500">Jurnal va SMS nazorat</p>
                      <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#0C0D10] mt-1">
                        Davomat va ota-onalarga tezkor xabar
                      </h3>
                      <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                        O'qituvchi bir bosishda davomatni belgilaydi. Darsga kelmagan o'quvchining
                        ota-onasiga darhol SMS xabarnoma ketadi, dars qoldirishlar esa grafikda
                        ko'rinadi.
                      </p>
                    </div>
                    <div className="font-mono text-right">
                      <p className="text-2xl font-bold text-emerald-600 tabular-nums">94.8%</p>
                      <p className="text-xs text-slate-500">o'rtacha oylik davomat</p>
                    </div>
                  </div>
                  <div className="mt-6 overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs text-slate-500">
                          <th className="py-2.5 font-medium">O'quvchi</th>
                          <th className="py-2.5 font-medium">Guruh</th>
                          <th className="py-2.5 font-medium">Bugungi holat</th>
                          <th className="py-2.5 font-medium text-right">Ota-ona SMS</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        <tr>
                          <td className="py-3 font-medium">Madina Akbarova</td>
                          <td className="py-3 text-slate-600">IELTS Intensive A1</td>
                          <td className="py-3 text-emerald-700 font-medium">Keldi · 14:00</td>
                          <td className="py-3 text-right text-slate-500">Yuborildi</td>
                        </tr>
                        <tr>
                          <td className="py-3 font-medium">Sardorbek Olimov</td>
                          <td className="py-3 text-slate-600">IELTS Intensive A1</td>
                          <td className="py-3 text-red-600 font-medium">Kelmadi</td>
                          <td className="py-3 text-right text-[#127CE5] font-medium">
                            SMS yuborildi
                          </td>
                        </tr>
                        <tr>
                          <td className="py-3 font-medium">Asilbek Qodirov</td>
                          <td className="py-3 text-slate-600">Frontend React Pro</td>
                          <td className="py-3 text-emerald-700 font-medium">Keldi · 16:28</td>
                          <td className="py-3 text-right text-slate-500">Kerak emas</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {activeSolutionTab === 'finance' && (
                <div>
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-8 border-b border-slate-200">
                    <div className="max-w-xl">
                      <p className="text-xs font-medium text-slate-500">Kassa va Analitika</p>
                      <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#0C0D10] mt-1">
                        Moliya bo'limi: har bir so'm hisobda
                      </h3>
                      <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                        Click, Uzcard, Humo, Payme va naqd to'lovlar yagona kassada jamlanadi.
                        Qarzdorlar ro'yxati va o'qituvchilar oyligi avtomatik hisoblanadi.
                      </p>
                    </div>
                    <div className="font-mono text-right">
                      <p className="text-2xl font-bold text-[#0C0D10] tabular-nums">
                        38 400 000 so'm
                      </p>
                      <p className="text-xs text-emerald-600">+15.5% o'tgan oyga nisbatan</p>
                    </div>
                  </div>
                  <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-5 rounded-2xl bg-[#F8FAFC] border border-slate-200">
                      <p className="text-xs text-slate-500">Click va Karta tushumi</p>
                      <p className="font-mono text-xl font-bold text-[#0C0D10] mt-1 tabular-nums">
                        24 900 000 so'm
                      </p>
                    </div>
                    <div className="p-5 rounded-2xl bg-[#F8FAFC] border border-slate-200">
                      <p className="text-xs text-slate-500">Naqd kassa</p>
                      <p className="font-mono text-xl font-bold text-[#0C0D10] mt-1 tabular-nums">
                        13 500 000 so'm
                      </p>
                    </div>
                    <div className="p-5 rounded-2xl bg-[#F8FAFC] border border-slate-200">
                      <p className="text-xs text-slate-500">Qarzdorlik nazorati</p>
                      <p className="font-mono text-xl font-bold text-amber-600 mt-1 tabular-nums">
                        3 150 000 so'm
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 9-Card Feature Bento Grid */}
        <section className="py-16 px-6 bg-white border-y border-slate-200/80">
          <div className="max-w-[1140px] mx-auto">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0C0D10] [text-wrap:balance]">
                O'quv markazni boshqarishning har bir jihati
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-600">
                Davomatdan tortib AI yordamchisi va xodimlar samaradorligigacha — barchasi yagona
                tizimda.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {FEATURE_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.title}
                    className="p-6 rounded-2xl bg-[#F8FAFC] border border-slate-200/90 hover:border-slate-300 transition-colors"
                  >
                    <div className={`w-10 h-10 rounded-xl ${card.tint} flex items-center justify-center`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#0C0D10] mt-4">
                      {card.title}
                    </h3>
                    <p className="text-sm text-slate-600 mt-2 leading-relaxed">{card.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* HR & Staff Split Section */}
        <section className="py-20 px-6">
          <div className="max-w-[1140px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div>
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0C0D10] [text-wrap:balance]">
                  Xodimlaringizni ham bitta tizimda boshqaring
                </h2>
                <p className="mt-3 text-sm sm:text-base text-slate-600">
                  O'qituvchilar va ma'murlar uchun rollar, davomat, KPI, vazifalar va ish haqi —
                  barchasi avtomatik.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  ['Xodimlar va rollar', "Ma'mur, o'qituvchi, sotuvchi, kassir ruxsatlari."],
                  ['Davomat va smenalar', 'Ishga kelish-ketish vaqti avtomatik hisoblanadi.'],
                  ['KPI va reyting', "Har bir o'qituvchi samaradorligi bo'yicha jonli reyting."],
                  ['Ish haqi hisobi', 'Dars soatlari va KPI asosida oylik avtomatik chiqadi.'],
                ].map(([title, desc]) => (
                  <div key={title} className="p-4 rounded-xl bg-white border border-slate-200">
                    <h3 className="font-display font-bold text-sm text-[#0C0D10]">{title}</h3>
                    <p className="text-xs text-slate-600 mt-1">{desc}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <span className="font-display font-bold text-base text-[#0C0D10]">
                    Xodimlar paneli
                  </span>
                  <span className="text-xs text-slate-500">Bugungi smena</span>
                </div>
                <div className="space-y-2.5">
                  {[
                    { init: 'JT', name: 'Jasur Toshmatov', role: "O'qituvchi", kpi: 96, state: 'Smenada' },
                    { init: 'FK', name: 'Farrux Karimov', role: "O'qituvchi", kpi: 88, state: 'Smenada' },
                    { init: 'ZM', name: 'Zuhra Mahmudova', role: 'Sotuv menejeri', kpi: 91, state: 'Dam olishda' },
                  ].map((emp) => (
                    <div
                      key={emp.name}
                      className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200/80 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-[#127CE5] text-white font-display font-bold text-xs flex items-center justify-center">
                          {emp.init}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-[#0C0D10]">{emp.name}</p>
                          <p className="text-xs text-slate-500">{emp.role}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-5">
                        <span className="font-mono text-sm font-semibold text-[#0C0D10] tabular-nums">
                          {emp.kpi}
                        </span>
                        <span className="text-xs font-medium text-emerald-700">{emp.state}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200">
                    <p className="text-xs text-slate-500">O'rtacha KPI</p>
                    <p className="font-mono text-xl font-bold text-[#0C0D10] mt-0.5 tabular-nums">
                      92%
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200">
                    <p className="text-xs text-slate-500">Davomat</p>
                    <p className="font-mono text-xl font-bold text-emerald-600 mt-0.5 tabular-nums">
                      97%
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="w-full py-3 rounded-xl bg-[#0C0D10] hover:bg-slate-800 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  HR modulini sinab ko'rish
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Integrations Section */}
        <section id="integratsiyalar" className="py-16 px-6 bg-white border-y border-slate-200/80">
          <div className="max-w-[1140px] mx-auto">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0C0D10] [text-wrap:balance]">
                Sevimli xizmatlaringiz bilan bir zumda bog'lanadi
              </h2>
              <p className="mt-3 text-sm text-slate-600">
                To'lov tizimlari, SMS provayderlar, IP-telefoniya va CRM — qo'shimcha to'lovsiz
                ulanadi.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="p-5 rounded-2xl bg-[#F8FAFC] border border-slate-200">
                <p className="text-xs font-semibold text-slate-500 mb-3">To'lov tizimlari</p>
                <div className="grid grid-cols-2 gap-2.5 text-sm font-semibold text-[#0C0D10]">
                  <div className="p-3 rounded-xl bg-white border border-slate-200">Click</div>
                  <div className="p-3 rounded-xl bg-white border border-slate-200">Uzcard / Humo</div>
                  <div className="p-3 rounded-xl bg-white border border-slate-200">Payme</div>
                  <div className="p-3 rounded-xl bg-white border border-slate-200">Visa / MC</div>
                </div>
              </div>
              <div className="p-5 rounded-2xl bg-[#F8FAFC] border border-slate-200">
                <p className="text-xs font-semibold text-slate-500 mb-3">SMS va Aloqa</p>
                <div className="grid grid-cols-2 gap-2.5 text-sm font-semibold text-[#0C0D10]">
                  <div className="p-3 rounded-xl bg-white border border-slate-200">Eskiz SMS</div>
                  <div className="p-3 rounded-xl bg-white border border-slate-200">Play Mobile</div>
                  <div className="p-3 rounded-xl bg-white border border-slate-200">OnlinePBX</div>
                  <div className="p-3 rounded-xl bg-white border border-slate-200">Telegram Bot</div>
                </div>
              </div>
              <div className="p-5 rounded-2xl bg-[#F8FAFC] border border-slate-200">
                <p className="text-xs font-semibold text-slate-500 mb-3">Nazorat va CRM</p>
                <div className="grid grid-cols-2 gap-2.5 text-sm font-semibold text-[#0C0D10]">
                  <div className="p-3 rounded-xl bg-white border border-slate-200">Hikvision Face</div>
                  <div className="p-3 rounded-xl bg-white border border-slate-200">Kommo CRM</div>
                  <div className="p-3 rounded-xl bg-white border border-slate-200">Instagram Lid</div>
                  <div className="p-3 rounded-xl bg-white border border-slate-200">Xarita API</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Uzbekistan Map Section (Karta) */}
        <section id="xarita" className="py-20 px-6">
          <div className="max-w-[1140px] mx-auto">
            <UzbekistanMap
              branches={mapBranches}
              title="EduTizim O'zbekiston Xaritasi (Karta)"
              subtitle="Respublikaning barcha 14 hududidagi faol o'quv markazlari va filiallarni jonli xaritada kuzating"
            />
          </div>
        </section>

        {/* Pricing Section (7 kun bepul + 20 000 so'm / oy) */}
        <section id="tariflar" className="py-20 px-6 bg-white border-y border-slate-200/80">
          <div className="max-w-[1000px] mx-auto">
            <div className="text-center max-w-xl mx-auto mb-12">
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0C0D10]">
                Hamyonbop va shaffof tarif
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-600">
                Birinchi kirganlar uchun 1 hafta mutlaqo bepul. Keyin esa atigi 20 000 so'm oyiga.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              <div className="p-8 rounded-3xl bg-[#F8FAFC] border border-slate-200 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#127CE5]">Boshlang'ich sinov</p>
                  <h3 className="font-display text-2xl font-bold text-[#0C0D10] mt-2">
                    7 kun bepul sinov
                  </h3>
                  <p className="font-mono text-3xl font-extrabold text-[#0C0D10] mt-4 tabular-nums">
                    0 so'm <span className="text-sm font-normal text-slate-500">/ 1 hafta</span>
                  </p>
                  <p className="text-sm text-slate-600 mt-3">
                    Admin arizangizni tasdiqlagan zahoti 7 kunlik to'liq kirish avtomatik ochiladi.
                  </p>
                  <ul className="mt-6 space-y-2.5 text-sm text-slate-700">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      Cheksiz guruhlar va o'quvchilar
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      CRM Kanban voronka va davomat
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      Filiallar xaritasi (Karta)
                    </li>
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="mt-8 w-full py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#0C0D10] font-semibold text-sm transition-colors cursor-pointer"
                >
                  Ariza qoldirish
                </button>
              </div>

              <div className="p-8 rounded-3xl bg-[#0C0D10] text-white flex flex-col justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#60A5FA]">To'liq professional tarif</p>
                  <h3 className="font-display text-2xl font-bold mt-2">EduTizim Pro</h3>
                  <p className="font-mono text-3xl font-extrabold mt-4 tabular-nums">
                    20 000 so'm <span className="text-sm font-normal text-slate-400">/ oyiga</span>
                  </p>
                  <p className="text-sm text-slate-300 mt-3">
                    Sinov haftasi tugagach Click yoki Uzcard / Humo / Visa kartalari orqali
                    osongina to'lang.
                  </p>
                  <ul className="mt-6 space-y-2.5 text-sm text-slate-200">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#60A5FA] shrink-0" />
                      Click.uz orqali 1 bosishda to'lov
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#60A5FA] shrink-0" />
                      Uzcard, Humo, Visa va Mastercard
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#60A5FA] shrink-0" />
                      Moliya, HR KPI va cheksiz filiallar
                    </li>
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="mt-8 w-full py-3 rounded-xl bg-[#127CE5] hover:bg-[#0E69C4] text-white font-semibold text-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <CreditCard className="w-4 h-4" />
                  Boshlash — 7 kun bepul
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <section className="py-20 px-6">
          <div className="max-w-[1140px] mx-auto">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0C0D10]">
                O'zbekistonning eng sara o'quv markazlari bizga ishonishadi
              </h2>
              <p className="mt-2 text-sm text-slate-600">Biznes tizimlashganida yuksalish boshlanadi.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {TESTIMONIALS.map((item) => (
                <div
                  key={item.name}
                  className="p-6 rounded-2xl bg-white border border-slate-200 flex flex-col justify-between"
                >
                  <div>
                    <p className="font-mono text-xs font-semibold text-[#127CE5]">{item.metric}</p>
                    <p className="text-sm text-slate-700 mt-3 leading-relaxed">{item.quote}</p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-3">
                    <img
                      src={item.avatar}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-full object-cover bg-slate-100"
                    />
                    <div>
                      <p className="font-semibold text-sm text-[#0C0D10]">{item.name}</p>
                      <p className="text-xs text-slate-500">{item.role}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Video Pitch / Why EduTizim */}
        <section className="py-16 px-6 bg-white border-y border-slate-200/80">
          <div className="max-w-[1140px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
              <img
                src="/src/assets/images/hero_edutizim_pitch_1796195328797.jpg"
                alt="Zamonaviy o'quv markazi va boshqaruv ofisi"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover min-h-[280px]"
              />
            </div>
            <div className="lg:col-span-5 p-8 rounded-2xl bg-[#F8FAFC] border border-slate-200 flex flex-col justify-between">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0C0D10]">
                  Nega aynan EduTizim?
                </h2>
                <p className="text-sm text-slate-600 mt-3 leading-relaxed">
                  Sotuv, moliya, marketing, o'quv bo'limi va hududiy filiallar xaritasi — barchasiga
                  bitta platforma orqali yechim topasiz.
                </p>
                <p className="text-sm font-medium text-[#0C0D10] mt-3">
                  7 kun davomida barcha imkoniyatlardan bepul foydalanib ko'rishingiz mumkin.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="mt-6 w-full py-3.5 rounded-xl bg-[#0C0D10] hover:bg-slate-800 text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                Tizimni sinab ko'rish
              </button>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="savollar" className="py-20 px-6">
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-10">
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0C0D10]">
                Ko'p beriladigan savollar
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Texnik va tashkiliy masalalar bo'yicha tezkor javoblar.
              </p>
            </div>
            <div className="space-y-3">
              {FAQS.map((faq, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div
                    key={faq.q}
                    className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                      aria-expanded={isOpen}
                      className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 font-semibold text-sm sm:text-base text-[#0C0D10] cursor-pointer"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-6 pb-5 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-10 p-8 rounded-2xl bg-white border border-slate-200 text-center">
              <h4 className="font-display text-xl font-bold text-[#0C0D10]">
                Savollaringiz qoldimi?
              </h4>
              <p className="text-sm text-slate-600 mt-1.5 max-w-md mx-auto">
                Yordam jamoamiz haftaning 7 kuni siz bilan bog'lanishga tayyor.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <a
                  href="tel:+998781133404"
                  className="px-5 py-2.5 rounded-full bg-[#0C0D10] text-white text-sm font-semibold inline-flex items-center gap-2"
                >
                  <PhoneCall className="w-4 h-4" />
                  +998 (78) 113-34-04
                </a>
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="px-5 py-2.5 rounded-full border border-slate-200 text-sm font-semibold text-[#0C0D10] hover:bg-slate-50 cursor-pointer"
                >
                  Ro'yxatdan o'tish
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-[#0C0D10] text-slate-300 py-14 px-6">
        <div className="max-w-[1140px] mx-auto grid grid-cols-1 md:grid-cols-3 gap-10 pb-10 border-b border-slate-800">
          <div>
            <EduLogo inverted />
            <p className="mt-4 text-xs text-slate-400 leading-relaxed max-w-xs">
              O'quv markazlari va akademiyalarning moliyaviy barqarorligini ta'minlash, darslarni
              tizimlashtirish va ishonchli nazorat qilish uchun mo'ljallangan milliy platforma.
            </p>
          </div>
          <div>
            <h4 className="font-display text-sm font-bold text-white mb-3">Dastur menyusi</h4>
            <ul className="space-y-2 text-xs">
              <li>
                <a href="#imkoniyatlar" className="hover:text-white">
                  Imkoniyatlar
                </a>
              </li>
              <li>
                <a href="#xarita" className="hover:text-white">
                  O'zbekiston Xaritasi (Karta)
                </a>
              </li>
              <li>
                <a href="#tariflar" className="hover:text-white">
                  Tariflar (20 000 so'm/oy)
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="hover:text-white cursor-pointer"
                >
                  Tizimga kirish
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="text-[#60A5FA] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Super Admin Paneli
                </button>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="font-display text-sm font-bold text-white mb-3">
              Bog'lanish koordinatorlari
            </h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li>+998 (78) 113-34-04</li>
              <li>@edutizim_admin</li>
              <li>Toshkent, Sharof Rashidov shoh ko'chasi, 69</li>
            </ul>
          </div>
        </div>
        <div className="max-w-[1140px] mx-auto pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© 2026 EduTizim. Barcha huquqlar himoyalangan.</p>
          <div className="flex items-center gap-3">
            <span>Maxfiylik kelishuvi</span>
            <span aria-hidden="true">·</span>
            <span>Foydalanish shartlari</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

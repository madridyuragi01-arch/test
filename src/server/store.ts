import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  BILLING_CYCLE_DAYS,
  MONTHLY_PRICE_UZS,
  TRIAL_DAYS,
  calculateNextSubscriptionEnd,
  normalizeUzbekPhone,
} from '../shared/billing';
import { getRegionById } from '../shared/regions';
import type {
  AttendanceRecord,
  BranchLocation,
  CenterWorkspaceData,
  FinanceTransaction,
  GroupItem,
  Lead,
  PaymentMethod,
  PublicCenterProfile,
  StaffMember,
  Student,
  SubscriptionPayment,
} from '../shared/types';

export interface StoredCenter extends PublicCenterProfile {
  passwordHash: string;
}

export interface ClickInvoice {
  id: string;
  centerId: string;
  phone: string;
  months: number;
  amountUzs: number;
  otpCode: string;
  createdAt: string;
  expiresAt: string;
}

export interface DatabaseSchema {
  adminCredentialHash: string | null;
  centers: StoredCenter[];
  workspaces: Record<string, CenterWorkspaceData>;
  subscriptionPayments: SubscriptionPayment[];
  clickInvoices: ClickInvoice[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'edutizim-db.json');

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

export function toPublicCenter(center: StoredCenter): PublicCenterProfile {
  const { passwordHash: _removed, ...rest } = center;
  return rest;
}

export function createStarterWorkspace(
  centerId: string,
  centerName: string,
  regionId: string,
  address: string,
  ownerName: string,
  phone: string,
): CenterWorkspaceData {
  const region = getRegionById(regionId);
  const today = new Date().toISOString().slice(0, 10);
  const grp1Id = `${centerId}-grp-1`;
  const grp2Id = `${centerId}-grp-2`;
  const grp3Id = `${centerId}-grp-3`;

  const stu1Id = `${centerId}-stu-1`;
  const stu2Id = `${centerId}-stu-2`;
  const stu3Id = `${centerId}-stu-3`;
  const stu4Id = `${centerId}-stu-4`;
  const stu5Id = `${centerId}-stu-5`;

  const groups: GroupItem[] = [
    {
      id: grp1Id,
      centerId,
      name: 'IELTS Intensive A1',
      course: 'Ingliz tili · IELTS 7.0+',
      teacherName: 'Jasur Toshmatov',
      room: '204-xona',
      scheduleDays: 'Du · Chor · Jum',
      timeSlot: '14:00 - 16:00',
      monthlyFeeUzs: 650000,
      studentCount: 14,
      capacity: 16,
    },
    {
      id: grp2Id,
      centerId,
      name: 'Frontend React Pro',
      course: 'Dasturlash · Web',
      teacherName: 'Farrux Karimov',
      room: 'IT Lab 1',
      scheduleDays: 'Se · Pay · Shan',
      timeSlot: '16:30 - 18:30',
      monthlyFeeUzs: 850000,
      studentCount: 12,
      capacity: 15,
    },
    {
      id: grp3Id,
      centerId,
      name: 'Matematika DTM',
      course: 'Matematika & Mantiq',
      teacherName: 'Dilnoza Rahimova',
      room: '102-xona',
      scheduleDays: 'Du · Chor · Jum',
      timeSlot: '09:00 - 11:00',
      monthlyFeeUzs: 500000,
      studentCount: 18,
      capacity: 20,
    },
  ];

  const students: Student[] = [
    {
      id: stu1Id,
      centerId,
      fullName: 'Madina Akbarova',
      phone: '+998901122334',
      parentPhone: '+998901122300',
      groupId: grp1Id,
      groupName: 'IELTS Intensive A1',
      balanceUzs: 650000,
      coins: 420,
      attendanceRate: 96,
      status: 'active',
      joinedAt: today,
    },
    {
      id: stu2Id,
      centerId,
      fullName: 'Sardorbek Olimov',
      phone: '+998935544332',
      parentPhone: '+998935544300',
      groupId: grp1Id,
      groupName: 'IELTS Intensive A1',
      balanceUzs: -180000,
      coins: 290,
      attendanceRate: 84,
      status: 'debtor',
      joinedAt: today,
    },
    {
      id: stu3Id,
      centerId,
      fullName: 'Asilbek Qodirov',
      phone: '+998977788990',
      parentPhone: '+998977788900',
      groupId: grp2Id,
      groupName: 'Frontend React Pro',
      balanceUzs: 850000,
      coins: 560,
      attendanceRate: 100,
      status: 'active',
      joinedAt: today,
    },
    {
      id: stu4Id,
      centerId,
      fullName: 'Ziyoda Rustamova',
      phone: '+998912233445',
      parentPhone: '+998912233400',
      groupId: grp2Id,
      groupName: 'Frontend React Pro',
      balanceUzs: 420000,
      coins: 380,
      attendanceRate: 92,
      status: 'active',
      joinedAt: today,
    },
    {
      id: stu5Id,
      centerId,
      fullName: 'Javohir Mirzayev',
      phone: '+998946677889',
      parentPhone: '+998946677800',
      groupId: grp3Id,
      groupName: 'Matematika DTM',
      balanceUzs: -250000,
      coins: 195,
      attendanceRate: 78,
      status: 'debtor',
      joinedAt: today,
    },
  ];

  const leads: Lead[] = [
    {
      id: `${centerId}-lead-1`,
      centerId,
      fullName: 'Mubinabonu Mirzayeva',
      phone: '+998903341122',
      course: 'Ingliz tili · IELTS',
      source: 'Telegram',
      stage: 'new',
      assignee: 'Zuhra M.',
      note: 'Kechki guruh vaqtlarini so\'radi',
      createdAt: today,
    },
    {
      id: `${centerId}-lead-2`,
      centerId,
      fullName: 'Temurbek Ulug\'bekov',
      phone: '+998934452211',
      course: 'Frontend React Pro',
      source: 'Instagram',
      stage: 'initial_contact',
      assignee: 'Zuhra M.',
      note: 'Narx va o\'qituvchi haqida ma\'lumot yuborildi',
      createdAt: today,
    },
    {
      id: `${centerId}-lead-3`,
      centerId,
      fullName: 'Malikabonu Muhiddinova',
      phone: '+998971112233',
      course: 'Matematika DTM',
      source: 'Qo\'ng\'iroq',
      stage: 'no_answer',
      assignee: 'Sarvar A.',
      note: '17:00 dan keyin qayta qo\'ng\'iroq qilish',
      createdAt: today,
    },
    {
      id: `${centerId}-lead-4`,
      centerId,
      fullName: 'Diyorbek Xujamqulov',
      phone: '+998998877665',
      course: 'Ingliz tili · General',
      source: 'Veb-sayt',
      stage: 'informed',
      assignee: 'Zuhra M.',
      note: 'Shartnoma shartlari bilan tanishdi',
      createdAt: today,
    },
    {
      id: `${centerId}-lead-5`,
      centerId,
      fullName: 'Zaynab Hamroqulova',
      phone: '+998909988776',
      course: 'Frontend React Pro',
      source: 'Telegram',
      stage: 'trial_lesson',
      assignee: 'Sarvar A.',
      note: 'Seshanba 16:30 birinchi bepul darsga yozildi',
      createdAt: today,
    },
  ];

  const attendance: AttendanceRecord[] = [
    {
      id: `${centerId}-att-1`,
      centerId,
      groupId: grp1Id,
      studentId: stu1Id,
      studentName: 'Madina Akbarova',
      date: today,
      status: 'present',
      smsSent: true,
    },
    {
      id: `${centerId}-att-2`,
      centerId,
      groupId: grp1Id,
      studentId: stu2Id,
      studentName: 'Sardorbek Olimov',
      date: today,
      status: 'absent',
      smsSent: true,
    },
    {
      id: `${centerId}-att-3`,
      centerId,
      groupId: grp2Id,
      studentId: stu3Id,
      studentName: 'Asilbek Qodirov',
      date: today,
      status: 'present',
      smsSent: false,
    },
  ];

  const transactions: FinanceTransaction[] = [
    {
      id: `${centerId}-trx-1`,
      centerId,
      title: 'IELTS Intensive A1 — Oylik to\'lov',
      studentName: 'Madina Akbarova',
      amountUzs: 650000,
      type: 'income',
      method: 'Click',
      date: today,
    },
    {
      id: `${centerId}-trx-2`,
      centerId,
      title: 'Frontend React Pro — Oylik to\'lov',
      studentName: 'Asilbek Qodirov',
      amountUzs: 850000,
      type: 'income',
      method: 'Uzcard/Humo',
      date: today,
    },
    {
      id: `${centerId}-trx-3`,
      centerId,
      title: 'Xona ijarasi va kommunal',
      studentName: centerName,
      amountUzs: 1200000,
      type: 'expense',
      method: 'Naqd',
      date: today,
    },
  ];

  const staff: StaffMember[] = [
    {
      id: `${centerId}-stf-1`,
      centerId,
      fullName: ownerName,
      role: 'Rahbar',
      phone,
      kpi: 98,
      shiftStatus: 'Smenada',
      salaryUzs: 8500000,
      attendancePct: 100,
    },
    {
      id: `${centerId}-stf-2`,
      centerId,
      fullName: 'Jasur Toshmatov',
      role: "O'qituvchi",
      phone: '+998901239988',
      kpi: 96,
      shiftStatus: 'Darsda',
      salaryUzs: 6400000,
      attendancePct: 98,
    },
    {
      id: `${centerId}-stf-3`,
      centerId,
      fullName: 'Farrux Karimov',
      role: "O'qituvchi",
      phone: '+998934567788',
      kpi: 88,
      shiftStatus: 'Smenada',
      salaryUzs: 5900000,
      attendancePct: 95,
    },
    {
      id: `${centerId}-stf-4`,
      centerId,
      fullName: 'Zuhra Mahmudova',
      role: 'Sotuv menejeri',
      phone: '+998978885544',
      kpi: 91,
      shiftStatus: 'Smenada',
      salaryUzs: 4800000,
      attendancePct: 94,
    },
  ];

  const branches: BranchLocation[] = [
    {
      id: `${centerId}-br-1`,
      centerId,
      name: `${centerName} — Asosiy filial`,
      regionId: region.id,
      address: address || `${region.capital}, Markaziy ko'cha 14`,
      studentCount: 185,
      roomsCount: 8,
      monthlyRevenueUzs: 42500000,
      isMain: true,
      lat: region.lat,
      lng: region.lng,
    },
  ];

  return {
    leads,
    students,
    groups,
    attendance,
    transactions,
    staff,
    branches,
    subscriptionPayments: [],
  };
}

function createInitialDb(): DatabaseSchema {
  const now = Date.now();
  const days = (d: number) => new Date(now + d * 24 * 60 * 60 * 1000).toISOString();

  const seedCenters: Array<{
    id: string;
    ownerName: string;
    phone: string;
    centerName: string;
    regionId: string;
    address: string;
    status: StoredCenter['status'];
    approvedAt: string | null;
    trialEndsAt: string | null;
    subscriptionEndsAt: string | null;
    totalPaidUzs: number;
    branches: Array<{ name: string; regionId: string; address: string; students: number; rooms: number; rev: number }>;
  }> = [
    {
      id: 'ctr-registon-tash',
      ownerName: 'Avazbek Tulovov',
      phone: '+998901001001',
      centerName: 'Registon Akademiyasi',
      regionId: 'tashkent_city',
      address: 'Toshkent, Chilonzor 9-kvartal, 12',
      status: 'approved',
      approvedAt: days(-45),
      trialEndsAt: days(-38),
      subscriptionEndsAt: days(18),
      totalPaidUzs: 40000,
      branches: [
        { name: 'Chilonzor Bosh Filial', regionId: 'tashkent_city', address: 'Chilonzor 9-kvartal, 12', students: 420, rooms: 16, rev: 118000000 },
        { name: 'Yunusobod Filiali', regionId: 'tashkent_city', address: 'Amir Temur shoh ko\'chasi, 88', students: 310, rooms: 12, rev: 86000000 },
      ],
    },
    {
      id: 'ctr-mendeleyev-and',
      ownerName: 'Bahodir Mamajonov',
      phone: '+998902002002',
      centerName: 'Mendeleyev NTM',
      regionId: 'andijan',
      address: 'Andijon, Bobur shoh ko\'chasi, 45',
      status: 'approved',
      approvedAt: days(-25),
      trialEndsAt: days(-18),
      subscriptionEndsAt: days(12),
      totalPaidUzs: 20000,
      branches: [
        { name: 'Andijon Markaz', regionId: 'andijan', address: 'Bobur shoh ko\'chasi, 45', students: 290, rooms: 11, rev: 74000000 },
      ],
    },
    {
      id: 'ctr-english-sam',
      ownerName: 'Nilufar Sotimboyeva',
      phone: '+998903003003',
      centerName: 'English Life Samarqand',
      regionId: 'samarkand',
      address: 'Samarqand, Universitet xiyoboni, 21',
      status: 'approved',
      approvedAt: days(-3),
      trialEndsAt: days(4),
      subscriptionEndsAt: null,
      totalPaidUzs: 0,
      branches: [
        { name: 'Samarqand Filiali', regionId: 'samarkand', address: 'Universitet xiyoboni, 21', students: 215, rooms: 9, rev: 58000000 },
      ],
    },
    {
      id: 'ctr-ithouse-bux',
      ownerName: 'Sardorbek Xasanov',
      phone: '+998904004004',
      centerName: 'IT House Buxoro',
      regionId: 'bukhara',
      address: 'Buxoro, Bahouddin Naqshband ko\'chasi, 18',
      status: 'approved',
      approvedAt: days(-14),
      trialEndsAt: days(-7),
      subscriptionEndsAt: days(23),
      totalPaidUzs: 20000,
      branches: [
        { name: 'Buxoro IT Hub', regionId: 'bukhara', address: 'B. Naqshband ko\'chasi, 18', students: 175, rooms: 7, rev: 49000000 },
      ],
    },
    {
      id: 'ctr-hilal-fer',
      ownerName: 'Ilyos Hayitmurodov',
      phone: '+998905005005',
      centerName: 'Hilal Edu Farg\'ona',
      regionId: 'fergana',
      address: 'Farg\'ona, Al-Farg\'oniy ko\'chasi, 33',
      status: 'approved',
      approvedAt: days(-10),
      trialEndsAt: days(-3),
      subscriptionEndsAt: null,
      totalPaidUzs: 0,
      branches: [
        { name: 'Farg\'ona Asosiy', regionId: 'fergana', address: 'Al-Farg\'oniy ko\'chasi, 33', students: 140, rooms: 6, rev: 36000000 },
      ],
    },
    {
      id: 'ctr-pending-demo',
      ownerName: 'Dilshodbek Tursunov',
      phone: '+998907778899',
      centerName: 'Ziyo IT Academy',
      regionId: 'namangan',
      address: 'Namangan, Navoiy ko\'chasi, 5',
      status: 'pending',
      approvedAt: null,
      trialEndsAt: null,
      subscriptionEndsAt: null,
      totalPaidUzs: 0,
      branches: [
        { name: 'Namangan Markaz', regionId: 'namangan', address: 'Navoiy ko\'chasi, 5', students: 95, rooms: 5, rev: 24000000 },
      ],
    },
  ];

  // Note: Seeded showcase centers use non-loginable placeholder hashes; users create their own credentials on signup.
  const workspaces: Record<string, CenterWorkspaceData> = {};
  const subscriptionPayments: SubscriptionPayment[] = [
    {
      id: 'pay-seed-1',
      centerId: 'ctr-registon-tash',
      centerName: 'Registon Akademiyasi',
      amountUzs: 20000,
      months: 1,
      method: 'click',
      maskedTarget: '+998 90 *** 10 01',
      transactionCode: 'CLK-849201',
      createdAt: days(-40),
      status: 'paid',
    },
    {
      id: 'pay-seed-2',
      centerId: 'ctr-registon-tash',
      centerName: 'Registon Akademiyasi',
      amountUzs: 20000,
      months: 1,
      method: 'uzcard',
      maskedTarget: '8600 **** **** 4412',
      transactionCode: 'UZC-510394',
      createdAt: days(-12),
      status: 'paid',
    },
    {
      id: 'pay-seed-3',
      centerId: 'ctr-mendeleyev-and',
      centerName: 'Mendeleyev NTM',
      amountUzs: 20000,
      months: 1,
      method: 'humo',
      maskedTarget: '9860 **** **** 7781',
      transactionCode: 'HMO-301928',
      createdAt: days(-18),
      status: 'paid',
    },
    {
      id: 'pay-seed-4',
      centerId: 'ctr-ithouse-bux',
      centerName: 'IT House Buxoro',
      amountUzs: 20000,
      months: 1,
      method: 'click',
      maskedTarget: '+998 90 *** 40 04',
      transactionCode: 'CLK-992104',
      createdAt: days(-7),
      status: 'paid',
    },
  ];

  const centers: StoredCenter[] = seedCenters.map((seed) => {
    const ws = createStarterWorkspace(
      seed.id,
      seed.centerName,
      seed.regionId,
      seed.address,
      seed.ownerName,
      seed.phone,
    );
    ws.branches = seed.branches.map((b, idx) => {
      const reg = getRegionById(b.regionId);
      return {
        id: `${seed.id}-br-${idx + 1}`,
        centerId: seed.id,
        name: b.name,
        regionId: b.regionId,
        address: b.address,
        studentCount: b.students,
        roomsCount: b.rooms,
        monthlyRevenueUzs: b.rev,
        isMain: idx === 0,
        lat: reg.lat,
        lng: reg.lng,
      };
    });
    ws.subscriptionPayments = subscriptionPayments.filter((p) => p.centerId === seed.id);
    workspaces[seed.id] = ws;

    return {
      id: seed.id,
      ownerName: seed.ownerName,
      phone: seed.phone,
      centerName: seed.centerName,
      regionId: seed.regionId,
      address: seed.address,
      status: seed.status,
      createdAt: days(-46),
      approvedAt: seed.approvedAt,
      trialEndsAt: seed.trialEndsAt,
      subscriptionEndsAt: seed.subscriptionEndsAt,
      totalPaidUzs: seed.totalPaidUzs,
      passwordHash: hashPassword(crypto.randomBytes(24).toString('hex')),
    };
  });

  return {
    adminCredentialHash: null,
    centers,
    workspaces,
    subscriptionPayments,
    clickInvoices: [],
  };
}

export function loadDatabase(): DatabaseSchema {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    const initial = createInitialDb();
    saveDatabase(initial);
    return initial;
  }
  const raw = fs.readFileSync(DB_FILE, 'utf8');
  return JSON.parse(raw) as DatabaseSchema;
}

export function saveDatabase(db: DatabaseSchema): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

export function recordSubscriptionPayment(
  db: DatabaseSchema,
  center: StoredCenter,
  months: number,
  method: PaymentMethod,
  maskedTarget: string,
  prefix: string,
): SubscriptionPayment {
  const nowMs = Date.now();
  const amountUzs = months * MONTHLY_PRICE_UZS;
  center.subscriptionEndsAt = calculateNextSubscriptionEnd(center.subscriptionEndsAt, nowMs, months);
  center.totalPaidUzs += amountUzs;

  const payment: SubscriptionPayment = {
    id: `pay-${crypto.randomUUID().slice(0, 8)}`,
    centerId: center.id,
    centerName: center.centerName,
    amountUzs,
    months,
    method,
    maskedTarget,
    transactionCode: `${prefix}-${Math.floor(100000 + Math.random() * 900000)}`,
    createdAt: new Date(nowMs).toISOString(),
    status: 'paid',
  };

  db.subscriptionPayments.unshift(payment);
  const ws = db.workspaces[center.id];
  if (ws) {
    ws.subscriptionPayments.unshift(payment);
  }
  return payment;
}

export function approveCenterAndStartTrial(center: StoredCenter): void {
  const nowMs = Date.now();
  center.status = 'approved';
  center.approvedAt = new Date(nowMs).toISOString();
  center.rejectionReason = undefined;
  if (!center.trialEndsAt) {
    center.trialEndsAt = new Date(nowMs + TRIAL_DAYS * 24 * 60 * 60 * 1000).toISOString();
  }
}

export function extendCenterMonths(center: StoredCenter, months: number): void {
  center.subscriptionEndsAt = calculateNextSubscriptionEnd(
    center.subscriptionEndsAt,
    Date.now(),
    Math.max(1, Math.round(months * (BILLING_CYCLE_DAYS / 30))),
  );
}

export function normalizePhoneInput(phone: string): string {
  return normalizeUzbekPhone(phone);
}

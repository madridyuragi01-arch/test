import crypto from 'node:crypto';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  MONTHLY_PRICE_UZS,
  computeSubscriptionState,
  maskCardNumber,
  validateCardInput,
  validateUzbekPhone,
} from './src/shared/billing';
import { getRegionById } from './src/shared/regions';
import type { LeadStage, StaffMember } from './src/shared/types';
import {
  approveCenterAndStartTrial,
  createStarterWorkspace,
  extendCenterMonths,
  hashPassword,
  loadDatabase,
  normalizePhoneInput,
  recordSubscriptionPayment,
  saveDatabase,
  toPublicCenter,
  verifyPassword,
} from './src/server/store';

dotenv.config();

const PORT = 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface TokenPayload {
  role: 'center' | 'admin';
  centerId?: string;
  exp: number;
}

function signToken(payload: Omit<TokenPayload, 'exp'>): string {
  const fullPayload: TokenPayload = {
    ...payload,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): TokenPayload | null {
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

interface AuthedRequest extends Request {
  auth?: TokenPayload;
}

function extractBearer(req: Request): TokenPayload | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return verifyToken(header.slice(7).trim());
}

function requireCenterAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const payload = extractBearer(req);
  if (!payload || payload.role !== 'center' || !payload.centerId) {
    res.status(401).json({ error: 'Tizimga kirish talab qilinadi' });
    return;
  }
  req.auth = payload;
  next();
}

function requireAdminAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const payload = extractBearer(req);
  if (!payload || payload.role !== 'admin') {
    res.status(401).json({ error: 'Admin ruxsati talab qilinadi' });
    return;
  }
  req.auth = payload;
  next();
}

function isNonEmptyString(val: unknown, min = 1, max = 140): val is string {
  return typeof val === 'string' && val.trim().length >= min && val.trim().length <= max;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Public Uzbekistan Map Data (Approved Centers & Branches)
  app.get('/api/public/map', (_req, res) => {
    const db = loadDatabase();
    const approvedCenters = db.centers.filter((c) => c.status === 'approved');
    const branches = approvedCenters.flatMap((center) => {
      const ws = db.workspaces[center.id];
      return (ws?.branches ?? []).map((b) => ({
        id: b.id,
        centerId: center.id,
        centerName: center.centerName,
        branchName: b.name,
        regionId: b.regionId,
        address: b.address,
        studentCount: b.studentCount,
        roomsCount: b.roomsCount,
        isMain: b.isMain,
      }));
    });

    res.json({
      totalCenters: approvedCenters.length,
      totalStudents: branches.reduce((sum, b) => sum + b.studentCount, 0),
      branches,
    });
  });

  // Center Registration (creates pending application for Admin Panel)
  app.post('/api/auth/register', (req, res) => {
    const { ownerName, phone, centerName, regionId, address, password } = req.body ?? {};

    if (!isNonEmptyString(ownerName, 2, 80)) {
      res.status(400).json({ error: 'Ism-familiyangizni to\'liq kiriting' });
      return;
    }
    if (!isNonEmptyString(phone, 9, 25) || !validateUzbekPhone(phone)) {
      res.status(400).json({ error: 'Telefon raqamini +998 XX XXX XX XX formatida kiriting' });
      return;
    }
    if (!isNonEmptyString(centerName, 2, 100)) {
      res.status(400).json({ error: "O'quv markazi nomini kiriting" });
      return;
    }
    if (!isNonEmptyString(password, 6, 100)) {
      res.status(400).json({ error: "Parol kamida 6 ta belgidan iborat bo'lishi kerak" });
      return;
    }

    const normalizedPhone = normalizePhoneInput(phone);
    const db = loadDatabase();
    const duplicate = db.centers.find((c) => c.phone === normalizedPhone);
    if (duplicate) {
      res.status(409).json({
        error: 'Ushbu telefon raqami bilan markaz allaqachon ro\'yxatdan o\'tgan',
      });
      return;
    }

    const region = getRegionById(typeof regionId === 'string' ? regionId : 'tashkent_city');
    const cleanAddress = isNonEmptyString(address, 2, 160)
      ? address.trim()
      : `${region.capital}, Markaziy ko'cha`;

    const id = `ctr-${crypto.randomUUID().slice(0, 8)}`;
    const nowIso = new Date().toISOString();

    const newCenter = {
      id,
      ownerName: ownerName.trim(),
      phone: normalizedPhone,
      centerName: centerName.trim(),
      regionId: region.id,
      address: cleanAddress,
      status: 'pending' as const,
      createdAt: nowIso,
      approvedAt: null,
      trialEndsAt: null,
      subscriptionEndsAt: null,
      totalPaidUzs: 0,
      passwordHash: hashPassword(password),
    };

    db.centers.unshift(newCenter);
    db.workspaces[id] = createStarterWorkspace(
      id,
      newCenter.centerName,
      newCenter.regionId,
      newCenter.address,
      newCenter.ownerName,
      newCenter.phone,
    );
    saveDatabase(db);

    const token = signToken({ role: 'center', centerId: id });
    const publicProfile = toPublicCenter(newCenter);
    res.status(201).json({
      token,
      center: publicProfile,
      subscription: computeSubscriptionState(publicProfile),
      message: "Arizangiz qabul qilindi va Admin panelga yuborildi. Ruxsat berilgandan so'ng tizimga kirishingiz mumkin.",
    });
  });

  // Center Login
  app.post('/api/auth/login', (req, res) => {
    const { phone, password } = req.body ?? {};
    if (!isNonEmptyString(phone, 7, 25) || !isNonEmptyString(password, 1, 100)) {
      res.status(400).json({ error: 'Telefon raqami va parolni kiriting' });
      return;
    }
    const normalizedPhone = normalizePhoneInput(phone);
    const db = loadDatabase();
    const center = db.centers.find((c) => c.phone === normalizedPhone);
    if (!center || !verifyPassword(password, center.passwordHash)) {
      res.status(401).json({ error: 'Telefon raqami yoki parol noto\'g\'ri' });
      return;
    }

    const token = signToken({ role: 'center', centerId: center.id });
    const publicProfile = toPublicCenter(center);
    res.json({
      token,
      center: publicProfile,
      subscription: computeSubscriptionState(publicProfile),
    });
  });

  // Current Authenticated Center Status (works even while pending so user can poll/check status)
  app.get('/api/auth/me', requireCenterAuth, (req: AuthedRequest, res) => {
    const db = loadDatabase();
    const center = db.centers.find((c) => c.id === req.auth?.centerId);
    if (!center) {
      res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
      return;
    }
    const publicProfile = toPublicCenter(center);
    res.json({
      center: publicProfile,
      subscription: computeSubscriptionState(publicProfile),
    });
  });

  // Admin Auth Status (for first-run inline claim or env passcode check)
  app.get('/api/admin/status', (_req, res) => {
    const db = loadDatabase();
    const envConfigured = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    res.json({
      envConfigured,
      claimed: envConfigured || Boolean(db.adminCredentialHash),
    });
  });

  // First-run Admin Claim (atomic one-time bootstrap when ADMIN_PASSCODE is unset)
  app.post('/api/admin/claim', (req, res) => {
    const envCode = process.env.ADMIN_PASSCODE?.trim();
    if (envCode) {
      res.status(403).json({ error: 'Admin paroli server muhitida allaqachon sozlangan' });
      return;
    }
    const db = loadDatabase();
    if (db.adminCredentialHash) {
      res.status(409).json({ error: 'Admin paroli allaqachon o\'rnatilgan' });
      return;
    }
    const { passcode } = req.body ?? {};
    if (!isNonEmptyString(passcode, 6, 100)) {
      res.status(400).json({ error: 'Admin paroli kamida 6 ta belgidan iborat bo\'lishi kerak' });
      return;
    }
    db.adminCredentialHash = hashPassword(passcode);
    saveDatabase(db);
    const token = signToken({ role: 'admin' });
    res.status(201).json({ token });
  });

  // Admin Login
  app.post('/api/admin/login', (req, res) => {
    const { passcode } = req.body ?? {};
    if (!isNonEmptyString(passcode, 1, 100)) {
      res.status(400).json({ error: 'Admin parolini kiriting' });
      return;
    }
    const envCode = process.env.ADMIN_PASSCODE?.trim();
    if (envCode) {
      const a = Buffer.from(passcode);
      const b = Buffer.from(envCode);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        res.status(401).json({ error: 'Admin paroli noto\'g\'ri' });
        return;
      }
      res.json({ token: signToken({ role: 'admin' }) });
      return;
    }

    const db = loadDatabase();
    if (!db.adminCredentialHash) {
      res.status(409).json({ error: 'Avval admin parolini yarating', needsClaim: true });
      return;
    }
    if (!verifyPassword(passcode, db.adminCredentialHash)) {
      res.status(401).json({ error: 'Admin paroli noto\'g\'ri' });
      return;
    }
    res.json({ token: signToken({ role: 'admin' }) });
  });

  // Super Admin Overview
  app.get('/api/admin/overview', requireAdminAuth, (_req, res) => {
    const db = loadDatabase();
    const centers = db.centers.map((c) => {
      const pub = toPublicCenter(c);
      const ws = db.workspaces[c.id];
      return {
        ...pub,
        subscription: computeSubscriptionState(pub),
        studentsCount: ws?.students.length ?? 0,
        branchesCount: ws?.branches.length ?? 0,
      };
    });

    const totalRevenueUzs = db.subscriptionPayments.reduce((sum, p) => sum + p.amountUzs, 0);
    const clickRevenueUzs = db.subscriptionPayments
      .filter((p) => p.method === 'click')
      .reduce((sum, p) => sum + p.amountUzs, 0);
    const cardRevenueUzs = totalRevenueUzs - clickRevenueUzs;

    res.json({
      centers,
      payments: db.subscriptionPayments,
      stats: {
        pendingCount: centers.filter((c) => c.status === 'pending').length,
        approvedCount: centers.filter((c) => c.status === 'approved').length,
        trialCount: centers.filter((c) => c.subscription.status === 'trial').length,
        paidActiveCount: centers.filter((c) => c.subscription.status === 'active').length,
        totalRevenueUzs,
        clickRevenueUzs,
        cardRevenueUzs,
      },
    });
  });

  app.post('/api/admin/centers/:id/approve', requireAdminAuth, (req, res) => {
    const db = loadDatabase();
    const center = db.centers.find((c) => c.id === req.params.id);
    if (!center) {
      res.status(404).json({ error: 'Markaz topilmadi' });
      return;
    }
    approveCenterAndStartTrial(center);
    saveDatabase(db);
    const pub = toPublicCenter(center);
    res.json({ center: pub, subscription: computeSubscriptionState(pub) });
  });

  app.post('/api/admin/centers/:id/reject', requireAdminAuth, (req, res) => {
    const db = loadDatabase();
    const center = db.centers.find((c) => c.id === req.params.id);
    if (!center) {
      res.status(404).json({ error: 'Markaz topilmadi' });
      return;
    }
    const reason = isNonEmptyString(req.body?.reason, 1, 200)
      ? req.body.reason.trim()
      : "Ma'lumotlar admin tomonidan rad etildi";
    center.status = 'rejected';
    center.rejectionReason = reason;
    saveDatabase(db);
    res.json({ center: toPublicCenter(center) });
  });

  app.post('/api/admin/centers/:id/suspend', requireAdminAuth, (req, res) => {
    const db = loadDatabase();
    const center = db.centers.find((c) => c.id === req.params.id);
    if (!center) {
      res.status(404).json({ error: 'Markaz topilmadi' });
      return;
    }
    center.status = center.status === 'suspended' ? 'approved' : 'suspended';
    saveDatabase(db);
    res.json({ center: toPublicCenter(center) });
  });

  // Allows admin to expire a center's trial/subscription to verify the 20,000 UZS paywall
  app.post('/api/admin/centers/:id/expire-trial', requireAdminAuth, (req, res) => {
    const db = loadDatabase();
    const center = db.centers.find((c) => c.id === req.params.id);
    if (!center) {
      res.status(404).json({ error: 'Markaz topilmadi' });
      return;
    }
    const pastIso = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    center.trialEndsAt = pastIso;
    center.subscriptionEndsAt = null;
    saveDatabase(db);
    const pub = toPublicCenter(center);
    res.json({ center: pub, subscription: computeSubscriptionState(pub) });
  });

  app.post('/api/admin/centers/:id/extend', requireAdminAuth, (req, res) => {
    const db = loadDatabase();
    const center = db.centers.find((c) => c.id === req.params.id);
    if (!center) {
      res.status(404).json({ error: 'Markaz topilmadi' });
      return;
    }
    const months = Number(req.body?.months) || 1;
    if (center.status !== 'approved') {
      approveCenterAndStartTrial(center);
    }
    extendCenterMonths(center, months);
    saveDatabase(db);
    const pub = toPublicCenter(center);
    res.json({ center: pub, subscription: computeSubscriptionState(pub) });
  });

  // Workspace access guard helper
  function loadApprovedActiveCenter(req: AuthedRequest, res: Response, allowExpired = false) {
    const db = loadDatabase();
    const center = db.centers.find((c) => c.id === req.auth?.centerId);
    if (!center) {
      res.status(404).json({ error: 'Markaz topilmadi' });
      return null;
    }
    if (center.status !== 'approved') {
      res.status(403).json({
        code: 'NOT_APPROVED',
        status: center.status,
        error: "Arizangiz hali admin tomonidan tasdiqlanmagan",
      });
      return null;
    }
    const pub = toPublicCenter(center);
    const sub = computeSubscriptionState(pub);
    if (!allowExpired && !sub.isAccessAllowed) {
      res.status(402).json({
        code: 'SUBSCRIPTION_EXPIRED',
        error: `7 kunlik bepul davr tugadi. Davom etish uchun oyiga ${MONTHLY_PRICE_UZS.toLocaleString('ru-RU')} so'm obunani faollashtiring.`,
        subscription: sub,
      });
      return null;
    }
    return { db, center, sub };
  }

  // Get Workspace Data
  app.get('/api/workspace', requireCenterAuth, (req: AuthedRequest, res) => {
    const ctx = loadApprovedActiveCenter(req, res, false);
    if (!ctx) return;
    const ws = ctx.db.workspaces[ctx.center.id];
    res.json({
      center: toPublicCenter(ctx.center),
      subscription: ctx.sub,
      workspace: ws,
    });
  });

  // Simulate trial expiration for current center (accessible inside billing settings for instant verification)
  app.post('/api/billing/simulate-expiry', requireCenterAuth, (req: AuthedRequest, res) => {
    const ctx = loadApprovedActiveCenter(req, res, true);
    if (!ctx) return;
    ctx.center.trialEndsAt = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    ctx.center.subscriptionEndsAt = null;
    saveDatabase(ctx.db);
    const pub = toPublicCenter(ctx.center);
    res.json({ center: pub, subscription: computeSubscriptionState(pub) });
  });

  // Billing: Click Initiate
  app.post('/api/billing/click/initiate', requireCenterAuth, (req: AuthedRequest, res) => {
    const ctx = loadApprovedActiveCenter(req, res, true);
    if (!ctx) return;
    const { phone, months } = req.body ?? {};
    if (!isNonEmptyString(phone, 9, 25) || !validateUzbekPhone(phone)) {
      res.status(400).json({ error: 'Click ulangan telefon raqamingizni +998 XX XXX XX XX formatida kiriting' });
      return;
    }
    const safeMonths = Math.max(1, Math.min(12, Math.floor(Number(months) || 1)));
    const amountUzs = safeMonths * MONTHLY_PRICE_UZS;
    const otpCode = String(Math.floor(10000 + Math.random() * 90000));
    const invoiceId = `clk-${crypto.randomUUID().slice(0, 8)}`;

    ctx.db.clickInvoices = ctx.db.clickInvoices.filter(
      (inv) => Date.parse(inv.expiresAt) > Date.now(),
    );
    ctx.db.clickInvoices.push({
      id: invoiceId,
      centerId: ctx.center.id,
      phone: normalizePhoneInput(phone),
      months: safeMonths,
      amountUzs,
      otpCode,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    });
    saveDatabase(ctx.db);

    res.json({
      invoiceId,
      amountUzs,
      months: safeMonths,
      maskedPhone: `${normalizePhoneInput(phone).slice(0, 7)} *** ${normalizePhoneInput(phone).slice(-4)}`,
      demoOtpHint: otpCode,
    });
  });

  // Billing: Click Confirm OTP
  app.post('/api/billing/click/confirm', requireCenterAuth, (req: AuthedRequest, res) => {
    const ctx = loadApprovedActiveCenter(req, res, true);
    if (!ctx) return;
    const { invoiceId, otpCode } = req.body ?? {};
    const inv = ctx.db.clickInvoices.find(
      (i) => i.id === invoiceId && i.centerId === ctx.center.id,
    );
    if (!inv) {
      res.status(404).json({ error: 'Click hisob-fakturasi topilmadi yoki muddati tugagan' });
      return;
    }
    if (String(otpCode ?? '').trim() !== inv.otpCode) {
      res.status(400).json({ error: 'Tasdiqlash kodi noto\'g\'ri' });
      return;
    }

    ctx.db.clickInvoices = ctx.db.clickInvoices.filter((i) => i.id !== inv.id);
    const maskedPhone = `${inv.phone.slice(0, 7)} *** ${inv.phone.slice(-4)}`;
    const payment = recordSubscriptionPayment(
      ctx.db,
      ctx.center,
      inv.months,
      'click',
      maskedPhone,
      'CLK',
    );
    saveDatabase(ctx.db);

    const pub = toPublicCenter(ctx.center);
    res.json({
      payment,
      center: pub,
      subscription: computeSubscriptionState(pub),
    });
  });

  // Billing: Bank Card Payment (Uzcard / Humo / Visa / Mastercard)
  app.post('/api/billing/card/pay', requireCenterAuth, (req: AuthedRequest, res) => {
    const ctx = loadApprovedActiveCenter(req, res, true);
    if (!ctx) return;
    const { cardNumber, expiry, cvv, holderName, months } = req.body ?? {};
    const check = validateCardInput({
      cardNumber: String(cardNumber ?? ''),
      expiry: String(expiry ?? ''),
      cvv: cvv ? String(cvv) : undefined,
      holderName: String(holderName ?? ''),
    });
    if (!check.valid || !check.network) {
      res.status(400).json({ error: check.error || 'Karta ma\'lumotlari noto\'g\'ri' });
      return;
    }

    const safeMonths = Math.max(1, Math.min(12, Math.floor(Number(months) || 1)));
    const prefixMap = {
      uzcard: 'UZC',
      humo: 'HMO',
      visa: 'VSA',
      mastercard: 'MCD',
      click: 'CLK',
    } as const;

    const payment = recordSubscriptionPayment(
      ctx.db,
      ctx.center,
      safeMonths,
      check.network,
      maskCardNumber(String(cardNumber)),
      prefixMap[check.network],
    );
    saveDatabase(ctx.db);

    const pub = toPublicCenter(ctx.center);
    res.json({
      payment,
      center: pub,
      subscription: computeSubscriptionState(pub),
    });
  });

  // Workspace CRUD: Leads
  app.post('/api/workspace/leads', requireCenterAuth, (req: AuthedRequest, res) => {
    const ctx = loadApprovedActiveCenter(req, res, false);
    if (!ctx) return;
    const { fullName, phone, course, source, note } = req.body ?? {};
    if (!isNonEmptyString(fullName, 2, 80) || !isNonEmptyString(phone, 7, 25)) {
      res.status(400).json({ error: 'Lid ismi va telefon raqami majburiy' });
      return;
    }
    const ws = ctx.db.workspaces[ctx.center.id];
    const lead = {
      id: `lead-${crypto.randomUUID().slice(0, 8)}`,
      centerId: ctx.center.id,
      fullName: fullName.trim(),
      phone: normalizePhoneInput(phone),
      course: isNonEmptyString(course, 2, 80) ? course.trim() : 'Ingliz tili',
      source: (['Telegram', 'Instagram', "Qo'ng'iroq", 'Veb-sayt'].includes(source)
        ? source
        : 'Telegram') as 'Telegram' | 'Instagram' | "Qo'ng'iroq" | 'Veb-sayt',
      stage: 'new' as LeadStage,
      assignee: ctx.center.ownerName,
      note: isNonEmptyString(note, 1, 180) ? note.trim() : 'Yangi murojaat',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    ws.leads.unshift(lead);
    saveDatabase(ctx.db);
    res.status(201).json({ lead });
  });

  app.patch('/api/workspace/leads/:id/stage', requireCenterAuth, (req: AuthedRequest, res) => {
    const ctx = loadApprovedActiveCenter(req, res, false);
    if (!ctx) return;
    const { stage } = req.body ?? {};
    const allowed: LeadStage[] = ['new', 'initial_contact', 'no_answer', 'informed', 'trial_lesson'];
    if (!allowed.includes(stage)) {
      res.status(400).json({ error: 'Noto\'g\'ri bosqich' });
      return;
    }
    const ws = ctx.db.workspaces[ctx.center.id];
    const lead = ws.leads.find((l) => l.id === req.params.id);
    if (!lead) {
      res.status(404).json({ error: 'Lid topilmadi' });
      return;
    }
    lead.stage = stage;
    saveDatabase(ctx.db);
    res.json({ lead });
  });

  app.delete('/api/workspace/leads/:id', requireCenterAuth, (req: AuthedRequest, res) => {
    const ctx = loadApprovedActiveCenter(req, res, false);
    if (!ctx) return;
    const ws = ctx.db.workspaces[ctx.center.id];
    ws.leads = ws.leads.filter((l) => l.id !== req.params.id);
    saveDatabase(ctx.db);
    res.json({ ok: true });
  });

  // Workspace CRUD: Students & Student Tuition Payments
  app.post('/api/workspace/students', requireCenterAuth, (req: AuthedRequest, res) => {
    const ctx = loadApprovedActiveCenter(req, res, false);
    if (!ctx) return;
    const { fullName, phone, parentPhone, groupId, initialBalance } = req.body ?? {};
    if (!isNonEmptyString(fullName, 2, 80) || !isNonEmptyString(phone, 7, 25)) {
      res.status(400).json({ error: "O'quvchi ismi va telefoni majburiy" });
      return;
    }
    const ws = ctx.db.workspaces[ctx.center.id];
    const group = ws.groups.find((g) => g.id === groupId) ?? ws.groups[0];
    const balanceUzs = Number.isFinite(Number(initialBalance)) ? Number(initialBalance) : 0;

    const student = {
      id: `stu-${crypto.randomUUID().slice(0, 8)}`,
      centerId: ctx.center.id,
      fullName: fullName.trim(),
      phone: normalizePhoneInput(phone),
      parentPhone: isNonEmptyString(parentPhone, 7, 25)
        ? normalizePhoneInput(parentPhone)
        : normalizePhoneInput(phone),
      groupId: group?.id ?? 'default',
      groupName: group?.name ?? 'Umumiy guruh',
      balanceUzs,
      coins: 100,
      attendanceRate: 100,
      status: (balanceUzs < 0 ? 'debtor' : 'active') as 'active' | 'debtor',
      joinedAt: new Date().toISOString().slice(0, 10),
    };
    ws.students.unshift(student);
    if (group) group.studentCount += 1;
    saveDatabase(ctx.db);
    res.status(201).json({ student });
  });

  app.post('/api/workspace/students/:id/pay', requireCenterAuth, (req: AuthedRequest, res) => {
    const ctx = loadApprovedActiveCenter(req, res, false);
    if (!ctx) return;
    const amount = Number(req.body?.amountUzs);
    const method = req.body?.method;
    if (!Number.isFinite(amount) || amount <= 0) {
      res.status(400).json({ error: "To'lov summasi musbat bo'lishi kerak" });
      return;
    }
    const ws = ctx.db.workspaces[ctx.center.id];
    const student = ws.students.find((s) => s.id === req.params.id);
    if (!student) {
      res.status(404).json({ error: "O'quvchi topilmadi" });
      return;
    }
    student.balanceUzs += amount;
    student.coins += 25;
    student.status = student.balanceUzs < 0 ? 'debtor' : 'active';

    const trx = {
      id: `trx-${crypto.randomUUID().slice(0, 8)}`,
      centerId: ctx.center.id,
      title: `${student.groupName} — Kurs to'lovi`,
      studentName: student.fullName,
      amountUzs: amount,
      type: 'income' as const,
      method: (['Click', 'Uzcard/Humo', 'Naqd', 'Payme'].includes(method) ? method : 'Click') as
        | 'Click'
        | 'Uzcard/Humo'
        | 'Naqd'
        | 'Payme',
      date: new Date().toISOString().slice(0, 10),
    };
    ws.transactions.unshift(trx);
    saveDatabase(ctx.db);
    res.json({ student, transaction: trx });
  });

  // Workspace CRUD: Groups & Attendance
  app.post('/api/workspace/groups', requireCenterAuth, (req: AuthedRequest, res) => {
    const ctx = loadApprovedActiveCenter(req, res, false);
    if (!ctx) return;
    const { name, course, teacherName, room, scheduleDays, timeSlot, monthlyFeeUzs } = req.body ?? {};
    if (!isNonEmptyString(name, 2, 80) || !isNonEmptyString(course, 2, 80)) {
      res.status(400).json({ error: 'Guruh nomi va fan nomi majburiy' });
      return;
    }
    const ws = ctx.db.workspaces[ctx.center.id];
    const group = {
      id: `grp-${crypto.randomUUID().slice(0, 8)}`,
      centerId: ctx.center.id,
      name: name.trim(),
      course: course.trim(),
      teacherName: isNonEmptyString(teacherName, 2, 80) ? teacherName.trim() : 'Jasur Toshmatov',
      room: isNonEmptyString(room, 1, 30) ? room.trim() : '101-xona',
      scheduleDays: (['Du · Chor · Jum', 'Se · Pay · Shan', 'Har kuni'].includes(scheduleDays)
        ? scheduleDays
        : 'Du · Chor · Jum') as 'Du · Chor · Jum' | 'Se · Pay · Shan' | 'Har kuni',
      timeSlot: isNonEmptyString(timeSlot, 3, 30) ? timeSlot.trim() : '14:00 - 16:00',
      monthlyFeeUzs: Number(monthlyFeeUzs) > 0 ? Number(monthlyFeeUzs) : 550000,
      studentCount: 0,
      capacity: 18,
    };
    ws.groups.unshift(group);
    saveDatabase(ctx.db);
    res.status(201).json({ group });
  });

  app.post('/api/workspace/attendance', requireCenterAuth, (req: AuthedRequest, res) => {
    const ctx = loadApprovedActiveCenter(req, res, false);
    if (!ctx) return;
    const { groupId, studentId, status } = req.body ?? {};
    if (!['present', 'absent', 'late'].includes(status)) {
      res.status(400).json({ error: "Noto'g'ri davomat holati" });
      return;
    }
    const ws = ctx.db.workspaces[ctx.center.id];
    const student = ws.students.find((s) => s.id === studentId);
    if (!student) {
      res.status(404).json({ error: "O'quvchi topilmadi" });
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const existing = ws.attendance.find(
      (a) => a.studentId === student.id && a.groupId === (groupId || student.groupId) && a.date === today,
    );
    if (existing) {
      existing.status = status;
      existing.smsSent = status === 'absent';
    } else {
      ws.attendance.unshift({
        id: `att-${crypto.randomUUID().slice(0, 8)}`,
        centerId: ctx.center.id,
        groupId: groupId || student.groupId,
        studentId: student.id,
        studentName: student.fullName,
        date: today,
        status,
        smsSent: status === 'absent',
      });
    }
    if (status === 'present') {
      student.coins += 10;
      student.attendanceRate = Math.min(100, student.attendanceRate + 1);
    } else if (status === 'absent') {
      student.attendanceRate = Math.max(40, student.attendanceRate - 2);
    }
    saveDatabase(ctx.db);
    res.json({ attendance: ws.attendance, student });
  });

  // Workspace CRUD: Staff & Branches (for interactive Uzbekistan Map)
  app.post('/api/workspace/staff', requireCenterAuth, (req: AuthedRequest, res) => {
    const ctx = loadApprovedActiveCenter(req, res, false);
    if (!ctx) return;
    const { fullName, role, phone, salaryUzs } = req.body ?? {};
    if (!isNonEmptyString(fullName, 2, 80)) {
      res.status(400).json({ error: 'Xodim ismi majburiy' });
      return;
    }
    const ws = ctx.db.workspaces[ctx.center.id];
    const member = {
      id: `stf-${crypto.randomUUID().slice(0, 8)}`,
      centerId: ctx.center.id,
      fullName: fullName.trim(),
      role: (['Rahbar', "O'qituvchi", 'Sotuv menejeri', 'Administrator', 'Kassir'].includes(role)
        ? role
        : "O'qituvchi") as StaffMember['role'],
      phone: isNonEmptyString(phone, 7, 25) ? normalizePhoneInput(phone) : '+998901112233',
      kpi: 90,
      shiftStatus: 'Smenada' as const,
      salaryUzs: Number(salaryUzs) > 0 ? Number(salaryUzs) : 5000000,
      attendancePct: 97,
    };
    ws.staff.push(member);
    saveDatabase(ctx.db);
    res.status(201).json({ member });
  });

  app.post('/api/workspace/branches', requireCenterAuth, (req: AuthedRequest, res) => {
    const ctx = loadApprovedActiveCenter(req, res, false);
    if (!ctx) return;
    const { name, regionId, address, roomsCount, studentCount } = req.body ?? {};
    if (!isNonEmptyString(name, 2, 100) || !isNonEmptyString(address, 3, 160)) {
      res.status(400).json({ error: 'Filial nomi va manzili majburiy' });
      return;
    }
    const region = getRegionById(typeof regionId === 'string' ? regionId : ctx.center.regionId);
    const ws = ctx.db.workspaces[ctx.center.id];
    const branch = {
      id: `br-${crypto.randomUUID().slice(0, 8)}`,
      centerId: ctx.center.id,
      name: name.trim(),
      regionId: region.id,
      address: address.trim(),
      studentCount: Math.max(0, Number(studentCount) || 45),
      roomsCount: Math.max(1, Number(roomsCount) || 5),
      monthlyRevenueUzs: (Math.max(0, Number(studentCount) || 45)) * 450000,
      isMain: false,
      lat: region.lat,
      lng: region.lng,
    };
    ws.branches.push(branch);
    saveDatabase(ctx.db);
    res.status(201).json({ branch });
  });

  app.delete('/api/workspace/branches/:id', requireCenterAuth, (req: AuthedRequest, res) => {
    const ctx = loadApprovedActiveCenter(req, res, false);
    if (!ctx) return;
    const ws = ctx.db.workspaces[ctx.center.id];
    const target = ws.branches.find((b) => b.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Filial topilmadi' });
      return;
    }
    if (target.isMain) {
      res.status(400).json({ error: 'Asosiy filialni o\'chirish mumkin emas' });
      return;
    }
    ws.branches = ws.branches.filter((b) => b.id !== req.params.id);
    saveDatabase(ctx.db);
    res.json({ ok: true });
  });

  // Vite dev middleware or static dist serving
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EduTizim server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start EduTizim server:', err);
  process.exit(1);
});

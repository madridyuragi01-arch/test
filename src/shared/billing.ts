import type { PaymentMethod, PublicCenterProfile, SubscriptionStatus } from './types';

export const MONTHLY_PRICE_UZS = 20_000;
export const TRIAL_DAYS = 7;
export const BILLING_CYCLE_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

export interface ComputedSubscriptionState {
  status: SubscriptionStatus;
  isAccessAllowed: boolean;
  daysRemaining: number;
  hoursRemaining: number;
  activeUntil: string | null;
  trialProgressPct: number;
}

export function computeSubscriptionState(
  center: Pick<PublicCenterProfile, 'status' | 'trialEndsAt' | 'subscriptionEndsAt'>,
  nowMs: number = Date.now(),
): ComputedSubscriptionState {
  if (center.status !== 'approved') {
    return {
      status: 'unstarted',
      isAccessAllowed: false,
      daysRemaining: 0,
      hoursRemaining: 0,
      activeUntil: null,
      trialProgressPct: 0,
    };
  }

  const subEndMs = center.subscriptionEndsAt ? Date.parse(center.subscriptionEndsAt) : 0;
  if (Number.isFinite(subEndMs) && subEndMs > nowMs) {
    const diff = subEndMs - nowMs;
    return {
      status: 'active',
      isAccessAllowed: true,
      daysRemaining: Math.floor(diff / DAY_MS),
      hoursRemaining: Math.floor((diff % DAY_MS) / HOUR_MS),
      activeUntil: center.subscriptionEndsAt,
      trialProgressPct: 100,
    };
  }

  const trialEndMs = center.trialEndsAt ? Date.parse(center.trialEndsAt) : 0;
  if (Number.isFinite(trialEndMs) && trialEndMs > nowMs) {
    const diff = trialEndMs - nowMs;
    const totalTrialMs = TRIAL_DAYS * DAY_MS;
    const elapsed = Math.max(0, totalTrialMs - diff);
    const trialProgressPct = Math.min(100, Math.max(0, Math.round((elapsed / totalTrialMs) * 100)));
    return {
      status: 'trial',
      isAccessAllowed: true,
      daysRemaining: Math.floor(diff / DAY_MS),
      hoursRemaining: Math.floor((diff % DAY_MS) / HOUR_MS),
      activeUntil: center.trialEndsAt,
      trialProgressPct,
    };
  }

  return {
    status: 'expired',
    isAccessAllowed: false,
    daysRemaining: 0,
    hoursRemaining: 0,
    activeUntil: center.subscriptionEndsAt || center.trialEndsAt || null,
    trialProgressPct: 100,
  };
}

export function calculateNextSubscriptionEnd(
  currentSubscriptionEndsAt: string | null,
  nowMs: number = Date.now(),
  months: number = 1,
): string {
  const safeMonths = Math.max(1, Math.min(24, Math.floor(months)));
  const currentMs = currentSubscriptionEndsAt ? Date.parse(currentSubscriptionEndsAt) : 0;
  const baseMs = Number.isFinite(currentMs) && currentMs > nowMs ? currentMs : nowMs;
  return new Date(baseMs + safeMonths * BILLING_CYCLE_DAYS * DAY_MS).toISOString();
}

export function calculateSubscriptionAmount(months: number = 1): number {
  const safeMonths = Math.max(1, Math.min(24, Math.floor(months)));
  return safeMonths * MONTHLY_PRICE_UZS;
}

export function detectCardNetwork(rawNumber: string): PaymentMethod | 'unknown' {
  const digits = rawNumber.replace(/\D/g, '');
  if (!digits) return 'unknown';
  if (digits.startsWith('8600') || digits.startsWith('5614')) return 'uzcard';
  if (digits.startsWith('9860')) return 'humo';
  if (digits.startsWith('4')) return 'visa';
  if (/^(5[1-5]|222[1-9]|22[3-9]|2[3-6]|27[0-1]|2720)/.test(digits)) return 'mastercard';
  return 'unknown';
}

export function formatCardNumber(rawNumber: string): string {
  const digits = rawNumber.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

export function maskCardNumber(rawNumber: string): string {
  const digits = rawNumber.replace(/\D/g, '');
  if (digits.length < 8) return '**** **** **** ****';
  return `${digits.slice(0, 4)} **** **** ${digits.slice(-4)}`;
}

export function validateCardInput(input: {
  cardNumber: string;
  expiry: string;
  cvv?: string;
  holderName: string;
  nowDate?: Date;
}): { valid: boolean; error?: string; network?: PaymentMethod } {
  const digits = input.cardNumber.replace(/\D/g, '');
  if (digits.length !== 16) {
    return { valid: false, error: "Karta raqami 16 ta raqamdan iborat bo'lishi kerak" };
  }

  const network = detectCardNetwork(digits);
  if (network === 'unknown') {
    return {
      valid: false,
      error: 'Uzcard (8600), Humo (9860), Visa (4...) yoki Mastercard (5...) kartasini kiriting',
    };
  }

  const expMatch = /^(\d{2})\/(\d{2})$/.exec(input.expiry.trim());
  if (!expMatch) {
    return { valid: false, error: "Amal qilish muddati OO/YY formatida bo'lishi kerak" };
  }

  const month = Number(expMatch[1]);
  const year = 2000 + Number(expMatch[2]);
  if (month < 1 || month > 12) {
    return { valid: false, error: "Oy 01 dan 12 gacha bo'lishi kerak" };
  }

  const now = input.nowDate ?? new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  if (year < currentYear || (year === currentYear && month < currentMonth)) {
    return { valid: false, error: 'Kartaning amal qilish muddati tugagan' };
  }

  if (network === 'visa' || network === 'mastercard') {
    const cvvDigits = (input.cvv ?? '').replace(/\D/g, '');
    if (cvvDigits.length !== 3) {
      return { valid: false, error: 'Visa/Mastercard uchun 3 xonali CVV kodni kiriting' };
    }
  }

  if (input.holderName.trim().length < 3) {
    return { valid: false, error: 'Karta egasining ism-familiyasini kiriting' };
  }

  return { valid: true, network };
}

export function normalizeUzbekPhone(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length === 9) {
    return `+998${digits}`;
  }
  if (digits.length === 12 && digits.startsWith('998')) {
    return `+${digits}`;
  }
  return rawPhone.trim();
}

export function validateUzbekPhone(rawPhone: string): boolean {
  const normalized = normalizeUzbekPhone(rawPhone);
  return /^\+998\d{9}$/.test(normalized);
}

export function formatUzs(amount: number): string {
  const rounded = Math.round(amount);
  const formatted = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${formatted} so'm`;
}

import React, { useState } from 'react';
import { CheckCircle2, CreditCard, Lock, ShieldCheck, Smartphone, X } from 'lucide-react';
import {
  MONTHLY_PRICE_UZS,
  calculateSubscriptionAmount,
  detectCardNetwork,
  formatCardNumber,
  formatUzs,
  validateCardInput,
  validateUzbekPhone,
} from '../shared/billing';
import type { PublicCenterProfile, SubscriptionPayment } from '../shared/types';
import type { ComputedSubscriptionState } from '../shared/billing';

interface PaymentCheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  token: string;
  defaultPhone: string;
  defaultHolderName: string;
  onPaymentSuccess: (data: {
    center: PublicCenterProfile;
    subscription: ComputedSubscriptionState;
    payment: SubscriptionPayment;
  }) => void;
}

export const PaymentCheckoutModal: React.FC<PaymentCheckoutModalProps> = ({
  isOpen,
  onClose,
  token,
  defaultPhone,
  defaultHolderName,
  onPaymentSuccess,
}) => {
  const [methodTab, setMethodTab] = useState<'click' | 'card'>('click');
  const [months, setMonths] = useState<number>(1);

  // Click state
  const [clickPhone, setClickPhone] = useState(defaultPhone || '+998 ');
  const [clickInvoiceId, setClickInvoiceId] = useState<string | null>(null);
  const [clickOtp, setClickOtp] = useState('');
  const [clickHintOtp, setClickHintOtp] = useState<string | null>(null);

  // Card state
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [holderName, setHolderName] = useState(defaultHolderName.toUpperCase());
  const [isCvvFocused, setIsCvvFocused] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<SubscriptionPayment | null>(null);

  if (!isOpen) return null;

  const amountUzs = calculateSubscriptionAmount(months);
  const detectedNetwork = detectCardNetwork(cardNumber);

  const cardTheme =
    detectedNetwork === 'uzcard'
      ? 'from-[#0D47A1] via-[#1565C0] to-[#0A2E66]'
      : detectedNetwork === 'humo'
        ? 'from-[#047857] via-[#059669] to-[#064E3B]'
        : detectedNetwork === 'visa'
          ? 'from-[#0F172A] via-[#1E293B] to-[#020617]'
          : detectedNetwork === 'mastercard'
            ? 'from-[#7C2D12] via-[#9A3412] to-[#431407]'
            : 'from-[#1E293B] via-[#334155] to-[#0F172A]';

  const networkLabel =
    detectedNetwork === 'uzcard'
      ? 'UZCARD'
      : detectedNetwork === 'humo'
        ? 'HUMO'
        : detectedNetwork === 'visa'
          ? 'VISA'
          : detectedNetwork === 'mastercard'
            ? 'MASTERCARD'
            : 'UZCARD / HUMO / VISA';

  const handleClickInitiate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!validateUzbekPhone(clickPhone)) {
      setError('Click telefon raqamini +998 XX XXX XX XX formatida kiriting');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/billing/click/initiate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ phone: clickPhone, months }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Click so'rovida xatolik");
      setClickInvoiceId(data.invoiceId);
      setClickHintOtp(data.demoOtpHint);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  const handleClickConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clickInvoiceId) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/billing/click/confirm', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ invoiceId: clickInvoiceId, otpCode: clickOtp }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Tasdiqlash kodi noto\'g\'ri');
      setReceipt(data.payment);
      onPaymentSuccess(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  const handleCardPay = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const validation = validateCardInput({
      cardNumber,
      expiry,
      cvv,
      holderName,
    });
    if (!validation.valid) {
      setError(validation.error || 'Karta ma\'lumotlarini tekshiring');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/billing/card/pay', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          cardNumber,
          expiry,
          cvv,
          holderName,
          months,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Karta to'lovida xatolik");
      setReceipt(data.payment);
      onPaymentSuccess(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  const handleExpiryInput = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 4);
    if (digits.length <= 2) {
      setExpiry(digits);
    } else {
      setExpiry(`${digits.slice(0, 2)}/${digits.slice(2)}`);
    }
  };

  const resetAndClose = () => {
    setReceipt(null);
    setClickInvoiceId(null);
    setClickOtp('');
    setError(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl my-8">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 id="checkout-modal-title" className="font-display text-lg font-bold text-[#0C0D10]">
              Obuna to'lovi — EduTizim Pro
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Oyiga {formatUzs(MONTHLY_PRICE_UZS)} · Barcha CRM, davomat, moliya va xarita modullari
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="To'lov oynasini yopish"
            className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {receipt ? (
          <div className="p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div>
              <h4 className="font-display text-xl font-bold text-[#0C0D10]">
                To'lov muvaffaqiyatli amalga oshirildi!
              </h4>
              <p className="text-sm text-slate-600 mt-1">
                Obunangiz {receipt.months * 30} kunga uzaytirildi. Endi barcha imkoniyatlar ochiq.
              </p>
            </div>
            <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-4 text-left space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Chek raqami</span>
                <span className="font-mono font-semibold text-[#0C0D10]">{receipt.transactionCode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">To'lov usuli</span>
                <span className="font-medium text-[#0C0D10] uppercase">
                  {receipt.method} · {receipt.maskedTarget}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Summa</span>
                <span className="font-mono font-bold text-emerald-700 tabular-nums">
                  {formatUzs(receipt.amountUzs)}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={resetAndClose}
              className="w-full py-3 px-4 rounded-xl bg-[#0C0D10] text-white font-semibold text-sm hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Tizimga qaytish
            </button>
          </div>
        ) : (
          <div className="p-6 space-y-5">
            {/* Period Selector */}
            <div>
              <p className="text-xs font-medium text-slate-600 mb-2">Obuna davrini tanlang</p>
              <div className="grid grid-cols-4 gap-2">
                {[1, 3, 6, 12].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setMonths(m);
                      setClickInvoiceId(null);
                    }}
                    className={`py-2.5 px-2 rounded-xl border text-center transition-colors cursor-pointer ${
                      months === m
                        ? 'border-[#127CE5] bg-[#EFF6FF] text-[#0C0D10]'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <p className="text-xs font-semibold">{m} oy</p>
                    <p className="font-mono text-[11px] text-slate-500 mt-0.5 tabular-nums">
                      {formatUzs(m * MONTHLY_PRICE_UZS)}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Method Switcher */}
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setMethodTab('click');
                  setError(null);
                }}
                className={`py-2.5 px-3 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  methodTab === 'click'
                    ? 'bg-white text-[#0C0D10] shadow-sm'
                    : 'text-slate-600 hover:text-[#0C0D10]'
                }`}
              >
                <Smartphone className="w-4 h-4 text-[#0099FF]" />
                Click orqali
              </button>
              <button
                type="button"
                onClick={() => {
                  setMethodTab('card');
                  setError(null);
                }}
                className={`py-2.5 px-3 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  methodTab === 'card'
                    ? 'bg-white text-[#0C0D10] shadow-sm'
                    : 'text-slate-600 hover:text-[#0C0D10]'
                }`}
              >
                <CreditCard className="w-4 h-4 text-[#127CE5]" />
                Bank Karta (Uzcard/Humo)
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700"
              >
                {error}
              </div>
            )}

            {methodTab === 'click' ? (
              !clickInvoiceId ? (
                <form onSubmit={handleClickInitiate} className="space-y-4">
                  <div className="p-4 rounded-xl bg-[#EFF8FF] border border-[#BAE0FD] flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#0099FF] text-white font-display font-bold flex items-center justify-center text-sm">
                        Click
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#0C0D10]">CLICK Evolution</p>
                        <p className="text-xs text-slate-600">SMS tasdiqlash orqali tezkor to'lov</p>
                      </div>
                    </div>
                    <p className="font-mono font-bold text-base text-[#0C0D10] tabular-nums">
                      {formatUzs(amountUzs)}
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="click-phone-input"
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                    >
                      Click ulangan telefon raqamingiz
                    </label>
                    <input
                      id="click-phone-input"
                      type="tel"
                      value={clickPhone}
                      onChange={(e) => setClickPhone(e.target.value)}
                      placeholder="+998 90 123 45 67"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#0099FF] font-mono"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 px-4 rounded-xl bg-[#0099FF] hover:bg-[#0082DB] text-white font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {loading ? 'Hisob-faktura yaratilmoqda...' : `Click orqali ${formatUzs(amountUzs)} to'lash`}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleClickConfirm} className="space-y-4">
                  <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-1.5">
                    <p className="text-xs text-slate-500">
                      Hisob-faktura: <span className="font-mono font-semibold text-[#0C0D10]">{clickInvoiceId}</span>
                    </p>
                    <p className="text-sm text-[#0C0D10]">
                      Tasdiqlash SMS kodi yuborildi. Sinov kodi:{' '}
                      <strong className="font-mono text-[#0099FF]">{clickHintOtp}</strong>
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="click-otp-input"
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                    >
                      5 xonali SMS tasdiqlash kodi
                    </label>
                    <input
                      id="click-otp-input"
                      type="text"
                      inputMode="numeric"
                      maxLength={5}
                      value={clickOtp}
                      onChange={(e) => setClickOtp(e.target.value.replace(/\D/g, ''))}
                      placeholder="12345"
                      className="w-full px-3.5 py-2.5 text-center tracking-[0.35em] font-mono text-lg font-bold border border-slate-200 rounded-xl focus:outline-none focus:border-[#0099FF]"
                      required
                    />
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setClickInvoiceId(null)}
                      className="px-4 py-3 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Orqaga
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="flex-1 py-3 px-4 rounded-xl bg-[#0099FF] hover:bg-[#0082DB] text-white font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      {loading ? 'Tekshirilmoqda...' : "To'lovni tasdiqlash"}
                    </button>
                  </div>
                </form>
              )
            ) : (
              <form onSubmit={handleCardPay} className="space-y-4">
                {/* Interactive Live Bank Card Preview */}
                <div className="perspective-[1000px]">
                  <div
                    className={`relative h-44 w-full rounded-2xl transition-transform duration-500 [transform-style:preserve-3d] ${
                      isCvvFocused ? '[transform:rotateY(180deg)]' : ''
                    }`}
                  >
                    {/* Card Front */}
                    <div
                      className={`absolute inset-0 rounded-2xl bg-gradient-to-br ${cardTheme} text-white p-5 flex flex-col justify-between shadow-lg [backface-visibility:hidden]`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-9 h-6 rounded bg-amber-300/90 border border-amber-200/50" />
                          <span className="text-xs font-mono opacity-80">NFC</span>
                        </div>
                        <span className="font-display font-bold text-sm tracking-wider">
                          {networkLabel}
                        </span>
                      </div>

                      <div className="font-mono text-lg sm:text-xl tracking-[0.14em] tabular-nums">
                        {cardNumber ? formatCardNumber(cardNumber) : '8600 •••• •••• ••••'}
                      </div>

                      <div className="flex items-end justify-between text-xs">
                        <div>
                          <p className="text-[10px] uppercase opacity-70">Karta egasi</p>
                          <p className="font-medium tracking-wide truncate max-w-[200px]">
                            {holderName || 'ISM FAMILIYA'}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] uppercase opacity-70">Muddati</p>
                          <p className="font-mono font-semibold tabular-nums">{expiry || 'OO/YY'}</p>
                        </div>
                      </div>
                    </div>

                    {/* Card Back */}
                    <div
                      className={`absolute inset-0 rounded-2xl bg-gradient-to-br ${cardTheme} text-white py-5 flex flex-col justify-between shadow-lg [transform:rotateY(180deg)] [backface-visibility:hidden]`}
                    >
                      <div className="h-10 bg-slate-950/85 w-full" />
                      <div className="px-5 space-y-2">
                        <p className="text-[10px] uppercase opacity-75 text-right">CVV / CVC</p>
                        <div className="bg-white text-slate-900 rounded-lg px-3 py-1.5 text-right font-mono font-bold tracking-widest">
                          {cvv || '•••'}
                        </div>
                      </div>
                      <div className="px-5 flex items-center justify-between text-[11px] opacity-80">
                        <span>EduTizim Himoyalangan To'lov</span>
                        <span>3D-Secure</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Quick Test Card Presets */}
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-slate-500">Tez to'ldirish:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setCardNumber('8600 4901 2345 6789');
                      setExpiry('12/28');
                      setCvv('');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-mono cursor-pointer"
                  >
                    Uzcard 8600
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCardNumber('9860 1200 5544 3322');
                      setExpiry('09/28');
                      setCvv('');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-mono cursor-pointer"
                  >
                    Humo 9860
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCardNumber('4242 4242 4242 4242');
                      setExpiry('11/28');
                      setCvv('742');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-mono cursor-pointer"
                  >
                    Visa 4242
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="card-number-input"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Karta raqami
                    </label>
                    <input
                      id="card-number-input"
                      type="text"
                      inputMode="numeric"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                      placeholder="8600 0000 0000 0000"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#127CE5] font-mono"
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="card-expiry-input"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Amal qilish muddati
                    </label>
                    <input
                      id="card-expiry-input"
                      type="text"
                      inputMode="numeric"
                      value={expiry}
                      onChange={(e) => handleExpiryInput(e.target.value)}
                      placeholder="12/28"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#127CE5] font-mono"
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="card-cvv-input"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      CVV {detectedNetwork === 'uzcard' || detectedNetwork === 'humo' ? '(ixtiyoriy)' : '(Visa/MC)'}
                    </label>
                    <input
                      id="card-cvv-input"
                      type="password"
                      inputMode="numeric"
                      maxLength={3}
                      value={cvv}
                      onFocus={() => setIsCvvFocused(true)}
                      onBlur={() => setIsCvvFocused(false)}
                      onChange={(e) => setCvv(e.target.value.replace(/\D/g, ''))}
                      placeholder="•••"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#127CE5] font-mono"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="card-holder-input"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Karta egasining ism-familiyasi
                    </label>
                    <input
                      id="card-holder-input"
                      type="text"
                      value={holderName}
                      onChange={(e) => setHolderName(e.target.value.toUpperCase())}
                      placeholder="AZIZBEK KARIMOV"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#127CE5]"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-4 rounded-xl bg-[#0C0D10] hover:bg-slate-800 text-white font-semibold text-sm transition-colors disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Lock className="w-4 h-4" />
                  {loading ? 'To\'lov tasdiqlanmoqda...' : `Karta orqali ${formatUzs(amountUzs)} to'lash`}
                </button>
              </form>
            )}

            <div className="pt-2 flex items-center justify-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>256-bit shifrlangan to'lov kanali · Darhol faollashadi</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

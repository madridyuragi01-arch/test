import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  LogIn,
  RefreshCw,
  Shield,
  X,
} from 'lucide-react';
import { UZBEKISTAN_REGIONS } from '../shared/regions';
import { validateUzbekPhone } from '../shared/billing';
import type { ComputedSubscriptionState } from '../shared/billing';
import type { PublicCenterProfile } from '../shared/types';

export type AuthModalMode = 'chooser' | 'register' | 'login' | 'pending';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: AuthModalMode;
  onClose: () => void;
  onAuthenticated: (data: {
    token: string;
    center: PublicCenterProfile;
    subscription: ComputedSubscriptionState;
  }) => void;
  onOpenAdmin: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode = 'chooser',
  onClose,
  onAuthenticated,
  onOpenAdmin,
}) => {
  const [mode, setMode] = useState<AuthModalMode>(initialMode);

  // Register fields
  const [ownerName, setOwnerName] = useState('');
  const [regPhone, setRegPhone] = useState('+998 ');
  const [centerName, setCenterName] = useState('');
  const [regionId, setRegionId] = useState('tashkent_city');
  const [address, setAddress] = useState('');
  const [regPassword, setRegPassword] = useState('');

  // Login fields
  const [loginPhone, setLoginPhone] = useState('+998 ');
  const [loginPassword, setLoginPassword] = useState('');

  // Pending / Status check
  const [pendingToken, setPendingToken] = useState<string | null>(null);
  const [pendingCenter, setPendingCenter] = useState<PublicCenterProfile | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setError(null);
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (ownerName.trim().length < 2) {
      setError('Ism-familiyangizni kiriting');
      return;
    }
    if (!validateUzbekPhone(regPhone)) {
      setError('Telefon raqamini +998 XX XXX XX XX formatida kiriting');
      return;
    }
    if (centerName.trim().length < 2) {
      setError("O'quv markazi nomini kiriting");
      return;
    }
    if (regPassword.length < 6) {
      setError("Parol kamida 6 ta belgidan iborat bo'lishi kerak");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ownerName,
          phone: regPhone,
          centerName,
          regionId,
          address,
          password: regPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Ro'yxatdan o'tishda xatolik");

      setPendingToken(data.token);
      setPendingCenter(data.center);
      setMode('pending');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: loginPhone,
          password: loginPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Kirishda xatolik");

      if (data.center.status === 'approved') {
        onAuthenticated(data);
        onClose();
      } else {
        setPendingToken(data.token);
        setPendingCenter(data.center);
        setMode('pending');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  const handleRefreshStatus = async () => {
    if (!pendingToken) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${pendingToken}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Holatni tekshirishda xatolik');
      setPendingCenter(data.center);
      if (data.center.status === 'approved') {
        onAuthenticated({
          token: pendingToken,
          center: data.center,
          subscription: data.subscription,
        });
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-heading"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl my-8">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          {mode !== 'chooser' ? (
            <button
              type="button"
              onClick={() => {
                setMode('chooser');
                setError(null);
              }}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0C0D10] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Orqaga
            </button>
          ) : (
            <span className="text-xs font-medium text-slate-500">EduTizim Platformasi</span>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Oynani yopish"
            className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          {mode === 'chooser' && (
            <div className="space-y-4">
              <h3 id="auth-modal-heading" className="font-display text-2xl font-bold text-[#0C0D10]">
                Nima qilmoqchisiz?
              </h3>
              <p className="text-sm text-slate-600">
                Yangi o'quv markazini ro'yxatdan o'tkazing (1 hafta bepul sinov) yoki mavjud kabinetingizga kiring.
              </p>

              <div className="space-y-3 pt-2">
                <button
                  type="button"
                  onClick={() => setMode('register')}
                  className="w-full p-4 rounded-xl border border-slate-200 hover:border-[#127CE5] hover:bg-[#EFF6FF]/40 text-left flex items-center justify-between gap-4 transition-colors cursor-pointer group"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-[#EFF6FF] text-[#127CE5] flex items-center justify-center shrink-0">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-semibold text-sm text-[#0C0D10]">
                        Tizimni o'z o'quv markazim uchun ulamoqchiman
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Ro'yxatdan o'tish va Admin tasdiqlashiga ariza yuborish
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#127CE5] shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="w-full p-4 rounded-xl border border-slate-200 hover:border-[#127CE5] hover:bg-[#EFF6FF]/40 text-left flex items-center justify-between gap-4 transition-colors cursor-pointer group"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-slate-100 text-[#0C0D10] flex items-center justify-center shrink-0">
                      <LogIn className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-semibold text-sm text-[#0C0D10]">
                        EduTizim'dan foydalanaman — tizimga kirmoqchiman
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Markaz rahbari yoki administrator kabinetiga kirish
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#127CE5] shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAdmin();
                  }}
                  className="w-full p-3.5 rounded-xl border border-slate-200 bg-[#F8FAFC] hover:border-slate-300 text-left flex items-center justify-between gap-4 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[#0C0D10] text-white flex items-center justify-center shrink-0">
                      <Shield className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-xs text-[#0C0D10]">Super Admin Paneli</p>
                      <p className="text-xs text-slate-500">
                        Arizalarni tasdiqlash, markazlar va tushumlarni boshqarish
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              </div>
            </div>
          )}

          {mode === 'register' && (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <h3 id="auth-modal-heading" className="font-display text-xl font-bold text-[#0C0D10]">
                  O'quv markazini ro'yxatdan o'tkazish
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Arizangiz Admin panelga boradi. Ruxsat berilgach 7 kun bepul foydalanasiz, so'ngra oyiga 20 000 so'm.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700"
                >
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="reg-owner-name"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Ism-familiyangiz *
                  </label>
                  <input
                    id="reg-owner-name"
                    type="text"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="Masalan: Azizbek Karimov"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#127CE5]"
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="reg-phone"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Telefon raqamingiz *
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="+998 90 123 45 67"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#127CE5] font-mono"
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="reg-center-name"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    O'quv markazi nomi *
                  </label>
                  <input
                    id="reg-center-name"
                    type="text"
                    value={centerName}
                    onChange={(e) => setCenterName(e.target.value)}
                    placeholder="Masalan: Everest Akademiyasi"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#127CE5]"
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="reg-region"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Hududingiz (Xarita uchun) *
                  </label>
                  <select
                    id="reg-region"
                    value={regionId}
                    onChange={(e) => setRegionId(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#127CE5] bg-white"
                  >
                    {UZBEKISTAN_REGIONS.map((reg) => (
                      <option key={reg.id} value={reg.id}>
                        {reg.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="reg-address"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Aniq manzil
                  </label>
                  <input
                    id="reg-address"
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Ko'cha, bino raqami, mo'ljal"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#127CE5]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="reg-password"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Kabinet paroli (kamida 6 belgi) *
                  </label>
                  <input
                    id="reg-password"
                    type="password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#127CE5]"
                    required
                    minLength={6}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 rounded-xl bg-[#127CE5] hover:bg-[#0E69C4] text-white font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer"
              >
                {loading ? 'Yuborilmoqda...' : 'Ariza yuborish va ro\'yxatdan o\'tish'}
              </button>

              <p className="text-center text-xs text-slate-500">
                Allaqachon ro'yxatdan o'tganmisiz?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className="text-[#127CE5] font-semibold hover:underline cursor-pointer"
                >
                  Tizimga kirish
                </button>
              </p>
            </form>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <h3 id="auth-modal-heading" className="font-display text-xl font-bold text-[#0C0D10]">
                  Markaz kabinetiga kirish
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Ro'yxatdan o'tgan telefon raqami va parolingizni kiriting.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700"
                >
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="login-phone" className="block text-xs font-medium text-slate-700 mb-1">
                  Telefon raqami
                </label>
                <input
                  id="login-phone"
                  type="tel"
                  value={loginPhone}
                  onChange={(e) => setLoginPhone(e.target.value)}
                  placeholder="+998 90 123 45 67"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#127CE5] font-mono"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Parol
                </label>
                <input
                  id="login-password"
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#127CE5]"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 rounded-xl bg-[#0C0D10] hover:bg-slate-800 text-white font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer"
              >
                {loading ? 'Tekshirilmoqda...' : 'Kirish'}
              </button>

              <p className="text-center text-xs text-slate-500">
                Yangi markazmisiz?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError(null);
                  }}
                  className="text-[#127CE5] font-semibold hover:underline cursor-pointer"
                >
                  Ro'yxatdan o'tish
                </button>
              </p>
            </form>
          )}

          {mode === 'pending' && pendingCenter && (
            <div className="space-y-4 text-center py-2">
              <div
                className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto ${
                  pendingCenter.status === 'rejected'
                    ? 'bg-red-50 text-red-600'
                    : 'bg-amber-50 text-amber-600'
                }`}
              >
                <Clock className="w-6 h-6" />
              </div>

              <div>
                <h3 id="auth-modal-heading" className="font-display text-xl font-bold text-[#0C0D10]">
                  {pendingCenter.status === 'rejected'
                    ? 'Arizangiz rad etildi'
                    : pendingCenter.status === 'suspended'
                      ? 'Hisob vaqtincha to‘xtatilgan'
                      : "Arizangiz Admin ko'rib chiqishida"}
                </h3>
                <p className="text-sm text-slate-600 mt-1.5">
                  {pendingCenter.status === 'rejected'
                    ? pendingCenter.rejectionReason || "Administrator bilan bog'laning."
                    : pendingCenter.status === 'suspended'
                      ? "Tizimga kirish vaqtincha cheklangan. Admin bilan bog'laning."
                      : `${pendingCenter.centerName} arizasi Super Admin panelga yuborildi. Admin ruxsat berganidan so'ng tizimga kirishingiz mumkin (1 hafta bepul sinov avtomatik boshlanadi).`}
                </p>
              </div>

              <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-4 text-left text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Markaz nomi</span>
                  <span className="font-semibold text-[#0C0D10]">{pendingCenter.centerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Rahbar</span>
                  <span className="font-medium text-[#0C0D10]">{pendingCenter.ownerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Holat</span>
                  <span className="font-semibold text-amber-700">
                    {pendingCenter.status === 'pending'
                      ? 'Admin tasdiqlashini kutmoqda'
                      : pendingCenter.status === 'rejected'
                        ? 'Rad etilgan'
                        : 'To‘xtatilgan'}
                  </span>
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                  {error}
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleRefreshStatus}
                  disabled={loading}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-[#127CE5] hover:bg-[#0E69C4] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                  Holatni tekshirish
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAdmin();
                  }}
                  className="py-2.5 px-4 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#127CE5]" />
                  Admin panelga o'tish
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Ban,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  KeyRound,
  Lock,
  LogOut,
  RefreshCw,
  Wallet,
  XCircle,
} from 'lucide-react';
import { EduLogo } from './EduLogo';
import { UzbekistanMap, type MapBranchPoint } from './UzbekistanMap';
import { formatUzs, type ComputedSubscriptionState } from '../shared/billing';
import { getRegionById } from '../shared/regions';
import type {
  AccountStatus,
  PublicCenterProfile,
  SubscriptionPayment,
} from '../shared/types';

interface AdminCenterRow extends PublicCenterProfile {
  subscription: ComputedSubscriptionState;
  studentsCount: number;
  branchesCount: number;
}

interface AdminOverviewData {
  centers: AdminCenterRow[];
  payments: SubscriptionPayment[];
  stats: {
    pendingCount: number;
    approvedCount: number;
    trialCount: number;
    paidActiveCount: number;
    totalRevenueUzs: number;
    clickRevenueUzs: number;
    cardRevenueUzs: number;
  };
}

interface AdminPanelProps {
  adminToken: string | null;
  onSetAdminToken: (token: string | null) => void;
  onBackToLanding: () => void;
}

type AdminTab = 'centers' | 'payments' | 'map';

export const AdminPanel: React.FC<AdminPanelProps> = ({
  adminToken,
  onSetAdminToken,
  onBackToLanding,
}) => {
  const [statusLoading, setStatusLoading] = useState(!adminToken);
  const [claimed, setClaimed] = useState<boolean>(true);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [mapBranches, setMapBranches] = useState<MapBranchPoint[]>([]);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('centers');
  const [statusFilter, setStatusFilter] = useState<'all' | AccountStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const checkAdminStatus = useCallback(async () => {
    setStatusLoading(true);
    try {
      const res = await fetch('/api/admin/status');
      const data = await res.json();
      if (res.ok) {
        setClaimed(Boolean(data.claimed));
      }
    } catch {
      // Keep default state
    } finally {
      setStatusLoading(false);
    }
  }, []);

  const loadOverview = useCallback(async () => {
    if (!adminToken) return;
    setLoadingOverview(true);
    setActionError(null);
    try {
      const [ovRes, mapRes] = await Promise.all([
        fetch('/api/admin/overview', {
          headers: { Authorization: `Bearer ${adminToken}` },
        }),
        fetch('/api/public/map'),
      ]);
      const ovData = await ovRes.json();
      if (ovRes.status === 401) {
        onSetAdminToken(null);
        return;
      }
      if (!ovRes.ok) {
        throw new Error(ovData.error || "Admin ma'lumotlarini yuklashda xatolik");
      }
      setOverview(ovData);

      if (mapRes.ok) {
        const mapData = await mapRes.json();
        if (Array.isArray(mapData.branches)) {
          setMapBranches(mapData.branches);
        }
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Xatolik yuz berdi');
    } finally {
      setLoadingOverview(false);
    }
  }, [adminToken, onSetAdminToken]);

  useEffect(() => {
    if (!adminToken) {
      checkAdminStatus();
    } else {
      loadOverview();
    }
  }, [adminToken, checkAdminStatus, loadOverview]);

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (passcodeInput.length < 6) {
      setAuthError("Admin paroli kamida 6 ta belgidan iborat bo'lishi kerak");
      return;
    }
    if (passcodeInput !== confirmPasscode) {
      setAuthError('Parollar bir-biriga mos kelmadi');
      return;
    }
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Admin parolini o'rnatishda xatolik");
      setPasscodeInput('');
      setConfirmPasscode('');
      onSetAdminToken(data.token);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Xatolik yuz berdi');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!passcodeInput.trim()) {
      setAuthError('Admin parolini kiriting');
      return;
    }
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.needsClaim) setClaimed(false);
        throw new Error(data.error || 'Kirishda xatolik');
      }
      setPasscodeInput('');
      onSetAdminToken(data.token);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Xatolik yuz berdi');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const runCenterAction = async (
    centerId: string,
    action: 'approve' | 'reject' | 'suspend' | 'expire-trial' | 'extend',
    successNote: string,
    body?: Record<string, unknown>,
  ) => {
    if (!adminToken) return;
    setActionBusyId(centerId);
    setActionMessage(null);
    setActionError(null);
    try {
      const res = await fetch(`/api/admin/centers/${centerId}/${action}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Amalni bajarishda xatolik');
      setActionMessage(successNote);
      await loadOverview();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Xatolik yuz berdi');
    } finally {
      setActionBusyId(null);
    }
  };

  const pendingCenters = useMemo(
    () => (overview?.centers ?? []).filter((c) => c.status === 'pending'),
    [overview],
  );

  const filteredCenters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (overview?.centers ?? []).filter((c) => {
      const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
      const matchesQuery =
        !q ||
        c.centerName.toLowerCase().includes(q) ||
        c.ownerName.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        getRegionById(c.regionId).name.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [overview, statusFilter, searchQuery]);

  // Unauthenticated Admin Gate (Claim or Login)
  if (!adminToken) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
        <header className="bg-white border-b border-slate-200 px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onBackToLanding}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0C0D10] cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              Bosh sahifa
            </button>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <EduLogo size="sm" />
          </div>
          <span className="text-xs font-semibold text-slate-500">Super Admin Panel</span>
        </header>

        <main className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-8 shadow-sm space-y-5">
            {statusLoading ? (
              <p className="text-sm text-slate-500 text-center py-6">
                Admin holati tekshirilmoqda...
              </p>
            ) : !claimed ? (
              <form onSubmit={handleClaimAdmin} className="space-y-4">
                <div className="w-12 h-12 rounded-xl bg-[#EFF6FF] text-[#127CE5] flex items-center justify-center">
                  <KeyRound className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="font-display text-xl font-bold text-[#0C0D10]">
                    Super Admin parolini o'rnating
                  </h1>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                    Birinchi marta kirish uchun yangi admin parolini yarating. Ushbu parol markaz
                    arizalariga ruxsat berish va to'lovlarni boshqarish uchun ishlatiladi.
                  </p>
                </div>

                {authError && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700"
                  >
                    {authError}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="admin-claim-pass"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Yangi admin paroli (kamida 6 belgi) *
                  </label>
                  <input
                    id="admin-claim-pass"
                    type="password"
                    value={passcodeInput}
                    onChange={(e) => setPasscodeInput(e.target.value)}
                    placeholder="••••••"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#127CE5]"
                    minLength={6}
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-claim-confirm"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Parolni tasdiqlang *
                  </label>
                  <input
                    id="admin-claim-confirm"
                    type="password"
                    value={confirmPasscode}
                    onChange={(e) => setConfirmPasscode(e.target.value)}
                    placeholder="••••••"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#127CE5]"
                    minLength={6}
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full py-3 rounded-xl bg-[#127CE5] hover:bg-[#0E69C4] text-white font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {authSubmitting ? 'Saqlanmoqda...' : 'Admin parolini saqlash va kirish'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleAdminLogin} className="space-y-4">
                <div className="w-12 h-12 rounded-xl bg-[#0C0D10] text-white flex items-center justify-center">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="font-display text-xl font-bold text-[#0C0D10]">
                    Super Admin Paneliga kirish
                  </h1>
                  <p className="text-xs text-slate-600 mt-1">
                    O'quv markazlari arizalarini tasdiqlash va obuna tushumlarini ko'rish uchun
                    admin parolingizni kiriting.
                  </p>
                </div>

                {authError && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700"
                  >
                    {authError}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="admin-login-pass"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Admin paroli *
                  </label>
                  <input
                    id="admin-login-pass"
                    type="password"
                    value={passcodeInput}
                    onChange={(e) => setPasscodeInput(e.target.value)}
                    placeholder="••••••"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#127CE5]"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full py-3 rounded-xl bg-[#0C0D10] hover:bg-slate-800 text-white font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {authSubmitting ? 'Tekshirilmoqda...' : 'Kirish'}
                </button>
              </form>
            )}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0C0D10]">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200 px-6 h-16">
        <div className="max-w-[1280px] mx-auto h-full flex items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <EduLogo size="sm" />
            <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
              ·
            </span>
            <span className="hidden sm:inline text-xs font-semibold text-[#127CE5]">
              Super Admin Nazorat Markazi
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-1 bg-[#F8FAFC] border border-slate-200 p-1 rounded-xl">
            {(
              [
                ['centers', 'Arizalar va Markazlar'],
                ['payments', "To'lovlar (Click / Karta)"],
                ['map', "O'zbekiston Xaritasi"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeTab === id
                    ? 'bg-white text-[#0C0D10] shadow-sm'
                    : 'text-slate-600 hover:text-[#0C0D10]'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={loadOverview}
              aria-label="Yangilash"
              className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loadingOverview ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onBackToLanding}
              className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
            >
              Saytga qaytish
            </button>
            <button
              type="button"
              onClick={() => onSetAdminToken(null)}
              className="px-3.5 py-2 rounded-xl bg-[#0C0D10] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Chiqish
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1280px] mx-auto px-6 py-6 space-y-6">
        {/* Mobile Tab Switcher */}
        <div className="flex md:hidden items-center gap-1.5 overflow-x-auto pb-1">
          {(
            [
              ['centers', 'Arizalar va Markazlar'],
              ['payments', "To'lovlar (Click/Karta)"],
              ['map', 'Xarita'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 ${
                activeTab === id
                  ? 'bg-[#127CE5] text-white'
                  : 'bg-white border border-slate-200 text-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Status Feedback */}
        {actionMessage && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{actionMessage}</span>
          </div>
        )}
        {actionError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700"
          >
            {actionError}
          </div>
        )}

        {/* KPI Cards */}
        {overview && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Kutilayotgan arizalar</span>
                <Clock className="w-4 h-4 text-amber-600" />
              </div>
              <p className="font-mono text-2xl font-bold text-[#0C0D10] mt-2 tabular-nums">
                {overview.stats.pendingCount} ta
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Tasdiqlangan: {overview.stats.approvedCount} ta markaz
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>7 kun bepul sinovdagilar</span>
                <Building2 className="w-4 h-4 text-[#127CE5]" />
              </div>
              <p className="font-mono text-2xl font-bold text-[#127CE5] mt-2 tabular-nums">
                {overview.stats.trialCount} ta
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Pullik obunachilar: {overview.stats.paidActiveCount} ta
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Jami obuna tushumi</span>
                <Wallet className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="font-mono text-2xl font-bold text-emerald-700 mt-2 tabular-nums">
                {formatUzs(overview.stats.totalRevenueUzs)}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Tarif: 20 000 so'm / oy
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Click va Karta ulushi</span>
                <CreditCard className="w-4 h-4 text-[#0C0D10]" />
              </div>
              <p className="font-mono text-sm font-bold text-[#0C0D10] mt-2 tabular-nums">
                Click: {formatUzs(overview.stats.clickRevenueUzs)}
              </p>
              <p className="font-mono text-xs text-slate-600 mt-1 tabular-nums">
                Karta: {formatUzs(overview.stats.cardRevenueUzs)}
              </p>
            </div>
          </div>
        )}

        {/* TAB 1: CENTERS & APPROVAL QUEUE */}
        {activeTab === 'centers' && overview && (
          <div className="space-y-6">
            {/* Pending Applications Queue */}
            <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#0C0D10]">
                    Tasdiqlashni kutayotgan yangi arizalar ({pendingCenters.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Ruxsat berilgan zahoti markaz kabineti ochiladi va 7 kunlik bepul sinov boshlanadi
                  </p>
                </div>
              </div>

              {pendingCenters.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  Hozircha kutilayotgan yangi arizalar yo'q.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {pendingCenters.map((c) => {
                    const busy = actionBusyId === c.id;
                    return (
                      <div
                        key={c.id}
                        className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/70"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <h3 className="font-display font-bold text-base text-[#0C0D10]">
                              {c.centerName}
                            </h3>
                            <span className="text-xs text-amber-700 font-semibold">
                              · Kutilmoqda
                            </span>
                          </div>
                          <p className="text-xs text-slate-600">
                            Rahbar: <strong className="text-[#0C0D10]">{c.ownerName}</strong> ·{' '}
                            <span className="font-mono">{c.phone}</span> ·{' '}
                            {getRegionById(c.regionId).name} ({c.address})
                          </p>
                          <p className="text-[11px] text-slate-400 font-mono">
                            Yuborilgan sana: {c.createdAt.slice(0, 10)}
                          </p>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              runCenterAction(
                                c.id,
                                'approve',
                                `${c.centerName} tasdiqlandi va 7 kunlik bepul sinov faollashtirildi`,
                              )
                            }
                            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                          >
                            <Check className="w-4 h-4" />
                            Ruxsat berish
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              runCenterAction(
                                c.id,
                                'reject',
                                `${c.centerName} arizasi rad etildi`,
                              )
                            }
                            className="px-4 py-2.5 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                          >
                            <XCircle className="w-4 h-4" />
                            Rad etish
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* All Centers Management Table */}
            <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#0C0D10]">
                    Barcha o'quv markazlari ({filteredCenters.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Obuna holati, sinov muddati va kirish ruxsatlarini boshqarish
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Markaz, rahbar yoki telefon..."
                    aria-label="Markazlarni qidirish"
                    className="sm:w-64 px-3.5 py-2 text-xs bg-[#F8FAFC] border border-slate-200 rounded-xl focus:outline-none focus:border-[#127CE5]"
                  />
                  <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
                    {(
                      [
                        ['all', 'Barchasi'],
                        ['pending', 'Kutilmoqda'],
                        ['approved', 'Tasdiqlangan'],
                        ['rejected', 'Rad etilgan'],
                        ['suspended', "To'xtatilgan"],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setStatusFilter(id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                          statusFilter === id
                            ? 'bg-white text-[#0C0D10] shadow-sm'
                            : 'text-slate-600'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500 bg-[#F8FAFC]">
                      <th className="py-3 px-4 font-medium">Markaz va Rahbar</th>
                      <th className="py-3 px-4 font-medium">Hudud</th>
                      <th className="py-3 px-4 font-medium">Holat</th>
                      <th className="py-3 px-4 font-medium">Obuna / Sinov</th>
                      <th className="py-3 px-4 font-medium text-right">Jami to'lov</th>
                      <th className="py-3 px-4 font-medium text-right">Boshqarish</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredCenters.map((c) => {
                      const busy = actionBusyId === c.id;
                      const region = getRegionById(c.regionId);
                      const subLabel =
                        c.status !== 'approved'
                          ? 'Kutilmoqda'
                          : c.subscription.status === 'active'
                            ? `Faol · ${c.subscription.daysRemaining} kun`
                            : c.subscription.status === 'trial'
                              ? `7 kun sinov · ${c.subscription.daysRemaining} kun`
                              : 'Muddati tugagan';

                      return (
                        <tr key={c.id} className="hover:bg-slate-50/70">
                          <td className="py-3.5 px-4">
                            <p className="font-semibold text-[#0C0D10]">{c.centerName}</p>
                            <p className="text-xs text-slate-500">
                              {c.ownerName} · <span className="font-mono">{c.phone}</span>
                            </p>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-700">
                            <p>{region.capital}</p>
                            <p className="text-slate-400">
                              {c.branchesCount} filial · {c.studentsCount} o'quvchi
                            </p>
                          </td>
                          <td className="py-3.5 px-4 text-xs font-semibold">
                            {c.status === 'approved' && (
                              <span className="text-emerald-700">Tasdiqlangan</span>
                            )}
                            {c.status === 'pending' && (
                              <span className="text-amber-700">Kutilmoqda</span>
                            )}
                            {c.status === 'rejected' && (
                              <span className="text-red-600">Rad etilgan</span>
                            )}
                            {c.status === 'suspended' && (
                              <span className="text-slate-500">To'xtatilgan</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-xs font-mono text-slate-700">
                            {subLabel}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono font-semibold text-[#0C0D10] tabular-nums">
                            {formatUzs(c.totalPaidUzs)}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {c.status !== 'approved' && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    runCenterAction(
                                      c.id,
                                      'approve',
                                      `${c.centerName} tasdiqlandi`,
                                    )
                                  }
                                  className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                                >
                                  Ruxsat berish
                                </button>
                              )}
                              {c.status === 'approved' && (
                                <>
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() =>
                                      runCenterAction(
                                        c.id,
                                        'extend',
                                        `${c.centerName} obunasi +1 oyga uzaytirildi`,
                                        { months: 1 },
                                      )
                                    }
                                    className="px-2.5 py-1.5 rounded-lg bg-[#EFF6FF] text-[#127CE5] hover:bg-blue-100 text-xs font-semibold cursor-pointer whitespace-nowrap"
                                  >
                                    +1 oy
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() =>
                                      runCenterAction(
                                        c.id,
                                        'expire-trial',
                                        `${c.centerName} sinov muddati tugatildi (to'lov oynasi faol)`,
                                      )
                                    }
                                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-semibold cursor-pointer whitespace-nowrap"
                                  >
                                    Sinovni tugatish
                                  </button>
                                </>
                              )}
                              {(c.status === 'approved' || c.status === 'suspended') && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    runCenterAction(
                                      c.id,
                                      'suspend',
                                      c.status === 'suspended'
                                        ? `${c.centerName} qayta faollashtirildi`
                                        : `${c.centerName} vaqtincha to'xtatildi`,
                                    )
                                  }
                                  aria-label={
                                    c.status === 'suspended' ? 'Faollashtirish' : 'Bloklash'
                                  }
                                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-red-600 cursor-pointer"
                                >
                                  <Ban className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: SUBSCRIPTION PAYMENTS (CLICK & CARD) */}
        {activeTab === 'payments' && overview && (
          <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0C0D10]">
                  Obuna to'lovlari reestri (Click va Bank kartalar)
                </h2>
                <p className="text-xs text-slate-500">
                  Har bir o'quv markazining 20 000 so'm / oy tarif bo'yicha amalga oshirgan barcha
                  to'lovlari
                </p>
              </div>
              <p className="font-mono text-sm font-bold text-emerald-700 tabular-nums">
                Jami: {formatUzs(overview.stats.totalRevenueUzs)}
              </p>
            </div>

            {overview.payments.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                Hozircha to'lovlar mavjud emas.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500 bg-[#F8FAFC]">
                      <th className="py-3 px-4 font-medium">Chek raqami</th>
                      <th className="py-3 px-4 font-medium">O'quv markazi</th>
                      <th className="py-3 px-4 font-medium">Usul</th>
                      <th className="py-3 px-4 font-medium">Rekvizit</th>
                      <th className="py-3 px-4 font-medium">Muddat</th>
                      <th className="py-3 px-4 font-medium">Sana</th>
                      <th className="py-3 px-4 font-medium text-right">Summa</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {overview.payments.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#0C0D10]">
                          {p.transactionCode}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-[#0C0D10]">
                          {p.centerName}
                        </td>
                        <td className="py-3.5 px-4 uppercase text-xs font-bold text-[#127CE5]">
                          {p.method}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-slate-600">
                          {p.maskedTarget}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-700">{p.months} oy</td>
                        <td className="py-3.5 px-4 font-mono text-xs text-slate-500">
                          {p.createdAt.slice(0, 10)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-700 tabular-nums">
                          {formatUzs(p.amountUzs)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* TAB 3: NATIONAL MAP VIEW */}
        {activeTab === 'map' && (
          <div className="space-y-4">
            <UzbekistanMap
              branches={mapBranches}
              title="Respublika bo'ylab EduTizim markazlari xaritasi"
              subtitle="Barcha tasdiqlangan o'quv markazlari va ularning 14 hududdagi filiallari"
            />
          </div>
        )}
      </main>
    </div>
  );
};

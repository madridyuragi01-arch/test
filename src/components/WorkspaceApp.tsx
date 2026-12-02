import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CalendarCheck,
  Check,
  CreditCard,
  GraduationCap,
  LayoutDashboard,
  LayoutGrid,
  Lock,
  LogOut,
  Map as MapIcon,
  Menu,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { EduLogo } from './EduLogo';
import { PaymentCheckoutModal } from './PaymentCheckoutModal';
import { UzbekistanMap } from './UzbekistanMap';
import { MONTHLY_PRICE_UZS, formatUzs, type ComputedSubscriptionState } from '../shared/billing';
import { UZBEKISTAN_REGIONS, getRegionById } from '../shared/regions';
import type {
  CenterWorkspaceData,
  LeadStage,
  PublicCenterProfile,
  SubscriptionPayment,
} from '../shared/types';

type WorkspaceTab =
  | 'overview'
  | 'leads'
  | 'students'
  | 'groups'
  | 'finance'
  | 'staff'
  | 'map'
  | 'billing';

interface WorkspaceAppProps {
  token: string;
  center: PublicCenterProfile;
  subscription: ComputedSubscriptionState;
  onUpdateAuth: (center: PublicCenterProfile, subscription: ComputedSubscriptionState) => void;
  onLogout: () => void;
}

const LEAD_COLUMNS: Array<{ id: LeadStage; label: string }> = [
  { id: 'new', label: 'Yangi lidlar' },
  { id: 'initial_contact', label: 'Dastlabki aloqa' },
  { id: 'no_answer', label: "Telefonini ko'tarmadi" },
  { id: 'informed', label: "Ma'lumot berildi" },
  { id: 'trial_lesson', label: 'Probniyga keladi' },
];

export const WorkspaceApp: React.FC<WorkspaceAppProps> = ({
  token,
  center,
  subscription,
  onUpdateAuth,
  onLogout,
}) => {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [workspace, setWorkspace] = useState<CenterWorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  // Forms / UI states
  const [studentQuery, setStudentQuery] = useState('');
  const [studentFilter, setStudentFilter] = useState<'all' | 'active' | 'debtor'>('all');
  const [selectedGroupId, setSelectedGroupId] = useState<string>('');

  // Quick add lead
  const [showAddLead, setShowAddLead] = useState(false);
  const [leadName, setLeadName] = useState('');
  const [leadPhone, setLeadPhone] = useState('+998 ');
  const [leadCourse, setLeadCourse] = useState('Ingliz tili · IELTS');
  const [leadSource, setLeadSource] = useState<'Telegram' | 'Instagram' | "Qo'ng'iroq" | 'Veb-sayt'>(
    'Telegram',
  );

  // Quick add student
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [stuName, setStuName] = useState('');
  const [stuPhone, setStuPhone] = useState('+998 ');
  const [stuBalance, setStuBalance] = useState('650000');

  // Student payment modal
  const [payingStudentId, setPayingStudentId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState('650000');
  const [payMethod, setPayMethod] = useState<'Click' | 'Uzcard/Humo' | 'Naqd' | 'Payme'>('Click');

  // Quick add group
  const [showAddGroup, setShowAddGroup] = useState(false);
  const [grpName, setGrpName] = useState('');
  const [grpCourse, setGrpCourse] = useState('');
  const [grpTeacher, setGrpTeacher] = useState('Jasur Toshmatov');
  const [grpFee, setGrpFee] = useState('600000');

  // Quick add staff
  const [showAddStaff, setShowAddStaff] = useState(false);
  const [stfName, setStfName] = useState('');
  const [stfRole, setStfRole] = useState<
    'Rahbar' | "O'qituvchi" | 'Sotuv menejeri' | 'Administrator' | 'Kassir'
  >("O'qituvchi");
  const [stfSalary, setStfSalary] = useState('5500000');

  // Quick add branch (Map)
  const [showAddBranch, setShowAddBranch] = useState(false);
  const [brName, setBrName] = useState('');
  const [brRegionId, setBrRegionId] = useState(center.regionId);
  const [brAddress, setBrAddress] = useState('');
  const [brRooms, setBrRooms] = useState('6');
  const [brStudents, setBrStudents] = useState('60');

  const fetchWorkspace = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/workspace', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.status === 402) {
        onUpdateAuth(center, data.subscription);
        setLoading(false);
        return;
      }
      if (!res.ok) {
        throw new Error(data.error || "Ma'lumotlarni yuklashda xatolik");
      }
      setWorkspace(data.workspace);
      onUpdateAuth(data.center, data.subscription);
      if (!selectedGroupId && data.workspace.groups.length > 0) {
        setSelectedGroupId(data.workspace.groups[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (subscription.isAccessAllowed) {
      fetchWorkspace();
    } else {
      setLoading(false);
    }
  }, [subscription.isAccessAllowed, fetchWorkspace]);

  const handlePaymentSuccess = (data: {
    center: PublicCenterProfile;
    subscription: ComputedSubscriptionState;
    payment: SubscriptionPayment;
  }) => {
    onUpdateAuth(data.center, data.subscription);
    fetchWorkspace();
  };

  const handleSimulateExpiry = async () => {
    const res = await fetch('/api/billing/simulate-expiry', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (res.ok) {
      onUpdateAuth(data.center, data.subscription);
      setActiveTab('billing');
    }
  };

  // Lead handlers
  const handleAddLead = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/workspace/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        fullName: leadName,
        phone: leadPhone,
        course: leadCourse,
        source: leadSource,
      }),
    });
    const data = await res.json();
    if (res.ok && workspace) {
      setWorkspace({ ...workspace, leads: [data.lead, ...workspace.leads] });
      setLeadName('');
      setLeadPhone('+998 ');
      setShowAddLead(false);
    }
  };

  const handleMoveLeadStage = async (leadId: string, stage: LeadStage) => {
    const res = await fetch(`/api/workspace/leads/${leadId}/stage`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ stage }),
    });
    const data = await res.json();
    if (res.ok && workspace) {
      setWorkspace({
        ...workspace,
        leads: workspace.leads.map((l) => (l.id === leadId ? data.lead : l)),
      });
    }
  };

  const handleDeleteLead = async (leadId: string) => {
    const res = await fetch(`/api/workspace/leads/${leadId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok && workspace) {
      setWorkspace({ ...workspace, leads: workspace.leads.filter((l) => l.id !== leadId) });
    }
  };

  // Student handlers
  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/workspace/students', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        fullName: stuName,
        phone: stuPhone,
        groupId: selectedGroupId || workspace?.groups[0]?.id,
        initialBalance: Number(stuBalance) || 0,
      }),
    });
    const data = await res.json();
    if (res.ok && workspace) {
      setWorkspace({
        ...workspace,
        students: [data.student, ...workspace.students],
      });
      setStuName('');
      setStuPhone('+998 ');
      setShowAddStudent(false);
    }
  };

  const handleStudentPay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingStudentId) return;
    const res = await fetch(`/api/workspace/students/${payingStudentId}/pay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ amountUzs: Number(payAmount), method: payMethod }),
    });
    const data = await res.json();
    if (res.ok && workspace) {
      setWorkspace({
        ...workspace,
        students: workspace.students.map((s) => (s.id === payingStudentId ? data.student : s)),
        transactions: [data.transaction, ...workspace.transactions],
      });
      setPayingStudentId(null);
    }
  };

  // Group & Attendance handlers
  const handleAddGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/workspace/groups', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        name: grpName,
        course: grpCourse,
        teacherName: grpTeacher,
        monthlyFeeUzs: Number(grpFee) || 600000,
      }),
    });
    const data = await res.json();
    if (res.ok && workspace) {
      setWorkspace({ ...workspace, groups: [data.group, ...workspace.groups] });
      setSelectedGroupId(data.group.id);
      setGrpName('');
      setGrpCourse('');
      setShowAddGroup(false);
    }
  };

  const handleMarkAttendance = async (
    studentId: string,
    status: 'present' | 'absent' | 'late',
  ) => {
    const res = await fetch('/api/workspace/attendance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ groupId: selectedGroupId, studentId, status }),
    });
    const data = await res.json();
    if (res.ok && workspace) {
      setWorkspace({
        ...workspace,
        attendance: data.attendance,
        students: workspace.students.map((s) => (s.id === studentId ? data.student : s)),
      });
    }
  };

  // Staff handlers
  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/workspace/staff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        fullName: stfName,
        role: stfRole,
        salaryUzs: Number(stfSalary) || 5000000,
      }),
    });
    const data = await res.json();
    if (res.ok && workspace) {
      setWorkspace({ ...workspace, staff: [...workspace.staff, data.member] });
      setStfName('');
      setShowAddStaff(false);
    }
  };

  // Branch handlers
  const handleAddBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/workspace/branches', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        name: brName,
        regionId: brRegionId,
        address: brAddress,
        roomsCount: Number(brRooms) || 6,
        studentCount: Number(brStudents) || 50,
      }),
    });
    const data = await res.json();
    if (res.ok && workspace) {
      setWorkspace({ ...workspace, branches: [...workspace.branches, data.branch] });
      setBrName('');
      setBrAddress('');
      setShowAddBranch(false);
    }
  };

  const handleDeleteBranch = async (id: string) => {
    const res = await fetch(`/api/workspace/branches/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok && workspace) {
      setWorkspace({
        ...workspace,
        branches: workspace.branches.filter((b) => b.id !== id),
      });
    }
  };

  const filteredStudents = useMemo(() => {
    if (!workspace) return [];
    const q = studentQuery.trim().toLowerCase();
    return workspace.students.filter((s) => {
      const matchesFilter = studentFilter === 'all' || s.status === studentFilter;
      const matchesSearch =
        !q || s.fullName.toLowerCase().includes(q) || s.groupName.toLowerCase().includes(q);
      return matchesFilter && matchesSearch;
    });
  }, [workspace, studentQuery, studentFilter]);

  const financeSummary = useMemo(() => {
    if (!workspace) return { income: 0, expense: 0, net: 0 };
    const income = workspace.transactions
      .filter((t) => t.type === 'income')
      .reduce((acc, t) => acc + t.amountUzs, 0);
    const expense = workspace.transactions
      .filter((t) => t.type === 'expense')
      .reduce((acc, t) => acc + t.amountUzs, 0);
    return { income, expense, net: income - expense };
  }, [workspace]);

  const navItems: Array<{ id: WorkspaceTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Bosh sahifa', icon: LayoutDashboard },
    { id: 'leads', label: 'Lidlar (CRM)', icon: LayoutGrid },
    { id: 'students', label: "O'quvchilar", icon: GraduationCap },
    { id: 'groups', label: 'Guruhlar va Davomat', icon: CalendarCheck },
    { id: 'finance', label: 'Moliya', icon: Wallet },
    { id: 'staff', label: 'Xodimlar (HR)', icon: Users },
    { id: 'map', label: 'Filiallar xaritasi', icon: MapIcon },
    { id: 'billing', label: 'Obuna (Click/Karta)', icon: CreditCard },
  ];

  // Single unified wrapper so PaymentCheckoutModal stays mounted across paywall -> unlocked transition
  return (
    <>
      {!subscription.isAccessAllowed ? (
        <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
          <header className="bg-white border-b border-slate-200 px-6 h-16 flex items-center justify-between">
            <EduLogo />
            <button
              type="button"
              onClick={onLogout}
              className="text-sm font-medium text-slate-600 hover:text-[#0C0D10] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Chiqish
            </button>
          </header>

          <main className="flex-1 flex items-center justify-center p-6">
            <div className="max-w-lg w-full bg-white border border-slate-200 rounded-3xl p-8 text-center space-y-5 shadow-sm">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
                <Lock className="w-7 h-7" />
              </div>
              <div>
                <p className="text-xs font-semibold text-amber-700">{center.centerName}</p>
                <h1 className="font-display text-2xl font-bold text-[#0C0D10] mt-1">
                  1 haftalik bepul sinov muddati tugadi
                </h1>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  CRM, davomat, moliya va xarita imkoniyatlaridan foydalanishni davom ettirish uchun
                  oylik obunani faollashtiring.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-[#F8FAFC] border border-slate-200 flex items-center justify-between">
                <div className="text-left">
                  <p className="font-semibold text-sm text-[#0C0D10]">EduTizim Pro (1 oy)</p>
                  <p className="text-xs text-slate-500">Click, Uzcard, Humo, Visa/MC</p>
                </div>
                <p className="font-mono text-xl font-extrabold text-[#127CE5] tabular-nums">
                  {formatUzs(MONTHLY_PRICE_UZS)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setCheckoutOpen(true)}
                className="w-full py-3.5 px-6 rounded-xl bg-[#127CE5] hover:bg-[#0E69C4] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <CreditCard className="w-4 h-4" />
                Click yoki Karta orqali to'lash ({formatUzs(MONTHLY_PRICE_UZS)})
              </button>
            </div>
          </main>
        </div>
      ) : (
        <div className="min-h-screen bg-[#F8FAFC] flex">
          {/* Sidebar Desktop */}
          <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-white border-r border-slate-200 shrink-0">
        <div className="h-16 px-5 border-b border-slate-200 flex items-center">
          <EduLogo size="sm" />
        </div>

        <div className="px-4 py-4 border-b border-slate-100">
          <p className="font-display font-bold text-sm text-[#0C0D10] truncate">
            {center.centerName}
          </p>
          <p className="text-xs text-slate-500 truncate mt-0.5">
            {center.ownerName} · {getRegionById(center.regionId).capital}
          </p>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full px-3.5 py-2.5 rounded-xl text-sm font-medium flex items-center gap-3 transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#EFF6FF] text-[#127CE5] font-semibold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-[#0C0D10]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200">
          <button
            type="button"
            onClick={onLogout}
            className="w-full px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-[#0C0D10] flex items-center gap-2.5 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Kabinetdan chiqish
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden bg-slate-950/50 flex">
          <aside className="w-64 bg-white h-full p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                <EduLogo size="sm" />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Menyuni yopish"
                  className="p-1.5 rounded-lg border border-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav className="mt-4 space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full px-3 py-2.5 rounded-xl text-sm font-medium flex items-center gap-3 ${
                        activeTab === item.id
                          ? 'bg-[#EFF6FF] text-[#127CE5] font-semibold'
                          : 'text-slate-600'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {item.label}
                    </button>
                  );
                })}
              </nav>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="w-full py-2.5 px-3 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              Chiqish
            </button>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Workspace Header */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Menyuni ochish"
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-slate-500 truncate">
                {center.centerName} / {navItems.find((n) => n.id === activeTab)?.label}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:block text-right text-xs">
              <p className="font-semibold text-[#0C0D10]">
                {subscription.status === 'trial'
                  ? `7 kun bepul sinov · ${subscription.daysRemaining} kun ${subscription.hoursRemaining} soat qoldi`
                  : `Faol obuna · ${subscription.daysRemaining} kun qoldi`}
              </p>
              <p className="text-slate-500">Tarif: {formatUzs(MONTHLY_PRICE_UZS)}/oy</p>
            </div>
            <button
              type="button"
              onClick={() => setCheckoutOpen(true)}
              className="px-4 py-2 rounded-xl bg-[#127CE5] hover:bg-[#0E69C4] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Click / Karta to'lov
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1280px] w-full mx-auto space-y-6">
          {loading && !workspace ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
              Markaz ma'lumotlari yuklanmoqda...
            </div>
          ) : error ? (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-sm text-red-700">
              {error}
            </div>
          ) : workspace ? (
            <>
              {/* OVERVIEW */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  {/* Trial / Subscription Banner */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold text-[#127CE5]">
                        {subscription.status === 'trial'
                          ? '1 haftalik bepul sinov davri faol'
                          : 'EduTizim Pro obunasi faol'}
                      </p>
                      <h2 className="font-display text-lg font-bold text-[#0C0D10] mt-0.5">
                        {center.centerName} — boshqaruv markazi
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Qolgan muddat: {subscription.daysRemaining} kun {subscription.hoursRemaining}{' '}
                        soat · Keyingi oylik to'lov: {formatUzs(MONTHLY_PRICE_UZS)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setCheckoutOpen(true)}
                        className="px-4 py-2.5 rounded-xl bg-[#0C0D10] text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                      >
                        Obunani uzaytirish
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('map')}
                        className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-[#0C0D10] hover:bg-slate-50 cursor-pointer"
                      >
                        Filiallar xaritasi
                      </button>
                    </div>
                  </div>

                  {/* KPI Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white border border-slate-200 rounded-2xl p-5">
                      <p className="text-xs text-slate-500">Faol o'quvchilar</p>
                      <p className="font-mono text-2xl font-bold text-[#0C0D10] mt-1 tabular-nums">
                        {workspace.students.length}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Qarzdorlar: {workspace.students.filter((s) => s.status === 'debtor').length}
                      </p>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-2xl p-5">
                      <p className="text-xs text-slate-500">CRM Lidlar</p>
                      <p className="font-mono text-2xl font-bold text-[#127CE5] mt-1 tabular-nums">
                        {workspace.leads.length}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Probniyga yozilgan:{' '}
                        {workspace.leads.filter((l) => l.stage === 'trial_lesson').length}
                      </p>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-2xl p-5">
                      <p className="text-xs text-slate-500">Jami kirim</p>
                      <p className="font-mono text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
                        {formatUzs(financeSummary.income)}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Sof foyda: {formatUzs(financeSummary.net)}
                      </p>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-2xl p-5">
                      <p className="text-xs text-slate-500">Filiallar (Xarita)</p>
                      <p className="font-mono text-2xl font-bold text-[#0C0D10] mt-1 tabular-nums">
                        {workspace.branches.length} ta
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Xodimlar: {workspace.staff.length} nafar
                      </p>
                    </div>
                  </div>

                  {/* Recent Leads + Finance Preview */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="bg-white border border-slate-200 rounded-2xl p-5">
                      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                        <h3 className="font-display font-bold text-base text-[#0C0D10]">
                          So'nggi CRM lidlar
                        </h3>
                        <button
                          type="button"
                          onClick={() => setActiveTab('leads')}
                          className="text-xs font-semibold text-[#127CE5] inline-flex items-center gap-1 cursor-pointer"
                        >
                          Kanban doskasi <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="mt-3 divide-y divide-slate-100">
                        {workspace.leads.slice(0, 4).map((l) => (
                          <div key={l.id} className="py-3 flex items-center justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold text-[#0C0D10]">{l.fullName}</p>
                              <p className="text-xs text-slate-500">
                                {l.course} · {l.source} · {l.phone}
                              </p>
                            </div>
                            <span className="text-xs font-medium text-[#127CE5]">
                              {LEAD_COLUMNS.find((c) => c.id === l.stage)?.label}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-2xl p-5">
                      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                        <h3 className="font-display font-bold text-base text-[#0C0D10]">
                          So'nggi moliyaviy amallar
                        </h3>
                        <button
                          type="button"
                          onClick={() => setActiveTab('finance')}
                          className="text-xs font-semibold text-[#127CE5] inline-flex items-center gap-1 cursor-pointer"
                        >
                          Barcha amallar <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="mt-3 divide-y divide-slate-100">
                        {workspace.transactions.slice(0, 4).map((t) => (
                          <div key={t.id} className="py-3 flex items-center justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold text-[#0C0D10]">{t.title}</p>
                              <p className="text-xs text-slate-500">
                                {t.studentName} · {t.method} · {t.date}
                              </p>
                            </div>
                            <span
                              className={`font-mono text-sm font-semibold tabular-nums ${
                                t.type === 'income' ? 'text-emerald-700' : 'text-red-600'
                              }`}
                            >
                              {t.type === 'income' ? '+' : '-'}
                              {formatUzs(t.amountUzs)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* CRM LEADS KANBAN */}
              {activeTab === 'leads' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-xl font-bold text-[#0C0D10]">
                        Lidlar va Sotuv Voronkasi (Kanban)
                      </h2>
                      <p className="text-xs text-slate-500">
                        Mijozlarni bosqichma-bosqich birinchi darsgacha olib boring
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAddLead(!showAddLead)}
                      className="px-4 py-2.5 rounded-xl bg-[#127CE5] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer self-start"
                    >
                      <Plus className="w-4 h-4" />
                      Yangi lid qo'shish
                    </button>
                  </div>

                  {showAddLead && (
                    <form
                      onSubmit={handleAddLead}
                      className="bg-white border border-slate-200 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
                    >
                      <div>
                        <label htmlFor="lead-name" className="block text-xs font-medium text-slate-700 mb-1">
                          Mijoz ismi *
                        </label>
                        <input
                          id="lead-name"
                          type="text"
                          value={leadName}
                          onChange={(e) => setLeadName(e.target.value)}
                          placeholder="Dilnoza Alimova"
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor="lead-phone" className="block text-xs font-medium text-slate-700 mb-1">
                          Telefon *
                        </label>
                        <input
                          id="lead-phone"
                          type="tel"
                          value={leadPhone}
                          onChange={(e) => setLeadPhone(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl font-mono"
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor="lead-course" className="block text-xs font-medium text-slate-700 mb-1">
                          Kurs
                        </label>
                        <input
                          id="lead-course"
                          type="text"
                          value={leadCourse}
                          onChange={(e) => setLeadCourse(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                        />
                      </div>
                      <div className="flex gap-2">
                        <select
                          aria-label="Manba"
                          value={leadSource}
                          onChange={(e) =>
                            setLeadSource(
                              e.target.value as 'Telegram' | 'Instagram' | "Qo'ng'iroq" | 'Veb-sayt',
                            )
                          }
                          className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
                        >
                          <option value="Telegram">Telegram</option>
                          <option value="Instagram">Instagram</option>
                          <option value="Qo'ng'iroq">Qo'ng'iroq</option>
                          <option value="Veb-sayt">Veb-sayt</option>
                        </select>
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-xl bg-[#0C0D10] text-white text-sm font-semibold cursor-pointer"
                        >
                          Saqlash
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4">
                    {LEAD_COLUMNS.map((col) => {
                      const colLeads = workspace.leads.filter((l) => l.stage === col.id);
                      return (
                        <div
                          key={col.id}
                          className="bg-white border border-slate-200 rounded-2xl p-3.5 flex flex-col min-h-[320px]"
                        >
                          <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-slate-100">
                            <span className="text-xs font-bold text-[#0C0D10]">{col.label}</span>
                            <span className="font-mono text-xs font-semibold text-[#127CE5] tabular-nums">
                              {colLeads.length}
                            </span>
                          </div>
                          <div className="space-y-2.5 flex-1">
                            {colLeads.length === 0 ? (
                              <p className="text-xs text-slate-400 text-center py-8">Bo'sh</p>
                            ) : (
                              colLeads.map((lead) => (
                                <div
                                  key={lead.id}
                                  className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200/80 space-y-2"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <p className="font-semibold text-xs text-[#0C0D10]">
                                      {lead.fullName}
                                    </p>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteLead(lead.id)}
                                      aria-label={`${lead.fullName} lidini o'chirish`}
                                      className="text-slate-400 hover:text-red-600 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                  <p className="text-[11px] text-slate-600">{lead.course}</p>
                                  <p className="font-mono text-[11px] text-slate-500">
                                    {lead.phone} · {lead.source}
                                  </p>
                                  <select
                                    aria-label={`${lead.fullName} bosqichini o'zgartirish`}
                                    value={lead.stage}
                                    onChange={(e) =>
                                      handleMoveLeadStage(lead.id, e.target.value as LeadStage)
                                    }
                                    className="w-full px-2 py-1 text-[11px] bg-white border border-slate-200 rounded-lg"
                                  >
                                    {LEAD_COLUMNS.map((opt) => (
                                      <option key={opt.id} value={opt.id}>
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STUDENTS */}
              {activeTab === 'students' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-xl font-bold text-[#0C0D10]">
                        O'quvchilar va Gamifikatsiya
                      </h2>
                      <p className="text-xs text-slate-500">
                        Balans, EduCoin ballari va kurs to'lovlarini boshqarish
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAddStudent(!showAddStudent)}
                      className="px-4 py-2.5 rounded-xl bg-[#127CE5] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer self-start"
                    >
                      <UserPlus className="w-4 h-4" />
                      Yangi o'quvchi
                    </button>
                  </div>

                  {showAddStudent && (
                    <form
                      onSubmit={handleAddStudent}
                      className="bg-white border border-slate-200 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
                    >
                      <div>
                        <label htmlFor="stu-name" className="block text-xs font-medium text-slate-700 mb-1">
                          F.I.O *
                        </label>
                        <input
                          id="stu-name"
                          type="text"
                          value={stuName}
                          onChange={(e) => setStuName(e.target.value)}
                          placeholder="Shahzod Raximov"
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor="stu-phone" className="block text-xs font-medium text-slate-700 mb-1">
                          Telefon *
                        </label>
                        <input
                          id="stu-phone"
                          type="tel"
                          value={stuPhone}
                          onChange={(e) => setStuPhone(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl font-mono"
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor="stu-bal" className="block text-xs font-medium text-slate-700 mb-1">
                          Boshlang'ich balans (so'm)
                        </label>
                        <input
                          id="stu-bal"
                          type="number"
                          value={stuBalance}
                          onChange={(e) => setStuBalance(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl font-mono"
                        />
                      </div>
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-[#0C0D10] text-white text-sm font-semibold cursor-pointer"
                      >
                        Qo'shish
                      </button>
                    </form>
                  )}

                  <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                    <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="relative flex-1 max-w-sm">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={studentQuery}
                          onChange={(e) => setStudentQuery(e.target.value)}
                          placeholder="Ism yoki guruh bo'yicha qidirish..."
                          aria-label="O'quvchilarni qidirish"
                          className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl"
                        />
                      </div>
                      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
                        {(
                          [
                            ['all', 'Barchasi'],
                            ['active', 'Faol'],
                            ['debtor', 'Qarzdorlar'],
                          ] as const
                        ).map(([id, label]) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setStudentFilter(id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                              studentFilter === id
                                ? 'bg-white text-[#0C0D10] shadow-sm'
                                : 'text-slate-600'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead>
                          <tr className="border-b border-slate-200 text-xs text-slate-500 bg-[#F8FAFC]">
                            <th className="py-3 px-4 font-medium">O'quvchi</th>
                            <th className="py-3 px-4 font-medium">Guruh</th>
                            <th className="py-3 px-4 font-medium text-right">Balans</th>
                            <th className="py-3 px-4 font-medium text-right">EduCoin</th>
                            <th className="py-3 px-4 font-medium text-right">Davomat</th>
                            <th className="py-3 px-4 font-medium text-right">Amal</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredStudents.map((stu) => (
                            <tr key={stu.id} className="hover:bg-slate-50/70">
                              <td className="py-3 px-4">
                                <p className="font-semibold text-[#0C0D10]">{stu.fullName}</p>
                                <p className="text-xs text-slate-500 font-mono">{stu.phone}</p>
                              </td>
                              <td className="py-3 px-4 text-slate-700">{stu.groupName}</td>
                              <td
                                className={`py-3 px-4 text-right font-mono font-semibold tabular-nums ${
                                  stu.balanceUzs < 0 ? 'text-red-600' : 'text-emerald-700'
                                }`}
                              >
                                {formatUzs(stu.balanceUzs)}
                              </td>
                              <td className="py-3 px-4 text-right font-mono text-amber-600 font-semibold tabular-nums">
                                {stu.coins}
                              </td>
                              <td className="py-3 px-4 text-right font-mono text-slate-700 tabular-nums">
                                {stu.attendanceRate}%
                              </td>
                              <td className="py-3 px-4 text-right">
                                <button
                                  type="button"
                                  onClick={() => setPayingStudentId(stu.id)}
                                  className="px-3 py-1.5 rounded-lg bg-[#EFF6FF] text-[#127CE5] text-xs font-semibold hover:bg-[#DBEAFE] cursor-pointer"
                                >
                                  To'lov qabul qilish
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {payingStudentId && (
                    <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
                      <form
                        onSubmit={handleStudentPay}
                        className="bg-white border border-slate-200 rounded-2xl p-6 w-full max-w-md space-y-4"
                      >
                        <h3 className="font-display text-lg font-bold text-[#0C0D10]">
                          O'quvchi kurs to'lovini kiritish
                        </h3>
                        <div>
                          <label htmlFor="stu-pay-amt" className="block text-xs font-medium text-slate-700 mb-1">
                            Summa (so'm)
                          </label>
                          <input
                            id="stu-pay-amt"
                            type="number"
                            value={payAmount}
                            onChange={(e) => setPayAmount(e.target.value)}
                            className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl font-mono"
                            required
                          />
                        </div>
                        <div>
                          <label htmlFor="stu-pay-method" className="block text-xs font-medium text-slate-700 mb-1">
                            To'lov turi
                          </label>
                          <select
                            id="stu-pay-method"
                            value={payMethod}
                            onChange={(e) =>
                              setPayMethod(
                                e.target.value as 'Click' | 'Uzcard/Humo' | 'Naqd' | 'Payme',
                              )
                            }
                            className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-white"
                          >
                            <option value="Click">Click</option>
                            <option value="Uzcard/Humo">Uzcard / Humo karta</option>
                            <option value="Naqd">Naqd kassa</option>
                            <option value="Payme">Payme</option>
                          </select>
                        </div>
                        <div className="flex gap-2 justify-end">
                          <button
                            type="button"
                            onClick={() => setPayingStudentId(null)}
                            className="px-4 py-2 rounded-xl border border-slate-200 text-sm cursor-pointer"
                          >
                            Bekor qilish
                          </button>
                          <button
                            type="submit"
                            className="px-4 py-2 rounded-xl bg-[#127CE5] text-white text-sm font-semibold cursor-pointer"
                          >
                            Kirim qilish
                          </button>
                        </div>
                      </form>
                    </div>
                  )}
                </div>
              )}

              {/* GROUPS & ATTENDANCE */}
              {activeTab === 'groups' && (
                <div className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-xl font-bold text-[#0C0D10]">
                        Guruhlar va Davomat Jurnali
                      </h2>
                      <p className="text-xs text-slate-500">
                        Kelmadi belgilanganda ota-onaga avtomatik SMS eslatma yuboriladi
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAddGroup(!showAddGroup)}
                      className="px-4 py-2.5 rounded-xl bg-[#127CE5] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer self-start"
                    >
                      <Plus className="w-4 h-4" />
                      Yangi guruh
                    </button>
                  </div>

                  {showAddGroup && (
                    <form
                      onSubmit={handleAddGroup}
                      className="bg-white border border-slate-200 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
                    >
                      <div>
                        <label htmlFor="grp-name" className="block text-xs font-medium text-slate-700 mb-1">
                          Guruh nomi *
                        </label>
                        <input
                          id="grp-name"
                          type="text"
                          value={grpName}
                          onChange={(e) => setGrpName(e.target.value)}
                          placeholder="Python Backend B2"
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor="grp-course" className="block text-xs font-medium text-slate-700 mb-1">
                          Fan / Yo'nalish *
                        </label>
                        <input
                          id="grp-course"
                          type="text"
                          value={grpCourse}
                          onChange={(e) => setGrpCourse(e.target.value)}
                          placeholder="Dasturlash"
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor="grp-teacher" className="block text-xs font-medium text-slate-700 mb-1">
                          O'qituvchi
                        </label>
                        <input
                          id="grp-teacher"
                          type="text"
                          value={grpTeacher}
                          onChange={(e) => setGrpTeacher(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                        />
                      </div>
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-[#0C0D10] text-white text-sm font-semibold cursor-pointer"
                      >
                        Yaratish
                      </button>
                    </form>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {workspace.groups.map((grp) => (
                      <button
                        key={grp.id}
                        type="button"
                        onClick={() => setSelectedGroupId(grp.id)}
                        className={`p-5 rounded-2xl border text-left transition-colors cursor-pointer ${
                          selectedGroupId === grp.id
                            ? 'bg-white border-[#127CE5] ring-2 ring-[#127CE5]/10'
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <p className="text-xs text-[#127CE5] font-semibold">{grp.course}</p>
                        <h3 className="font-display text-base font-bold text-[#0C0D10] mt-1">
                          {grp.name}
                        </h3>
                        <p className="text-xs text-slate-500 mt-1">
                          {grp.teacherName} · {grp.room}
                        </p>
                        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                          <span className="text-slate-600">
                            {grp.scheduleDays} · {grp.timeSlot}
                          </span>
                          <span className="font-mono font-semibold text-[#0C0D10] tabular-nums">
                            {grp.studentCount}/{grp.capacity}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>

                  {/* Attendance Marking Table */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-5">
                    <h3 className="font-display font-bold text-base text-[#0C0D10] mb-4">
                      Bugungi davomat belgilash (
                      {workspace.groups.find((g) => g.id === selectedGroupId)?.name || 'Guruh'})
                    </h3>
                    <div className="divide-y divide-slate-100">
                      {workspace.students
                        .filter((s) => !selectedGroupId || s.groupId === selectedGroupId)
                        .map((stu) => {
                          const today = new Date().toISOString().slice(0, 10);
                          const rec = workspace.attendance.find(
                            (a) => a.studentId === stu.id && a.date === today,
                          );
                          return (
                            <div
                              key={stu.id}
                              className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                            >
                              <div>
                                <p className="font-semibold text-sm text-[#0C0D10]">
                                  {stu.fullName}
                                </p>
                                <p className="text-xs text-slate-500 font-mono">
                                  Ota-ona: {stu.parentPhone} · Davomat: {stu.attendanceRate}%
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                {rec?.smsSent && (
                                  <span className="text-xs text-[#127CE5] font-medium mr-2">
                                    SMS yuborildi
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleMarkAttendance(stu.id, 'present')}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                                    rec?.status === 'present'
                                      ? 'bg-emerald-600 text-white'
                                      : 'bg-slate-100 text-slate-700 hover:bg-emerald-50'
                                  }`}
                                >
                                  Keldi
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleMarkAttendance(stu.id, 'absent')}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                                    rec?.status === 'absent'
                                      ? 'bg-red-600 text-white'
                                      : 'bg-slate-100 text-slate-700 hover:bg-red-50'
                                  }`}
                                >
                                  Kelmadi
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleMarkAttendance(stu.id, 'late')}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                                    rec?.status === 'late'
                                      ? 'bg-amber-500 text-white'
                                      : 'bg-slate-100 text-slate-700 hover:bg-amber-50'
                                  }`}
                                >
                                  Kechikdi
                                </button>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                </div>
              )}

              {/* FINANCE */}
              {activeTab === 'finance' && (
                <div className="space-y-5">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#0C0D10]">
                      Moliya, Kassa va Tranzaksiyalar
                    </h2>
                    <p className="text-xs text-slate-500">
                      Barcha kirim va chiqimlar real vaqtda hisoblanadi
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-white border border-slate-200 rounded-2xl p-5">
                      <p className="text-xs text-slate-500">Jami kirim</p>
                      <p className="font-mono text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
                        {formatUzs(financeSummary.income)}
                      </p>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-2xl p-5">
                      <p className="text-xs text-slate-500">Xarajatlar</p>
                      <p className="font-mono text-2xl font-bold text-red-600 mt-1 tabular-nums">
                        {formatUzs(financeSummary.expense)}
                      </p>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-2xl p-5">
                      <p className="text-xs text-slate-500">Sof qoldiq</p>
                      <p className="font-mono text-2xl font-bold text-[#0C0D10] mt-1 tabular-nums">
                        {formatUzs(financeSummary.net)}
                      </p>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                    <table className="w-full text-sm text-left">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs text-slate-500 bg-[#F8FAFC]">
                          <th className="py-3 px-4 font-medium">Izoh</th>
                          <th className="py-3 px-4 font-medium">Talaba / Subyekt</th>
                          <th className="py-3 px-4 font-medium">Usul</th>
                          <th className="py-3 px-4 font-medium">Sana</th>
                          <th className="py-3 px-4 font-medium text-right">Summa</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {workspace.transactions.map((t) => (
                          <tr key={t.id}>
                            <td className="py-3 px-4 font-medium text-[#0C0D10]">{t.title}</td>
                            <td className="py-3 px-4 text-slate-600">{t.studentName}</td>
                            <td className="py-3 px-4 text-slate-600">{t.method}</td>
                            <td className="py-3 px-4 font-mono text-xs text-slate-500">{t.date}</td>
                            <td
                              className={`py-3 px-4 text-right font-mono font-semibold tabular-nums ${
                                t.type === 'income' ? 'text-emerald-700' : 'text-red-600'
                              }`}
                            >
                              {t.type === 'income' ? '+' : '-'}
                              {formatUzs(t.amountUzs)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* STAFF / HR */}
              {activeTab === 'staff' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-xl font-bold text-[#0C0D10]">
                        Xodimlar, KPI va Ish haqi (HR)
                      </h2>
                      <p className="text-xs text-slate-500">
                        O'qituvchi va ma'murlar smenasi hamda oylik maoshlari
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAddStaff(!showAddStaff)}
                      className="px-4 py-2.5 rounded-xl bg-[#127CE5] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer self-start"
                    >
                      <Plus className="w-4 h-4" />
                      Xodim qo'shish
                    </button>
                  </div>

                  {showAddStaff && (
                    <form
                      onSubmit={handleAddStaff}
                      className="bg-white border border-slate-200 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
                    >
                      <div>
                        <label htmlFor="stf-name" className="block text-xs font-medium text-slate-700 mb-1">
                          F.I.O *
                        </label>
                        <input
                          id="stf-name"
                          type="text"
                          value={stfName}
                          onChange={(e) => setStfName(e.target.value)}
                          placeholder="Dilshod Bekmurodov"
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor="stf-role" className="block text-xs font-medium text-slate-700 mb-1">
                          Lavozim
                        </label>
                        <select
                          id="stf-role"
                          value={stfRole}
                          onChange={(e) =>
                            setStfRole(
                              e.target.value as
                                | 'Rahbar'
                                | "O'qituvchi"
                                | 'Sotuv menejeri'
                                | 'Administrator'
                                | 'Kassir',
                            )
                          }
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
                        >
                          <option value="O'qituvchi">O'qituvchi</option>
                          <option value="Sotuv menejeri">Sotuv menejeri</option>
                          <option value="Administrator">Administrator</option>
                          <option value="Kassir">Kassir</option>
                          <option value="Rahbar">Rahbar</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="stf-salary" className="block text-xs font-medium text-slate-700 mb-1">
                          Oylik maosh (so'm)
                        </label>
                        <input
                          id="stf-salary"
                          type="number"
                          value={stfSalary}
                          onChange={(e) => setStfSalary(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl font-mono"
                        />
                      </div>
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-[#0C0D10] text-white text-sm font-semibold cursor-pointer"
                      >
                        Qo'shish
                      </button>
                    </form>
                  )}

                  <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                    <table className="w-full text-sm text-left">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs text-slate-500 bg-[#F8FAFC]">
                          <th className="py-3 px-4 font-medium">Xodim</th>
                          <th className="py-3 px-4 font-medium">Lavozim</th>
                          <th className="py-3 px-4 font-medium">Holat</th>
                          <th className="py-3 px-4 font-medium text-right">KPI</th>
                          <th className="py-3 px-4 font-medium text-right">Ish haqi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {workspace.staff.map((m) => (
                          <tr key={m.id}>
                            <td className="py-3 px-4 font-semibold text-[#0C0D10]">{m.fullName}</td>
                            <td className="py-3 px-4 text-slate-600">{m.role}</td>
                            <td className="py-3 px-4 text-emerald-700 font-medium">{m.shiftStatus}</td>
                            <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                              {m.kpi}%
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-semibold text-[#0C0D10] tabular-nums">
                              {formatUzs(m.salaryUzs)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* BRANCHES & INTERACTIVE UZBEKISTAN MAP (KARTA) */}
              {activeTab === 'map' && (
                <div className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-xl font-bold text-[#0C0D10]">
                        Filiallar va Interaktiv O'zbekiston Xaritasi (Karta)
                      </h2>
                      <p className="text-xs text-slate-500">
                        O'quv markazingiz filiallarini hududlar bo'yicha qo'shing va xaritada
                        kuzating
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAddBranch(!showAddBranch)}
                      className="px-4 py-2.5 rounded-xl bg-[#127CE5] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer self-start"
                    >
                      <Building2 className="w-4 h-4" />
                      Yangi filial qo'shish
                    </button>
                  </div>

                  {showAddBranch && (
                    <form
                      onSubmit={handleAddBranch}
                      className="bg-white border border-slate-200 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
                    >
                      <div>
                        <label htmlFor="br-name" className="block text-xs font-medium text-slate-700 mb-1">
                          Filial nomi *
                        </label>
                        <input
                          id="br-name"
                          type="text"
                          value={brName}
                          onChange={(e) => setBrName(e.target.value)}
                          placeholder="Samarqand Filiali"
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor="br-region" className="block text-xs font-medium text-slate-700 mb-1">
                          Hudud *
                        </label>
                        <select
                          id="br-region"
                          value={brRegionId}
                          onChange={(e) => setBrRegionId(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
                        >
                          {UZBEKISTAN_REGIONS.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label htmlFor="br-addr" className="block text-xs font-medium text-slate-700 mb-1">
                          Manzil *
                        </label>
                        <input
                          id="br-addr"
                          type="text"
                          value={brAddress}
                          onChange={(e) => setBrAddress(e.target.value)}
                          placeholder="Registon ko'chasi, 14"
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                          required
                        />
                      </div>
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-[#0C0D10] text-white text-sm font-semibold cursor-pointer"
                      >
                        Xaritaga qo'shish
                      </button>
                    </form>
                  )}

                  <UzbekistanMap
                    branches={workspace.branches.map((b) => ({
                      id: b.id,
                      centerId: center.id,
                      centerName: center.centerName,
                      branchName: b.name,
                      regionId: b.regionId,
                      address: b.address,
                      studentCount: b.studentCount,
                      roomsCount: b.roomsCount,
                      isMain: b.isMain,
                    }))}
                    highlightCenterId={center.id}
                    title={`${center.centerName} — Filiallar xaritasi`}
                    subtitle="Har bir filialingiz joylashuvi, xonalar va o'quvchilar sig'imi"
                  />

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {workspace.branches.map((b) => (
                      <div
                        key={b.id}
                        className="bg-white border border-slate-200 rounded-2xl p-4 flex items-start justify-between gap-3"
                      >
                        <div>
                          <p className="font-semibold text-sm text-[#0C0D10]">{b.name}</p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {getRegionById(b.regionId).name} · {b.address}
                          </p>
                          <p className="font-mono text-xs text-[#127CE5] mt-2 tabular-nums">
                            {b.studentCount} o'quvchi · {b.roomsCount} xona
                          </p>
                        </div>
                        {!b.isMain && (
                          <button
                            type="button"
                            onClick={() => handleDeleteBranch(b.id)}
                            aria-label={`${b.name} filialini o'chirish`}
                            className="text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* BILLING (7-DAY TRIAL + 20,000 UZS CLICK & CARD) */}
              {activeTab === 'billing' && (
                <div className="space-y-6">
                  <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-[#127CE5]">Obuna holati</p>
                      <h2 className="font-display text-2xl font-bold text-[#0C0D10]">
                        {subscription.status === 'trial'
                          ? '7 kunlik bepul sinov davri'
                          : 'EduTizim Pro — Oylik obuna'}
                      </h2>
                      <p className="text-sm text-slate-600">
                        Qolgan muddat:{' '}
                        <strong className="font-mono text-[#0C0D10]">
                          {subscription.daysRemaining} kun {subscription.hoursRemaining} soat
                        </strong>{' '}
                        · Oylik tarif: <strong className="font-mono">{formatUzs(MONTHLY_PRICE_UZS)}</strong>
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => setCheckoutOpen(true)}
                        className="px-5 py-3 rounded-xl bg-[#127CE5] hover:bg-[#0E69C4] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                      >
                        <CreditCard className="w-4 h-4" />
                        Click / Bank Karta orqali to'lash
                      </button>
                      <button
                        type="button"
                        onClick={handleSimulateExpiry}
                        className="px-4 py-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        Sinov muddatini tugatib ko'rish
                      </button>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-200">
                      <h3 className="font-display font-bold text-base text-[#0C0D10]">
                        Obuna to'lovlari tarixi (Click va Bank kartalar)
                      </h3>
                    </div>
                    {workspace.subscriptionPayments.length === 0 ? (
                      <div className="p-8 text-center text-sm text-slate-500">
                        Hozircha pullik to'lovlar mavjud emas — siz bepul 7 kunlik sinov davridasiz.
                      </div>
                    ) : (
                      <table className="w-full text-sm text-left">
                        <thead>
                          <tr className="border-b border-slate-200 text-xs text-slate-500 bg-[#F8FAFC]">
                            <th className="py-3 px-4 font-medium">Chek ID</th>
                            <th className="py-3 px-4 font-medium">Usul</th>
                            <th className="py-3 px-4 font-medium">Rekvizit</th>
                            <th className="py-3 px-4 font-medium">Muddat</th>
                            <th className="py-3 px-4 font-medium text-right">Summa</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {workspace.subscriptionPayments.map((p) => (
                            <tr key={p.id}>
                              <td className="py-3 px-4 font-mono text-xs font-semibold text-[#0C0D10]">
                                {p.transactionCode}
                              </td>
                              <td className="py-3 px-4 uppercase text-xs font-semibold text-[#127CE5]">
                                {p.method}
                              </td>
                              <td className="py-3 px-4 font-mono text-xs text-slate-600">
                                {p.maskedTarget}
                              </td>
                              <td className="py-3 px-4 text-slate-600">{p.months} oy</td>
                              <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700 tabular-nums">
                                <span className="inline-flex items-center gap-1">
                                  <Check className="w-3.5 h-3.5" />
                                  {formatUzs(p.amountUzs)}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              )}
            </>
          ) : null}
        </main>
      </div>
        </div>
      )}

      <PaymentCheckoutModal
        isOpen={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        token={token}
        defaultPhone={center.phone}
        defaultHolderName={center.ownerName}
        onPaymentSuccess={handlePaymentSuccess}
      />
    </>
  );
};

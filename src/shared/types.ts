export type AccountStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export type SubscriptionStatus = 'unstarted' | 'trial' | 'active' | 'expired';

export type PaymentMethod = 'click' | 'uzcard' | 'humo' | 'visa' | 'mastercard';

export type LeadStage =
  | 'new'
  | 'initial_contact'
  | 'no_answer'
  | 'informed'
  | 'trial_lesson';

export interface PublicCenterProfile {
  id: string;
  ownerName: string;
  phone: string;
  centerName: string;
  regionId: string;
  address: string;
  status: AccountStatus;
  createdAt: string;
  approvedAt: string | null;
  trialEndsAt: string | null;
  subscriptionEndsAt: string | null;
  totalPaidUzs: number;
  rejectionReason?: string;
}

export interface Lead {
  id: string;
  centerId: string;
  fullName: string;
  phone: string;
  course: string;
  source: 'Telegram' | 'Instagram' | 'Qo\'ng\'iroq' | 'Veb-sayt';
  stage: LeadStage;
  assignee: string;
  note: string;
  createdAt: string;
}

export interface Student {
  id: string;
  centerId: string;
  fullName: string;
  phone: string;
  parentPhone: string;
  groupId: string;
  groupName: string;
  balanceUzs: number;
  coins: number;
  attendanceRate: number;
  status: 'active' | 'debtor' | 'paused';
  joinedAt: string;
}

export interface GroupItem {
  id: string;
  centerId: string;
  name: string;
  course: string;
  teacherName: string;
  room: string;
  scheduleDays: 'Du · Chor · Jum' | 'Se · Pay · Shan' | 'Har kuni';
  timeSlot: string;
  monthlyFeeUzs: number;
  studentCount: number;
  capacity: number;
}

export interface AttendanceRecord {
  id: string;
  centerId: string;
  groupId: string;
  studentId: string;
  studentName: string;
  date: string;
  status: 'present' | 'absent' | 'late';
  smsSent: boolean;
}

export interface FinanceTransaction {
  id: string;
  centerId: string;
  title: string;
  studentName: string;
  amountUzs: number;
  type: 'income' | 'expense';
  method: 'Click' | 'Uzcard/Humo' | 'Naqd' | 'Payme';
  date: string;
}

export interface StaffMember {
  id: string;
  centerId: string;
  fullName: string;
  role: 'Rahbar' | 'O\'qituvchi' | 'Sotuv menejeri' | 'Administrator' | 'Kassir';
  phone: string;
  kpi: number;
  shiftStatus: 'Smenada' | 'Dam olishda' | 'Darsda';
  salaryUzs: number;
  attendancePct: number;
}

export interface BranchLocation {
  id: string;
  centerId: string;
  name: string;
  regionId: string;
  address: string;
  studentCount: number;
  roomsCount: number;
  monthlyRevenueUzs: number;
  isMain: boolean;
  lat: number;
  lng: number;
}

export interface SubscriptionPayment {
  id: string;
  centerId: string;
  centerName: string;
  amountUzs: number;
  months: number;
  method: PaymentMethod;
  maskedTarget: string;
  transactionCode: string;
  createdAt: string;
  status: 'paid';
}

export interface CenterWorkspaceData {
  leads: Lead[];
  students: Student[];
  groups: GroupItem[];
  attendance: AttendanceRecord[];
  transactions: FinanceTransaction[];
  staff: StaffMember[];
  branches: BranchLocation[];
  subscriptionPayments: SubscriptionPayment[];
}

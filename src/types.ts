export type ClientCategory = 'rf' | 'vnzh' | 'no_vnzh';

export const CATEGORY_LABELS: Record<ClientCategory, string> = {
  rf: 'Гражданин РФ',
  vnzh: 'Не гр. РФ с ВНЖ',
  no_vnzh: 'Не гр. РФ без ВНЖ',
};

export type SubStatus = 'agreed' | 'refused' | 'connected' | null;

export const SUB_STATUS_LABELS: Record<Exclude<SubStatus, null>, string> = {
  agreed: 'Согласен',
  refused: 'Отказ',
  connected: 'Услуга уже подключена',
};

export interface SubActivity {
  key: string;
  name: string;
  rate: number;
  connectedRate?: number;
  subOffers?: SubActivity[];
}

export interface Activity {
  key: string;
  name: string;
  icon: string;
  color: string;
  description: string;
  clientType: 'phys' | 'jur';
  categories?: Record<ClientCategory, SubActivity[]>;
  subActivities: SubActivity[];
}

export interface MeetingDetail {
  name: string;
  status: SubStatus;
  rate: number;
  amount: number;
  subDetails?: MeetingDetail[];
}

export interface MeetingRecord {
  id: string;
  meetingId: string;
  activityKey: string;
  activityName: string;
  clientCategory: ClientCategory | null;
  date: string;
  statuses: Record<string, SubStatus>;
  subStatuses?: Record<string, Record<string, SubStatus>>;
  total: number;
  details: MeetingDetail[];
  // Для расчёта километров
  address?: string;
  legKm?: number;
}

export interface DailyPlan {
  date: string;
  assignedPhys: number;
  assignedJur: number;
  // Новые поля с стартовой страницы
  calledCount: number;
  readyCount: number;
  startAddress: string;
}

export type Screen = 'home' | 'activity' | 'report' | 'profile' | 'leader' | 'admin';
export interface SubActivity {
  key: string;
  name: string;
  rate: number;
}

export interface Activity {
  key: string;
  name: string;
  icon: string;
  color: string;
  description: string;
  clientType: 'phys' | 'jur';
  subActivities: SubActivity[];
}

export interface MeetingDetail {
  name: string;
  count: number;
  rate: number;
  amount: number;
}

export interface MeetingRecord {
  id: string;
  meetingId: string;
  activityKey: string;
  activityName: string;
  date: string;
  counts: Record<string, number>;
  total: number;
  details: MeetingDetail[];
}

export interface DailyPlan {
  date: string;
  assignedPhys: number;
  assignedJur: number;
}

export type Screen = 'home' | 'activity' | 'report' | 'profile';
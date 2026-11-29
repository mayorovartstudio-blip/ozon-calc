import { MeetingRecord, DailyPlan } from '../types';

const RECORDS_KEY = 'ozon_calc_records';
const PLAN_KEY = 'ozon_calc_plan';

export function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function loadRecords(): MeetingRecord[] {
  try {
    const data = localStorage.getItem(RECORDS_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function saveRecords(records: MeetingRecord[]): void {
  localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
}

export function loadPlan(): DailyPlan | null {
  try {
    const data = localStorage.getItem(PLAN_KEY);
    if (!data) return null;
    const plan: DailyPlan = JSON.parse(data);
    if (plan.date === getTodayKey()) return plan;
    return null;
  } catch {
    return null;
  }
}

export function savePlan(plan: DailyPlan): void {
  localStorage.setItem(PLAN_KEY, JSON.stringify(plan));
}

export function clearPlan(): void {
  localStorage.removeItem(PLAN_KEY);
}
import { MeetingRecord, DailyPlan } from '../types';

const API_URL = 'http://localhost:3001';

function authHeaders(): Record<string, string> {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

// План на сегодня
export async function fetchTodayPlan(): Promise<DailyPlan | null> {
  const res = await fetch(`${API_URL}/api/plans/today`, { headers: authHeaders() });
  if (!res.ok) return null;
  const data = await res.json();
  return data.plan ?? null;
}

// Сохранить план
export async function apiSavePlan(plan: DailyPlan): Promise<void> {
  await fetch(`${API_URL}/api/plans`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(plan),
  });
}

// Встречи за месяц (с исправлением UTC → локальная дата)
export async function fetchRecords(): Promise<MeetingRecord[]> {
  const res = await fetch(`${API_URL}/api/meetings`, { headers: authHeaders() });
  if (!res.ok) return [];
  const data = await res.json();
  return (data.records ?? []).map((r: any) => {
    // 🔧 Исправление: сервер возвращает UTC дату (2026-12-02T20:00:00.000Z),
    // но в Москве это уже 3 декабря. Конвертируем в локальную дату.
    const d = new Date(r.date);
    const localDateStr = d.toLocaleDateString('en-CA'); // "YYYY-MM-DD" по локальному времени

    return {
      id: String(r.id),
      meetingId: r.meeting_id ?? '',
      activityKey: r.activity_key,
      activityName: r.activity_name,
      clientCategory: r.client_category,
      date: localDateStr + 'T00:00:00.000Z', // локальная дата в формате ISO
      statuses: {},
      total: Number(r.total),
      details: [],
      address: r.address ?? undefined,
    };
  });
}

// Создать встречу
export async function apiSaveRecord(record: MeetingRecord): Promise<void> {
  await fetch(`${API_URL}/api/meetings`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(record),
  });
}

// Очистить всё
export async function apiClearAll(): Promise<void> {
  await fetch(`${API_URL}/api/meetings/all`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
}

// Миграция из localStorage
export async function apiImport(plan: DailyPlan | null, records: MeetingRecord[]): Promise<void> {
  await fetch(`${API_URL}/api/import`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ plan, records }),
  });
}
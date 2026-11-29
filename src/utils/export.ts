import { MeetingRecord, DailyPlan, Activity } from '../types';
import { ACTIVITIES } from '../data/activities';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { message } from 'antd';

const REPORT_FILENAME = 'ozon_calc_report';

// Транслит для PDF (jsPDF не поддерживает кириллицу)
function translit(text: string): string {
  const map: Record<string, string> = {
    'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'yo',
    'ж': 'zh', 'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm',
    'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u',
    'ф': 'f', 'х': 'h', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'sch',
    'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya',
    'А': 'A', 'Б': 'B', 'В': 'V', 'Г': 'G', 'Д': 'D', 'Е': 'E', 'Ё': 'Yo',
    'Ж': 'Zh', 'З': 'Z', 'И': 'I', 'Й': 'Y', 'К': 'K', 'Л': 'L', 'М': 'M',
    'Н': 'N', 'О': 'O', 'П': 'P', 'Р': 'R', 'С': 'S', 'Т': 'T', 'У': 'U',
    'Ф': 'F', 'Х': 'H', 'Ц': 'Ts', 'Ч': 'Ch', 'Ш': 'Sh', 'Щ': 'Sch',
    'Ъ': '', 'Ы': 'Y', 'Ь': '', 'Э': 'E', 'Ю': 'Yu', 'Я': 'Ya',
  };
  return text.split('').map(c => map[c] ?? c).join('');
}

export function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateShort(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function calcStats(records: MeetingRecord[], plan: DailyPlan | null) {
  const todayKey = new Date().toISOString().slice(0, 10);
  const todayRecords = records.filter((r) => r.date.slice(0, 10) === todayKey);

  const stats = ACTIVITIES.map((act) => {
    const actRecords = todayRecords.filter((r) => r.activityKey === act.key);
    const completed = actRecords.length;
    const total = actRecords.reduce((sum, r) => sum + r.total, 0);
    return { ...act, completed, total, records: actRecords };
  });

  const completedPhys = stats.filter((s) => s.clientType === 'phys').reduce((sum, s) => sum + s.completed, 0);
  const completedJur = stats.filter((s) => s.clientType === 'jur').reduce((sum, s) => sum + s.completed, 0);
  const total = stats.reduce((sum, s) => sum + s.total, 0);

  const assignedPhys = plan?.assignedPhys ?? 0;
  const assignedJur = plan?.assignedJur ?? 0;
  const failedPhys = Math.max(0, assignedPhys - completedPhys);
  const failedJur = Math.max(0, assignedJur - completedJur);

  return { stats, completedPhys, completedJur, total, assignedPhys, assignedJur, failedPhys, failedJur };
}

export function exportToCSV(records: MeetingRecord[], plan: DailyPlan | null): void {
  const { stats, completedPhys, completedJur, total, assignedPhys, assignedJur, failedPhys, failedJur } = calcStats(records, plan);
  const crPhys = assignedPhys > 0 ? ((completedPhys / assignedPhys) * 100).toFixed(0) : '0';
  const crJur = assignedJur > 0 ? ((completedJur / assignedJur) * 100).toFixed(0) : '0';

  const rows: string[] = [];
  rows.push(['Дата', formatDateShort(new Date().toISOString())].join(';'));
  rows.push(['Назначено физ', assignedPhys.toString()].join(';'));
  rows.push(['Назначено юр', assignedJur.toString()].join(';'));
  rows.push(['Успешных физ', completedPhys.toString()].join(';'));
  rows.push(['Успешных юр', completedJur.toString()].join(';'));
  rows.push(['Не успешных физ', failedPhys.toString()].join(';'));
  rows.push(['Не успешных юр', failedJur.toString()].join(';'));
  rows.push(['CR физ', `${crPhys}%`].join(';'));
  rows.push(['CR юр', `${crJur}%`].join(';'));
  rows.push([].join(';'));
  rows.push(['Активность', 'Тип', 'Встреч', 'Сумма, ₽'].join(';'));

  stats.forEach((s) => {
    rows.push([s.name, s.clientType === 'phys' ? 'Физ' : 'Юр', s.completed.toString(), s.total.toLocaleString('ru-RU')].join(';'));
  });

  rows.push([].join(';'));
  rows.push(['ИТОГО', '', stats.reduce((sum, s) => sum + s.completed, 0).toString(), total.toLocaleString('ru-RU')].join(';'));

  const csvContent = '\uFEFF' + rows.join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${REPORT_FILENAME}_${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
  message.success('Отчёт экспортирован в CSV');
}

export function exportToTXT(records: MeetingRecord[], plan: DailyPlan | null): void {
  const { stats, completedPhys, completedJur, total, assignedPhys, assignedJur, failedPhys, failedJur } = calcStats(records, plan);
  const crPhys = assignedPhys > 0 ? ((completedPhys / assignedPhys) * 100).toFixed(0) : '0';
  const crJur = assignedJur > 0 ? ((completedJur / assignedJur) * 100).toFixed(0) : '0';

  const lines: string[] = [];
  lines.push('═══════════════════════════════════════════════════════');
  lines.push('  ОТЧЁТ ПО ВСТРЕЧАМ ПРЕДСТАВИТЕЛЯ OZON BANK');
  lines.push(`  Дата: ${formatDateShort(new Date().toISOString())}`);
  lines.push('═══════════════════════════════════════════════════════');
  lines.push('');
  lines.push(`  Назначено физ: ${assignedPhys}`);
  lines.push(`  Назначено юр:  ${assignedJur}`);
  lines.push(`  Успешных физ:  ${completedPhys}`);
  lines.push(`  Успешных юр:   ${completedJur}`);
  lines.push(`  Не успешных физ: ${failedPhys}`);
  lines.push(`  Не успешных юр:  ${failedJur}`);
  lines.push(`  CR физ: ${crPhys}%`);
  lines.push(`  CR юр:  ${crJur}%`);
  lines.push('');
  lines.push('───────────────────────────────────────────────────────');
  lines.push('  АКТИВНОСТИ');
  lines.push('───────────────────────────────────────────────────────');

  stats.forEach((s) => {
    lines.push('');
    lines.push(`  ${s.name} (${s.clientType === 'phys' ? 'Физ' : 'Юр'})`);
    lines.push(`  Встреч: ${s.completed} | Сумма: ${s.total.toLocaleString('ru-RU')} ₽`);
    s.records.forEach((rec) => {
      lines.push(`    • ID: ${rec.meetingId || '—'} | ${formatDate(rec.date)}`);
      rec.details.forEach((d) => {
        lines.push(`      ${d.name}: ${d.count} × ${d.rate} ₽ = ${d.amount.toLocaleString('ru-RU')} ₽`);
      });
    });
  });

  lines.push('');
  lines.push('═══════════════════════════════════════════════════════');
  lines.push(`  ИТОГО: ${total.toLocaleString('ru-RU')} ₽`);
  lines.push('═══════════════════════════════════════════════════════');

  const txtContent = lines.join('\n');
  const blob = new Blob([txtContent], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${REPORT_FILENAME}_${new Date().toISOString().slice(0, 10)}.txt`;
  link.click();
  URL.revokeObjectURL(url);
  message.success('Отчёт экспортирован в TXT');
}

export function exportToPDF(records: MeetingRecord[], plan: DailyPlan | null): void {
  const { stats, completedPhys, completedJur, total, assignedPhys, assignedJur, failedPhys, failedJur } = calcStats(records, plan);
  const crPhys = assignedPhys > 0 ? ((completedPhys / assignedPhys) * 100).toFixed(0) : '0';
  const crJur = assignedJur > 0 ? ((completedJur / assignedJur) * 100).toFixed(0) : '0';

  const doc = new jsPDF();

  // Заголовок
  doc.setFontSize(14);
  doc.text('Otchet predstavitelya Ozon Bank', 14, 20);
  doc.setFontSize(10);
  doc.text(`Data: ${formatDateShort(new Date().toISOString())}`, 14, 28);
  doc.line(14, 32, 196, 32);

  // Воронка
  let y = 40;
  doc.setFontSize(11);
  doc.text(`Naznacheno fiz: ${assignedPhys}  |  Naznacheno yur: ${assignedJur}`, 14, y);
  y += 7;
  doc.text(`Uspeshnyh fiz: ${completedPhys}  |  Uspeshnyh yur: ${completedJur}`, 14, y);
  y += 7;
  doc.text(`Ne uspeshnyh fiz: ${failedPhys}  |  Ne uspeshnyh yur: ${failedJur}`, 14, y);
  y += 7;
  doc.text(`CR fiz: ${crPhys}%  |  CR yur: ${crJur}%`, 14, y);
  y += 12;

  // Таблица активностей (с транслитом)
  const tableData = stats.map((s) => [
    translit(s.name),
    s.clientType === 'phys' ? 'Fiz' : 'Yur',
    s.completed.toString(),
    `${s.total.toLocaleString('ru-RU')} RUB`,
  ]);

  autoTable(doc, {
    startY: y,
    head: [['Aktivnost', 'Tip', 'Vstrech', 'Summa']],
    body: tableData,
    theme: 'striped',
    headStyles: { fillColor: [37, 99, 235] },
    styles: { fontSize: 9 },
    margin: { left: 14, right: 14 },
  });

  y = (doc as any).lastAutoTable.finalY + 10;
  doc.setFontSize(12);
  doc.text(`Itogo: ${total.toLocaleString('ru-RU')} RUB`, 14, y);

  // Детализация встреч
  y += 15;
  doc.setFontSize(11);
  doc.text('Detalizatsiya vstrech:', 14, y);
  y += 8;

  stats.forEach((s) => {
    if (s.records.length === 0) return;
    if (y > 260) { doc.addPage(); y = 20; }

    doc.setFontSize(10);
    doc.text(`${translit(s.name)} (${s.clientType === 'phys' ? 'Fiz' : 'Yur'}):`, 14, y);
    y += 6;

    s.records.forEach((rec) => {
      if (y > 270) { doc.addPage(); y = 20; }
      doc.setFontSize(8);
      doc.text(`  ID: ${rec.meetingId || '-'} | ${formatDate(rec.date)}`, 14, y);
      y += 5;
      rec.details.forEach((d) => {
        if (y > 275) { doc.addPage(); y = 20; }
        doc.text(`    ${translit(d.name)}: ${d.count} x ${d.rate} = ${d.amount.toLocaleString('ru-RU')} RUB`, 14, y);
        y += 4;
      });
    });
  });

  doc.save(`${REPORT_FILENAME}_${new Date().toISOString().slice(0, 10)}.pdf`);
  message.success('Отчёт экспортирован в PDF');
}

export function exportToJSON(records: MeetingRecord[], plan: DailyPlan | null): void {
  const data = {
    date: formatDateShort(new Date().toISOString()),
    plan,
    records: records.filter((r) => r.date.slice(0, 10) === new Date().toISOString().slice(0, 10)),
    ...calcStats(records, plan),
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${REPORT_FILENAME}_${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
  message.success('Отчёт экспортирован в JSON');
}
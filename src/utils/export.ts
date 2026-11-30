import { MeetingRecord, DailyPlan, SubActivity } from '../types';
import { ACTIVITIES } from '../data/activities';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { message } from 'antd';

const REPORT_FILENAME = 'ozon_calc_report';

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
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export function formatDateShort(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

interface MetricRow {
  name: string;
  opportunity: number;
  agreed: number;
  refused: number;
  connected: number;
  cr: string;
  amount: number;
  isSub?: boolean;
}

function calcStats(records: MeetingRecord[], plan: DailyPlan | null) {
  const todayKey = new Date().toISOString().slice(0, 10);
  const todayRecords = records.filter((r) => r.date.slice(0, 10) === todayKey);

  // Собираем все уникальные под-активности в Map по ключу
  const subMap = new Map<string, { name: string; rate: number; subOffers?: SubActivity[] }>();

  ACTIVITIES.forEach((act) => {
    if (act.clientType === 'jur') {
      act.subActivities.forEach((sa) => {
        subMap.set(sa.key, { name: sa.name, rate: sa.rate, subOffers: sa.subOffers });
      });
    } else if (act.categories) {
            const cats = act.categories;
      if (!cats) return;
      (Object.keys(cats) as Array<'rf' | 'vnzh' | 'no_vnzh'>).forEach((cat) => {
        cats[cat].forEach((sa) =>  {
          subMap.set(sa.key, { name: sa.name, rate: sa.rate, subOffers: sa.subOffers });
        });
      });
    }
  });

  const rows: MetricRow[] = [];

  subMap.forEach((info, key) => {
    let agreed = 0, refused = 0, connected = 0, amount = 0;

    todayRecords.forEach((rec) => {
      const st = rec.statuses?.[key];
      if (st === 'agreed') {
        agreed++;
        if (info.subOffers && info.subOffers.length > 0) {
          const detail = rec.details.find((d) => d.name === info.name);
          if (detail?.subDetails) {
            detail.subDetails.forEach((sd) => {
              if (sd.status === 'agreed') amount += sd.rate;
            });
          }
        } else {
          amount += info.rate;
        }
      } else if (st === 'refused') {
        refused++;
      } else if (st === 'connected') {
        if (key === 'b2c_login_day') {
          agreed++;
          amount += 125;
        } else {
          connected++;
        }
      }
    });

    const opportunity = agreed + refused;
    const cr = opportunity > 0 ? ((agreed / opportunity) * 100).toFixed(0) : '0';

    rows.push({
      name: info.name,
      opportunity, agreed, refused, connected, cr, amount,
    });

    // Под-под-активности для КК
    if (info.subOffers) {
      info.subOffers.forEach((sub) => {
        let sAgreed = 0, sRefused = 0, sConnected = 0, sAmount = 0;

        todayRecords.forEach((rec) => {
          const parentSt = rec.statuses?.[key];
          if (parentSt !== 'agreed') return;
          const subSt = rec.subStatuses?.[key]?.[sub.key];
          if (subSt === 'agreed') { sAgreed++; sAmount += sub.rate; }
          else if (subSt === 'refused') sRefused++;
          else if (subSt === 'connected') sConnected++;
        });

        const sOpp = sAgreed + sRefused;
        const sCr = sOpp > 0 ? ((sAgreed / sOpp) * 100).toFixed(0) : '0';

        rows.push({
          name: `  ${sub.name}`,
          opportunity: sOpp,
          agreed: sAgreed,
          refused: sRefused,
          connected: sConnected,
          cr: sCr,
          amount: sAmount,
          isSub: true,
        });
      });
    }
  });

  const totalAmount = rows.reduce((sum, r) => sum + r.amount, 0);
  const totalOpportunity = rows.filter((r) => !r.isSub).reduce((sum, r) => sum + r.opportunity, 0);
  const totalAgreed = rows.filter((r) => !r.isSub).reduce((sum, r) => sum + r.agreed, 0);

  const completedPhys = todayRecords.filter((r) => r.clientCategory !== null).length;
  const completedJur = todayRecords.filter((r) => r.clientCategory === null).length;
  const assignedPhys = plan?.assignedPhys ?? 0;
  const assignedJur = plan?.assignedJur ?? 0;
  const failedPhys = Math.max(0, assignedPhys - completedPhys);
  const failedJur = Math.max(0, assignedJur - completedJur);

  return {
    rows, totalAmount, totalOpportunity, totalAgreed,
    completedPhys, completedJur, assignedPhys, assignedJur, failedPhys, failedJur,
  };
}

export function exportToCSV(records: MeetingRecord[], plan: DailyPlan | null): void {
  const stats = calcStats(records, plan);
  const crPhys = stats.assignedPhys > 0 ? ((stats.completedPhys / stats.assignedPhys) * 100).toFixed(0) : '0';
  const crJur = stats.assignedJur > 0 ? ((stats.completedJur / stats.assignedJur) * 100).toFixed(0) : '0';

  const csvRows: string[] = [];
  csvRows.push(['Дата', formatDateShort(new Date().toISOString())].join(';'));
  csvRows.push(['Назначено физ', stats.assignedPhys.toString()].join(';'));
  csvRows.push(['Назначено юр', stats.assignedJur.toString()].join(';'));
  csvRows.push(['Успешных физ', stats.completedPhys.toString()].join(';'));
  csvRows.push(['Успешных юр', stats.completedJur.toString()].join(';'));
  csvRows.push(['Не успешных физ', stats.failedPhys.toString()].join(';'));
  csvRows.push(['Не успешных юр', stats.failedJur.toString()].join(';'));
  csvRows.push(['CR физ', `${crPhys}%`].join(';'));
  csvRows.push(['CR юр', `${crJur}%`].join(';'));
  csvRows.push([].join(';'));
  csvRows.push(['Метрика', 'Возможность ЦД', 'ЦД', 'Отказ', 'Подключено', 'CR (%)', 'Сумма, ₽'].join(';'));

  stats.rows.forEach((r) => {
    csvRows.push([
      r.name,
      r.opportunity.toString(),
      r.agreed.toString(),
      r.refused.toString(),
      r.connected.toString(),
      `${r.cr}%`,
      r.amount.toLocaleString('ru-RU'),
    ].join(';'));
  });

  csvRows.push([].join(';'));
  csvRows.push(['ИТОГО', stats.totalOpportunity.toString(), stats.totalAgreed.toString(), '', '', '', stats.totalAmount.toLocaleString('ru-RU')].join(';'));

  const csvContent = '\uFEFF' + csvRows.join('\n');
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
  const stats = calcStats(records, plan);
  const crPhys = stats.assignedPhys > 0 ? ((stats.completedPhys / stats.assignedPhys) * 100).toFixed(0) : '0';
  const crJur = stats.assignedJur > 0 ? ((stats.completedJur / stats.assignedJur) * 100).toFixed(0) : '0';

  const lines: string[] = [];
  lines.push('═══════════════════════════════════════════════════════');
  lines.push('  ОТЧЁТ ПО ВСТРЕЧАМ ПРЕДСТАВИТЕЛЯ OZON BANK');
  lines.push(`  Дата: ${formatDateShort(new Date().toISOString())}`);
  lines.push('═══════════════════════════════════════════════════════');
  lines.push('');
  lines.push(`  Назначено физ: ${stats.assignedPhys}`);
  lines.push(`  Назначено юр:  ${stats.assignedJur}`);
  lines.push(`  Успешных физ:  ${stats.completedPhys}`);
  lines.push(`  Успешных юр:   ${stats.completedJur}`);
  lines.push(`  Не успешных физ: ${stats.failedPhys}`);
  lines.push(`  Не успешных юр:  ${stats.failedJur}`);
  lines.push(`  CR физ: ${crPhys}%`);
  lines.push(`  CR юр:  ${crJur}%`);
  lines.push('');
  lines.push('───────────────────────────────────────────────────────');
  lines.push('  МЕТРИКИ');
  lines.push('───────────────────────────────────────────────────────');
  lines.push('');
  lines.push('  Метрика                        |Возм.| ЦД |Отк.|CR% |Сумма');
  lines.push('  ─────────────────────────────────────────────────────────');

  stats.rows.forEach((r) => {
    const name = r.name.padEnd(32);
    lines.push(`  ${name}|${String(r.opportunity).padStart(3)} |${String(r.agreed).padStart(3)} |${String(r.refused).padStart(3)} |${r.cr.padStart(3)}%|${r.amount.toLocaleString('ru-RU').padStart(7)} ₽`);
  });

  lines.push('  ─────────────────────────────────────────────────────────');
  lines.push(`  ИТОГО: Возможность ${stats.totalOpportunity}, ЦД ${stats.totalAgreed}, Сумма ${stats.totalAmount.toLocaleString('ru-RU')} ₽`);
  lines.push('');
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
  const stats = calcStats(records, plan);
  const crPhys = stats.assignedPhys > 0 ? ((stats.completedPhys / stats.assignedPhys) * 100).toFixed(0) : '0';
  const crJur = stats.assignedJur > 0 ? ((stats.completedJur / stats.assignedJur) * 100).toFixed(0) : '0';

  const doc = new jsPDF();

  doc.setFontSize(14);
  doc.text('Otchet predstavitelya Ozon Bank', 14, 20);
  doc.setFontSize(10);
  doc.text(`Data: ${formatDateShort(new Date().toISOString())}`, 14, 28);
  doc.line(14, 32, 196, 32);

  let y = 40;
  doc.setFontSize(11);
  doc.text(`Naznacheno fiz: ${stats.assignedPhys}  |  Naznacheno yur: ${stats.assignedJur}`, 14, y);
  y += 7;
  doc.text(`Uspeshnyh fiz: ${stats.completedPhys}  |  Uspeshnyh yur: ${stats.completedJur}`, 14, y);
  y += 7;
  doc.text(`CR fiz: ${crPhys}%  |  CR yur: ${crJur}%`, 14, y);
  y += 12;

  const tableData = stats.rows.map((r) => [
    r.isSub ? `  ${translit(r.name.trim())}` : translit(r.name),
    r.opportunity.toString(),
    r.agreed.toString(),
    `${r.cr}%`,
    `${r.amount.toLocaleString('ru-RU')} RUB`,
  ]);

  autoTable(doc, {
    startY: y,
    head: [['Metrika', 'Vozmozhn.', 'CD', 'CR', 'Summa']],
    body: tableData,
    theme: 'striped',
    headStyles: { fillColor: [37, 99, 235] },
    styles: { fontSize: 8 },
    margin: { left: 14, right: 14 },
    columnStyles: { 0: { cellWidth: 70 } },
  });

  y = (doc as any).lastAutoTable.finalY + 10;
  doc.setFontSize(11);
  doc.text(`Itogo: Vozmozhn. ${stats.totalOpportunity}, CD ${stats.totalAgreed}, Summa ${stats.totalAmount.toLocaleString('ru-RU')} RUB`, 14, y);

  doc.save(`${REPORT_FILENAME}_${new Date().toISOString().slice(0, 10)}.pdf`);
  message.success('Отчёт экспортирован в PDF');
}

export function exportToJSON(records: MeetingRecord[], plan: DailyPlan | null): void {
  const stats = calcStats(records, plan);
  const data = {
    date: formatDateShort(new Date().toISOString()),
    plan,
    records: records.filter((r) => r.date.slice(0, 10) === new Date().toISOString().slice(0, 10)),
    metrics: stats.rows,
    totals: {
      amount: stats.totalAmount,
      opportunity: stats.totalOpportunity,
      agreed: stats.totalAgreed,
    },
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
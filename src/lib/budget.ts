export type BillCategory = "rumah" | "makan" | "transport" | "anak" | "internet" | "cicilan" | "kesehatan" | "lain";

export const CATEGORIES: Record<BillCategory, { label: string; icon: string; color: string }> = {
  rumah: { label: "Rumah", icon: "🏠", color: "oklch(0.65 0.18 25)" },
  makan: { label: "Makan", icon: "🍽️", color: "oklch(0.7 0.17 60)" },
  transport: { label: "Transport", icon: "🚗", color: "oklch(0.65 0.16 200)" },
  anak: { label: "Anak", icon: "🎒", color: "oklch(0.7 0.18 320)" },
  internet: { label: "Internet & HP", icon: "📡", color: "oklch(0.6 0.2 280)" },
  cicilan: { label: "Cicilan", icon: "💳", color: "oklch(0.6 0.22 15)" },
  kesehatan: { label: "Kesehatan", icon: "💊", color: "oklch(0.65 0.16 160)" },
  lain: { label: "Lainnya", icon: "📦", color: "oklch(0.55 0.04 270)" },
};

export interface Bill {
  id: string;
  name: string;
  amount: number;
  day: number;
  freq: number; // 0 = sekali, n = setiap n hari
  category: BillCategory;
}

export interface IncomeSource {
  id: string;
  name: string;
  amount: number;
}

export interface BudgetInput {
  incomes: IncomeSource[];
  startDate: string;
  endDate: string;
  bills: Bill[];
  savingsPct: number; // % alokasi tabungan dari net
  roundTo: number; // pembulatan harian
}

export interface DayBreakdown {
  date: Date;
  daily: number;
  bills: Bill[];
  billsTotal: number;
  total: number;
}

export interface BudgetResult {
  totalIncome: number;
  totalBills: number;
  savings: number;
  net: number;
  daily: number;
  remainder: number;
  days: number;
  breakdown: DayBreakdown[];
  insights: string[];
}

export const formatIDR = (n: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);

export const formatShort = (n: number) => {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}jt`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}rb`;
  return `${n}`;
};

export function calculate(input: BudgetInput): BudgetResult {
  const start = new Date(input.startDate);
  const end = new Date(input.endDate);
  const days = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / 86400000) + 1);

  const totalIncome = input.incomes.reduce((s, i) => s + (i.amount || 0), 0);
  const breakdown: DayBreakdown[] = Array.from({ length: days }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return { date: d, daily: 0, bills: [], billsTotal: 0, total: 0 };
  });

  let totalBills = 0;
  for (const b of input.bills) {
    if (!b.amount || b.amount <= 0) continue;
    // Cari index pertama dimana tanggal cocok dengan b.day di dalam periode
    let firstIdx = -1;
    for (let i = 0; i < days; i++) {
      if (breakdown[i].date.getDate() === b.day) { firstIdx = i; break; }
    }
    // Fallback: jika tanggal jatuh tempo tidak ada dalam periode
    // (mis. periode 5–25, tagihan tgl 1), tetap hitung sekali di hari pertama
    // supaya tagihan tidak hilang diam-diam.
    if (firstIdx === -1) firstIdx = 0;

    if (b.freq === 0) {
      breakdown[firstIdx].bills.push(b);
      breakdown[firstIdx].billsTotal += b.amount;
      totalBills += b.amount;
    } else {
      for (let i = firstIdx; i < days; i += b.freq) {
        breakdown[i].bills.push(b);
        breakdown[i].billsTotal += b.amount;
        totalBills += b.amount;
      }
    }
  }

  // Tabungan hanya dihitung jika ada sisa setelah tagihan (tidak boleh negatif)
  const afterBills = totalIncome - totalBills;
  const savings = afterBills > 0
    ? Math.max(0, Math.round((afterBills * input.savingsPct) / 100))
    : 0;
  const net = totalIncome - totalBills - savings;
  const round = Math.max(1000, input.roundTo || 10000);
  let daily = net > 0 ? Math.floor(net / days / round) * round : 0;
  if (daily < 0) daily = 0;
  const remainder = Math.max(0, net - daily * days);

  for (const d of breakdown) {
    d.daily = daily;
    d.total = daily + d.billsTotal;
  }

  // Insights
  const insights: string[] = [];
  if (totalBills > totalIncome) insights.push("⚠️ Tagihan melebihi pemasukan! Pertimbangkan kurangi pos non-esensial.");
  const heaviest = [...breakdown].sort((a, b) => b.total - a.total)[0];
  if (heaviest && heaviest.billsTotal > 0) {
    insights.push(`📅 Hari terberat: ${heaviest.date.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "short" })} — keluar ${formatIDR(heaviest.total)}.`);
  }
  if (input.bills.length > 0) {
    const topBill = [...input.bills].sort((a, b) => b.amount - a.amount)[0];
    if (topBill.amount > 0) insights.push(`💸 Tagihan terbesar: ${topBill.name} (${formatIDR(topBill.amount)}).`);
  }
  const billRatio = totalIncome > 0 ? (totalBills / totalIncome) * 100 : 0;
  if (billRatio > 0) insights.push(`📊 ${billRatio.toFixed(0)}% pemasukan terpakai untuk tagihan tetap.`);
  if (savings > 0) insights.push(`🏦 Otomatis disisihkan ${formatIDR(savings)} untuk tabungan (${input.savingsPct}%).`);
  if (daily === 0 && net <= 0) insights.push("🚨 Tidak ada sisa untuk jatah harian. Tinjau ulang anggaran.");
  else if (daily > 0) insights.push(`✨ Jatah harian aman: ${formatIDR(daily)}/hari selama ${days} hari.`);

  return { totalIncome, totalBills, savings, net, daily, remainder, days, breakdown, insights };
}

export function buildReport(input: BudgetInput, r: BudgetResult): string {
  const start = new Date(input.startDate).toLocaleDateString("id-ID");
  const end = new Date(input.endDate).toLocaleDateString("id-ID");
  let t = `📒 *LAPORAN ANGGARAN KELUARGA*\n`;
  t += `Periode: ${start} → ${end} (${r.days} hari)\n`;
  t += `━━━━━━━━━━━━━━━━━━━━\n`;
  t += `💰 Pemasukan: ${formatIDR(r.totalIncome)}\n`;
  t += `💸 Tagihan: ${formatIDR(r.totalBills)}\n`;
  t += `🏦 Tabungan: ${formatIDR(r.savings)}\n`;
  t += `📅 Jatah Harian: *${formatIDR(r.daily)}*\n`;
  t += `💵 Sisa: ${formatIDR(r.remainder)}\n`;
  t += `━━━━━━━━━━━━━━━━━━━━\n\n*RINCIAN HARIAN:*\n`;
  for (const d of r.breakdown) {
    const ds = d.date.toLocaleDateString("id-ID", { weekday: "short", day: "2-digit", month: "short" });
    t += `\n${ds}\n  • Harian: ${formatIDR(d.daily)}`;
    if (d.bills.length > 0) {
      for (const b of d.bills) {
        t += `\n  • ${CATEGORIES[b.category].icon} ${b.name}: ${formatIDR(b.amount)}`;
      }
      t += `\n  Total: *${formatIDR(d.total)}*`;
    }
  }
  if (r.insights.length) {
    t += `\n\n*INSIGHT:*\n${r.insights.map((i) => `• ${i}`).join("\n")}`;
  }
  return t;
}

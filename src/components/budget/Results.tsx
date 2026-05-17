import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell, PieChart, Pie, Legend } from "recharts";
import { Copy, Download, MessageCircle, Sparkles, TrendingUp, Wallet, Receipt, PiggyBank, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import type { BudgetResult, BudgetInput } from "@/lib/budget";
import { CATEGORIES, formatIDR, formatShort, buildReport } from "@/lib/budget";

interface Props {
  result: BudgetResult;
  input: BudgetInput;
}

const StatCard = ({ icon: Icon, label, value, gradient, sub }: { icon: any; label: string; value: string; gradient: string; sub?: string }) => (
  <div className="relative overflow-hidden rounded-2xl border bg-card p-4 shadow-[var(--shadow-soft)]">
    <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full opacity-10" style={{ background: gradient }} />
    <div className="relative">
      <div className="grid h-9 w-9 place-items-center rounded-xl text-white shadow-[var(--shadow-soft)]" style={{ background: gradient }}>
        <Icon className="h-4 w-4" />
      </div>
      <p className="mt-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-lg font-bold tracking-tight">{value}</p>
      {sub && <p className="text-[10px] text-muted-foreground">{sub}</p>}
    </div>
  </div>
);

export function DashboardView({ result }: Props) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard icon={Wallet} label="Pemasukan" value={formatIDR(result.totalIncome)} gradient="var(--gradient-success)" />
        <StatCard icon={Receipt} label="Tagihan" value={formatIDR(result.totalBills)} gradient="var(--gradient-warm)"
          sub={`${result.totalIncome > 0 ? ((result.totalBills / result.totalIncome) * 100).toFixed(0) : 0}% dari income`} />
        <StatCard icon={PiggyBank} label="Tabungan" value={formatIDR(result.savings)} gradient="linear-gradient(135deg, oklch(0.6 0.18 200), oklch(0.7 0.16 220))" />
        <StatCard icon={CalendarDays} label="Per Hari" value={formatIDR(result.daily)} gradient="var(--gradient-primary)"
          sub={`${result.days} hari · sisa ${formatIDR(result.remainder)}`} />
      </div>

      <div className="rounded-2xl border bg-[var(--gradient-card)] p-5 shadow-[var(--shadow-soft)]">
        <div className="mb-3 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          <h3 className="font-semibold">Insight Pintar</h3>
        </div>
        <div className="grid gap-2 md:grid-cols-2">
          {result.insights.map((i, idx) => (
            <div key={idx} className="rounded-xl border bg-card/60 p-3 text-sm">{i}</div>
          ))}
        </div>
      </div>

      {/* Mini ringkasan alokasi */}
      <div className="rounded-2xl border bg-card p-5 shadow-[var(--shadow-soft)]">
        <h3 className="mb-3 font-semibold">Ringkasan Alokasi</h3>
        <div className="space-y-2 text-sm">
          <Row label="💰 Pemasukan" value={formatIDR(result.totalIncome)} bold />
          <Row label="➖ Tagihan tetap" value={`-${formatIDR(result.totalBills)}`} tone="warn" />
          <Row label="➖ Tabungan" value={`-${formatIDR(result.savings)}`} tone="info" />
          <div className="my-2 border-t" />
          <Row label="📅 Jatah harian" value={`${formatIDR(result.daily)} × ${result.days} hari`} />
          <Row label="💵 Sisa setelah pembulatan" value={formatIDR(result.remainder)} />
        </div>
      </div>
    </div>
  );
}

const Row = ({ label, value, bold, tone }: { label: string; value: string; bold?: boolean; tone?: "warn" | "info" }) => (
  <div className="flex items-center justify-between">
    <span className="text-muted-foreground">{label}</span>
    <span className={`font-semibold ${bold ? "text-base" : ""} ${tone === "warn" ? "text-[oklch(0.6_0.2_30)]" : ""} ${tone === "info" ? "text-[oklch(0.55_0.18_220)]" : ""}`}>{value}</span>
  </div>
);

export function ChartView({ result }: Props) {
  const chartData = result.breakdown.map((d) => ({
    name: d.date.toLocaleDateString("id-ID", { day: "2-digit", month: "short" }),
    Total: d.total,
    Tagihan: d.billsTotal,
    Harian: d.daily,
  }));

  // Komposisi kategori tagihan
  const catTotals: Record<string, number> = {};
  for (const d of result.breakdown) for (const b of d.bills) {
    catTotals[b.category] = (catTotals[b.category] || 0) + b.amount;
  }
  const pieData = Object.entries(catTotals).map(([k, v]) => ({
    name: CATEGORIES[k as keyof typeof CATEGORIES].label,
    value: v,
    fill: CATEGORIES[k as keyof typeof CATEGORIES].color,
  }));

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border bg-card p-5 shadow-[var(--shadow-soft)]">
        <div className="mb-3 flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-primary" />
          <h3 className="font-semibold">Pengeluaran Harian</h3>
        </div>
        <div className="h-[280px] w-full">
          <ResponsiveContainer>
            <BarChart data={chartData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
              <XAxis dataKey="name" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 10 }} tickFormatter={formatShort} />
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", fontSize: 12 }}
                formatter={(v: number) => formatIDR(v)} />
              <Bar dataKey="Total" radius={[6, 6, 0, 0]}>
                {chartData.map((d, i) => (
                  <Cell key={i} fill={d.Tagihan > 0 ? "var(--primary)" : "oklch(0.85 0.06 280)"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="mt-2 text-center text-[11px] text-muted-foreground">
          Bar ungu = ada tagihan jatuh tempo · Bar pucat = hanya jatah harian
        </p>
      </div>

      {pieData.length > 0 && (
        <div className="rounded-2xl border bg-card p-5 shadow-[var(--shadow-soft)]">
          <h3 className="mb-3 font-semibold">Komposisi Tagihan per Kategori</h3>
          <div className="h-[260px] w-full">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={90} paddingAngle={2} />
                <Tooltip formatter={(v: number) => formatIDR(v)} contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}

export function CalendarView({ result, input }: Props) {
  const report = buildReport(input, result);

  const copy = async () => {
    await navigator.clipboard.writeText(report);
    toast.success("Laporan disalin");
  };
  const shareWA = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(report)}`, "_blank");
  };
  const downloadCSV = () => {
    const rows = [["Tanggal", "Hari", "Jatah Harian", "Tagihan", "Total"]];
    for (const d of result.breakdown) {
      rows.push([
        d.date.toLocaleDateString("id-ID"),
        d.date.toLocaleDateString("id-ID", { weekday: "long" }),
        String(d.daily),
        d.bills.map((b) => `${b.name}:${b.amount}`).join(" | "),
        String(d.total),
      ]);
    }
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `budget-${input.startDate}.csv`;
    a.click();
  };

  return (
    <div className="rounded-2xl border bg-card p-5 shadow-[var(--shadow-soft)]">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-semibold">Kalender Anggaran</h3>
        <div className="flex flex-wrap gap-1.5">
          <Button size="sm" variant="outline" onClick={copy} className="h-8 gap-1 text-xs"><Copy className="h-3 w-3" /> Salin</Button>
          <Button size="sm" variant="outline" onClick={downloadCSV} className="h-8 gap-1 text-xs"><Download className="h-3 w-3" /> CSV</Button>
          <Button size="sm" onClick={shareWA} className="h-8 gap-1 bg-[oklch(0.65_0.16_160)] text-xs hover:bg-[oklch(0.6_0.16_160)]">
            <MessageCircle className="h-3 w-3" /> WhatsApp
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
        {result.breakdown.map((d, i) => {
          const heavy = d.billsTotal > 0;
          return (
            <div key={i} className={`rounded-xl border p-3 text-xs transition ${heavy ? "border-primary/40 bg-primary/5" : "bg-secondary/30"}`}>
              <div className="flex items-baseline justify-between">
                <span className="font-bold">{d.date.getDate()}</span>
                <span className="text-[10px] text-muted-foreground">
                  {d.date.toLocaleDateString("id-ID", { weekday: "short", month: "short" })}
                </span>
              </div>
              <p className="mt-1 text-[10px] text-muted-foreground">Harian</p>
              <p className="font-semibold text-primary">{formatIDR(d.daily)}</p>
              {d.bills.map((b) => (
                <div key={b.id} className="mt-1 flex items-center gap-1 truncate text-[10px]">
                  <span>{CATEGORIES[b.category].icon}</span>
                  <span className="truncate">{b.name}</span>
                  <span className="ml-auto font-semibold">{formatShort(b.amount)}</span>
                </div>
              ))}
              {heavy && (
                <div className="mt-1.5 border-t pt-1 text-right font-bold">{formatIDR(d.total)}</div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

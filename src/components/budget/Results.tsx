import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell } from "recharts";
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

export function Results({ result, input }: Props) {
  const report = buildReport(input, result);

  const copy = async () => {
    await navigator.clipboard.writeText(report);
    toast.success("Laporan disalin");
  };

  const shareWA = () => {
    const url = `https://wa.me/?text=${encodeURIComponent(report)}`;
    window.open(url, "_blank");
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

  const chartData = result.breakdown.map((d) => ({
    name: d.date.toLocaleDateString("id-ID", { day: "2-digit", month: "short" }),
    Total: d.total,
    Tagihan: d.billsTotal,
  }));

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

      {/* Insights */}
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

      {/* Chart */}
      <div className="rounded-2xl border bg-card p-5 shadow-[var(--shadow-soft)]">
        <div className="mb-3 flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-primary" />
          <h3 className="font-semibold">Pengeluaran Harian</h3>
        </div>
        <div className="h-[220px] w-full">
          <ResponsiveContainer>
            <BarChart data={chartData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
              <XAxis dataKey="name" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 10 }} tickFormatter={formatShort} />
              <Tooltip
                contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", fontSize: 12 }}
                formatter={(v: number) => formatIDR(v)} />
              <Bar dataKey="Total" radius={[6, 6, 0, 0]}>
                {chartData.map((d, i) => (
                  <Cell key={i} fill={d.Tagihan > 0 ? "var(--primary)" : "oklch(0.85 0.06 280)"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Calendar */}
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
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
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
                  <div className="mt-1.5 border-t pt-1 text-right font-bold">
                    {formatIDR(d.total)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

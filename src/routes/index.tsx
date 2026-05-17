import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Toaster } from "@/components/ui/sonner";
import { Button } from "@/components/ui/button";
import {
  Sparkles, Calculator, RotateCcw, History, Trash2,
  LayoutDashboard, BarChart3, CalendarRange, Menu, X,
} from "lucide-react";
import { toast } from "sonner";
import { IncomePanel } from "@/components/budget/IncomePanel";
import { BillsPanel } from "@/components/budget/BillsPanel";
import { DashboardView, ChartView, CalendarView } from "@/components/budget/Results";
import type { Bill, BudgetInput, BudgetResult, IncomeSource } from "@/lib/budget";
import { calculate, formatIDR } from "@/lib/budget";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Gibikey Studio — Anggaran Keluarga Pintar" },
      { name: "description", content: "Tool anggaran harian keluarga oleh Gibikey Studio: kategori tagihan, insight pintar, alokasi tabungan otomatis, ekspor CSV & WhatsApp." },
    ],
  }),
  component: Page,
});

const today = () => new Date().toISOString().slice(0, 10);
const plus = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

interface Saved { id: number; name: string; date: string; input: BudgetInput; }
type View = "dashboard" | "chart" | "calendar";

function Page() {
  const [incomes, setIncomes] = useState<IncomeSource[]>([{ id: crypto.randomUUID(), name: "Gaji", amount: 0 }]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [startDate, setStartDate] = useState(today());
  const [endDate, setEndDate] = useState(plus(29));
  const [savingsPct, setSavingsPct] = useState(10);
  const [result, setResult] = useState<BudgetResult | null>(null);
  const [history, setHistory] = useState<Saved[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [view, setView] = useState<View>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const h = localStorage.getItem("budget_history");
    if (h) try { setHistory(JSON.parse(h)); } catch {}
  }, []);

  const input: BudgetInput = useMemo(() => ({
    incomes, startDate, endDate, bills, savingsPct, roundTo: 10000,
  }), [incomes, startDate, endDate, bills, savingsPct]);

  // Auto-recompute kalau sudah ada hasil — agar tab Grafik/Kalender selalu sync
  useEffect(() => {
    if (result) {
      const r = calculate(input);
      setResult(r);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [input]);

  const calc = () => {
    const totalInc = incomes.reduce((s, i) => s + (i.amount || 0), 0);
    if (totalInc <= 0) return toast.error("Isi pemasukan dulu");
    if (!startDate || !endDate || new Date(endDate) < new Date(startDate))
      return toast.error("Tanggal tidak valid");
    const r = calculate(input);
    setResult(r);
    toast.success(`Anggaran dihitung · ${formatIDR(r.daily)}/hari ✨`);
  };

  const save = () => {
    if (!result) return;
    const name = prompt("Nama simulasi:", `Anggaran ${new Date().toLocaleDateString("id-ID")}`);
    if (!name) return;
    const next = [{ id: Date.now(), name, date: new Date().toLocaleString("id-ID"), input }, ...history].slice(0, 30);
    setHistory(next);
    localStorage.setItem("budget_history", JSON.stringify(next));
    toast.success("Simulasi tersimpan");
  };

  const loadSim = (s: Saved) => {
    setIncomes(s.input.incomes);
    setBills(s.input.bills);
    setStartDate(s.input.startDate);
    setEndDate(s.input.endDate);
    setSavingsPct(s.input.savingsPct);
    setResult(calculate(s.input));
    setShowHistory(false);
    toast.success(`Dimuat: ${s.name}`);
  };

  const reset = () => {
    if (!confirm("Reset semua input?")) return;
    setIncomes([{ id: crypto.randomUUID(), name: "Gaji", amount: 0 }]);
    setBills([]);
    setResult(null);
  };

  const totalIncome = incomes.reduce((s, i) => s + (i.amount || 0), 0);

  const navItems: { id: View; label: string; icon: any; desc: string }[] = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, desc: "Ringkasan & insight" },
    { id: "chart", label: "Grafik", icon: BarChart3, desc: "Visualisasi harian" },
    { id: "calendar", label: "Kalender", icon: CalendarRange, desc: "Anggaran per tanggal" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Toaster position="top-center" richColors />

      {/* Sidebar — fixed di kiri, selalu tampil saat scroll */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 transform border-r bg-card transition-transform duration-200 ease-out lg:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex h-full flex-col">
          {/* Brand */}
          <div className="border-b p-5" style={{ background: "var(--gradient-hero)" }}>
            <div className="flex items-center justify-between text-white">
              <div>
                <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2 py-0.5 text-[10px] backdrop-blur">
                  <Sparkles className="h-3 w-3" /> Gibikey Studio
                </div>
                <h1 className="text-xl font-bold tracking-tight">Gibikey Budget</h1>
                <p className="mt-0.5 text-[11px] text-white/80">Anggaran harian pintar</p>
              </div>
              <button className="rounded-md p-1 text-white/80 hover:bg-white/10 lg:hidden" onClick={() => setSidebarOpen(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Nav */}
          <nav className="flex-1 space-y-1 overflow-y-auto p-3">
            {navItems.map((it) => {
              const active = view === it.id;
              const disabled = !result && it.id !== "dashboard";
              return (
                <button
                  key={it.id}
                  disabled={disabled}
                  onClick={() => { setView(it.id); setSidebarOpen(false); }}
                  className={`group flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition disabled:cursor-not-allowed disabled:opacity-40 ${active ? "bg-[var(--gradient-primary)] text-white shadow-[var(--shadow-soft)]" : "hover:bg-secondary"}`}
                >
                  <it.icon className={`mt-0.5 h-4 w-4 shrink-0 ${active ? "" : "text-muted-foreground"}`} />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{it.label}</p>
                    <p className={`text-[10px] ${active ? "text-white/80" : "text-muted-foreground"}`}>{it.desc}</p>
                  </div>
                </button>
              );
            })}

            {result && (
              <div className="mt-4 rounded-xl border bg-secondary/40 p-3">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Jatah Harian</p>
                <p className="text-lg font-bold text-primary">{formatIDR(result.daily)}</p>
                <p className="text-[10px] text-muted-foreground">{result.days} hari · sisa {formatIDR(result.remainder)}</p>
              </div>
            )}
          </nav>

          {/* Bottom actions */}
          <div className="space-y-1 border-t p-3">
            <Button variant="ghost" size="sm" className="w-full justify-start gap-2" onClick={() => setShowHistory((v) => !v)}>
              <History className="h-4 w-4" /> Riwayat ({history.length})
            </Button>
            <Button variant="ghost" size="sm" className="w-full justify-start gap-2 text-muted-foreground" onClick={reset}>
              <RotateCcw className="h-4 w-4" /> Reset Semua
            </Button>
            <p className="px-2 pt-2 text-[10px] text-muted-foreground">
              © Gibikey Studio · Data lokal di browser
            </p>
          </div>
        </div>
      </aside>

      {/* Overlay mobile */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Main */}
      <div className="lg:pl-64">
        {/* Topbar */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b bg-background/80 px-4 py-3 backdrop-blur">
          <div className="flex items-center gap-2">
            <button className="rounded-md border p-2 lg:hidden" onClick={() => setSidebarOpen(true)}>
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <h2 className="text-base font-semibold capitalize">
                {view === "dashboard" ? "Dashboard" : view === "chart" ? "Grafik" : "Kalender Anggaran"}
              </h2>
              {totalIncome > 0 && (
                <p className="text-[11px] text-muted-foreground">Total pemasukan: {formatIDR(totalIncome)}</p>
              )}
            </div>
          </div>
          {result && (
            <Button size="sm" variant="outline" onClick={save}>💾 Simpan</Button>
          )}
        </header>

        <main className="mx-auto max-w-6xl px-4 py-5">
          {showHistory && (
            <div className="mb-5 rounded-2xl border bg-card p-5 shadow-[var(--shadow-soft)]">
              <h3 className="mb-3 font-semibold">Riwayat Simulasi</h3>
              {history.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">Belum ada simulasi tersimpan.</p>
              ) : (
                <div className="grid gap-2 md:grid-cols-2">
                  {history.map((s) => (
                    <div key={s.id} className="flex items-center justify-between rounded-xl border bg-secondary/30 p-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{s.name}</p>
                        <p className="text-[11px] text-muted-foreground">{s.date}</p>
                      </div>
                      <div className="flex gap-1">
                        <Button size="sm" variant="ghost" onClick={() => loadSim(s)}>Buka</Button>
                        <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => {
                            const next = history.filter((x) => x.id !== s.id);
                            setHistory(next);
                            localStorage.setItem("budget_history", JSON.stringify(next));
                          }}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {view === "dashboard" && (
            <div className="grid gap-5 lg:grid-cols-5">
              <div className="space-y-4 lg:col-span-2">
                <IncomePanel
                  incomes={incomes} setIncomes={setIncomes}
                  startDate={startDate} endDate={endDate}
                  setStartDate={setStartDate} setEndDate={setEndDate}
                  savingsPct={savingsPct} setSavingsPct={setSavingsPct}
                />
                <BillsPanel bills={bills} setBills={setBills} />
                <Button onClick={calc} size="lg"
                  className="w-full gap-2 bg-[var(--gradient-primary)] text-base font-bold shadow-[var(--shadow-elegant)] hover:opacity-95">
                  <Calculator className="h-5 w-5" /> Hitung Anggaran
                </Button>
              </div>
              <div className="lg:col-span-3">
                {result ? (
                  <DashboardView result={result} input={input} />
                ) : (
                  <EmptyState />
                )}
              </div>
            </div>
          )}

          {view === "chart" && result && <ChartView result={result} input={input} />}
          {view === "calendar" && result && <CalendarView result={result} input={input} />}
        </main>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="grid h-full min-h-[400px] place-items-center rounded-3xl border-2 border-dashed border-border/50 bg-card/30 p-10 text-center">
      <div>
        <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-[var(--gradient-primary)] text-white shadow-[var(--shadow-glow)]">
          <Calculator className="h-7 w-7" />
        </div>
        <h3 className="text-lg font-semibold">Siap menghitung anggaran</h3>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
          Isi pemasukan & tagihan di sebelah kiri, lalu tekan <strong>Hitung Anggaran</strong>.
          Lihat hasil di tab <strong>Grafik</strong> dan <strong>Kalender</strong>.
        </p>
      </div>
    </div>
  );
}

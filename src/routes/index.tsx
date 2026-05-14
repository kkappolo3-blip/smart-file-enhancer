import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Toaster } from "@/components/ui/sonner";
import { Button } from "@/components/ui/button";
import { Sparkles, Calculator, RotateCcw, History, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { IncomePanel } from "@/components/budget/IncomePanel";
import { BillsPanel } from "@/components/budget/BillsPanel";
import { Results } from "@/components/budget/Results";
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

function Page() {
  const [incomes, setIncomes] = useState<IncomeSource[]>([{ id: crypto.randomUUID(), name: "Gaji", amount: 0 }]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [startDate, setStartDate] = useState(today());
  const [endDate, setEndDate] = useState(plus(29));
  const [savingsPct, setSavingsPct] = useState(10);
  const [result, setResult] = useState<BudgetResult | null>(null);
  const [history, setHistory] = useState<Saved[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  // Load
  useEffect(() => {
    const tpl = localStorage.getItem("budget_bills_template");
    if (tpl) try { setBills(JSON.parse(tpl)); } catch {}
    const h = localStorage.getItem("budget_history");
    if (h) try { setHistory(JSON.parse(h)); } catch {}
  }, []);

  const input: BudgetInput = useMemo(() => ({
    incomes, startDate, endDate, bills, savingsPct, roundTo: 10000,
  }), [incomes, startDate, endDate, bills, savingsPct]);

  const calc = () => {
    const totalInc = incomes.reduce((s, i) => s + (i.amount || 0), 0);
    if (totalInc <= 0) return toast.error("Isi pemasukan dulu");
    if (!startDate || !endDate || new Date(endDate) < new Date(startDate))
      return toast.error("Tanggal tidak valid");
    setResult(calculate(input));
    toast.success("Anggaran dihitung ✨");
    setTimeout(() => document.getElementById("results")?.scrollIntoView({ behavior: "smooth" }), 100);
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

  return (
    <div className="min-h-screen bg-background">
      <Toaster position="top-center" richColors />

      {/* Hero */}
      <header className="relative overflow-hidden" style={{ background: "var(--gradient-hero)" }}>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.15),transparent_50%)]" />
        <div className="relative mx-auto max-w-7xl px-4 py-10 md:py-14">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="text-white">
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs backdrop-blur">
                <Sparkles className="h-3 w-3" /> by Gibikey Studio
              </div>
              <h1 className="text-3xl font-bold tracking-tight md:text-5xl">Gibikey Budget</h1>
              <p className="mt-2 max-w-md text-sm text-white/80 md:text-base">
                Atur anggaran keluarga harian dengan kategori, insight otomatis, dan alokasi tabungan.
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" onClick={() => setShowHistory((v) => !v)} className="gap-1.5">
                <History className="h-4 w-4" /> Riwayat ({history.length})
              </Button>
              <Button variant="secondary" size="sm" onClick={reset} className="gap-1.5">
                <RotateCcw className="h-4 w-4" /> Reset
              </Button>
            </div>
          </div>

          {totalIncome > 0 && (
            <div className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-white/10 px-4 py-2 text-white backdrop-blur">
              <span className="text-xs uppercase tracking-wider opacity-80">Total Pemasukan</span>
              <span className="text-lg font-bold">{formatIDR(totalIncome)}</span>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 md:py-8">
        {showHistory && (
          <div className="mb-6 rounded-2xl border bg-card p-5 shadow-[var(--shadow-soft)]">
            <h3 className="mb-3 font-semibold">Riwayat Simulasi</h3>
            {history.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">Belum ada simulasi tersimpan.</p>
            ) : (
              <div className="grid gap-2 md:grid-cols-2">
                {history.map((s) => (
                  <div key={s.id} className="flex items-center justify-between rounded-xl border bg-secondary/30 p-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-sm">{s.name}</p>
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

        <div className="grid gap-5 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5 lg:sticky lg:top-4 lg:self-start">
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

          <div id="results" className="lg:col-span-7">
            {result ? (
              <>
                <div className="mb-3 flex justify-end">
                  <Button size="sm" variant="outline" onClick={save}>💾 Simpan Simulasi</Button>
                </div>
                <Results result={result} input={input} />
              </>
            ) : (
              <div className="grid h-full min-h-[400px] place-items-center rounded-3xl border-2 border-dashed border-border/50 bg-card/30 p-10 text-center">
                <div>
                  <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-[var(--gradient-primary)] text-white shadow-[var(--shadow-glow)]">
                    <Calculator className="h-7 w-7" />
                  </div>
                  <h3 className="text-lg font-semibold">Siap menghitung anggaran</h3>
                  <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
                    Isi pemasukan dan tagihan di sebelah kiri, lalu tekan <strong>Hitung Anggaran</strong> untuk melihat insight, grafik, dan kalender harian.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        <footer className="mt-12 border-t pt-6 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} Gibikey Studio · Data tersimpan lokal di browser Anda
        </footer>
      </main>
    </div>
  );
}

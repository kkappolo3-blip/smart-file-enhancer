import { Plus, Trash2, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { IncomeSource } from "@/lib/budget";
import { formatIDR } from "@/lib/budget";

interface Props {
  incomes: IncomeSource[];
  setIncomes: (i: IncomeSource[]) => void;
  startDate: string;
  endDate: string;
  setStartDate: (s: string) => void;
  setEndDate: (s: string) => void;
  savingsPct: number;
  setSavingsPct: (n: number) => void;
}

export function IncomePanel({ incomes, setIncomes, startDate, endDate, setStartDate, setEndDate, savingsPct, setSavingsPct }: Props) {
  const total = incomes.reduce((s, i) => s + (i.amount || 0), 0);
  const update = (id: string, patch: Partial<IncomeSource>) =>
    setIncomes(incomes.map((i) => (i.id === id ? { ...i, ...patch } : i)));

  return (
    <div className="rounded-2xl border bg-card p-5 shadow-[var(--shadow-soft)]">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--gradient-success)] text-white shadow-[var(--shadow-soft)]">
            <Wallet className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-semibold">Pemasukan</h3>
            <p className="text-xs text-muted-foreground">Total: {formatIDR(total)}</p>
          </div>
        </div>
        <Button size="sm" variant="ghost" className="h-8 gap-1 text-xs"
          onClick={() => setIncomes([...incomes, { id: crypto.randomUUID(), name: "", amount: 0 }])}>
          <Plus className="h-3.5 w-3.5" /> Sumber
        </Button>
      </div>

      <div className="space-y-2">
        {incomes.map((inc) => (
          <div key={inc.id} className="flex gap-2">
            <Input placeholder="Sumber (Gaji, Bonus...)" value={inc.name}
              onChange={(e) => update(inc.id, { name: e.target.value })}
              className="h-10 flex-1 text-sm" />
            <Input type="number" placeholder="Rp" value={inc.amount || ""}
              onChange={(e) => update(inc.id, { amount: parseFloat(e.target.value) || 0 })}
              className="h-10 w-32 text-sm font-semibold" />
            {incomes.length > 1 && (
              <Button size="icon" variant="ghost" className="h-10 w-10 text-muted-foreground hover:text-destructive"
                onClick={() => setIncomes(incomes.filter((i) => i.id !== inc.id))}>
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs text-muted-foreground">Mulai</Label>
          <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="h-10 text-sm" />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Selesai</Label>
          <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="h-10 text-sm" />
        </div>
      </div>

      <div className="mt-4 rounded-xl bg-secondary/60 p-3">
        <div className="mb-2 flex items-center justify-between">
          <Label className="text-xs font-semibold">🏦 Alokasi Tabungan</Label>
          <span className="text-sm font-bold text-primary">{savingsPct}%</span>
        </div>
        <input type="range" min={0} max={50} step={5} value={savingsPct}
          onChange={(e) => setSavingsPct(parseInt(e.target.value))}
          className="w-full accent-[var(--primary)]" />
        <p className="mt-1 text-[10px] text-muted-foreground">Otomatis disisihkan dari (pemasukan − tagihan).</p>
      </div>
    </div>
  );
}

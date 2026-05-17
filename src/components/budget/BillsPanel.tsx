import { Plus, Trash2, Receipt, Save, FolderOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import type { Bill, BillCategory } from "@/lib/budget";
import { CATEGORIES, formatIDR } from "@/lib/budget";

interface Props {
  bills: Bill[];
  setBills: (b: Bill[]) => void;
}

export function BillsPanel({ bills, setBills }: Props) {
  const total = bills.reduce((s, b) => s + (b.amount || 0), 0);
  const update = (id: string, patch: Partial<Bill>) =>
    setBills(bills.map((b) => (b.id === id ? { ...b, ...patch } : b)));

  const saveTemplate = () => {
    const tpl = bills.filter((b) => b.name && b.amount > 0);
    if (tpl.length === 0) return toast.error("Tidak ada tagihan untuk disimpan");
    localStorage.setItem("budget_bills_template", JSON.stringify(tpl));
    toast.success(`${tpl.length} tagihan disimpan ke template`);
  };

  const loadTemplate = () => {
    const raw = localStorage.getItem("budget_bills_template");
    if (!raw) return toast.error("Belum ada template tersimpan");
    try {
      const tpl: Bill[] = JSON.parse(raw);
      if (!tpl.length) return toast.error("Template kosong");
      // beri id baru supaya tidak bentrok dengan yg sudah ada
      const fresh = tpl.map((b) => ({ ...b, id: crypto.randomUUID() }));
      setBills(fresh);
      toast.success(`${fresh.length} tagihan dimuat dari template`);
    } catch {
      toast.error("Template rusak");
    }
  };

  return (
    <div className="rounded-2xl border bg-card p-5 shadow-[var(--shadow-soft)]">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-[var(--gradient-warm)] text-white shadow-[var(--shadow-soft)]">
            <Receipt className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-semibold">Tagihan Tetap</h3>
            <p className="text-xs text-muted-foreground">Total: {formatIDR(total)}</p>
          </div>
        </div>
        <div className="flex gap-1">
          <Button size="sm" variant="ghost" className="h-8 gap-1 text-xs" onClick={loadTemplate} title="Muat template">
            <FolderOpen className="h-3.5 w-3.5" /> Muat
          </Button>
          <Button size="sm" variant="ghost" className="h-8 gap-1 text-xs" onClick={saveTemplate} title="Simpan sebagai template">
            <Save className="h-3.5 w-3.5" /> Simpan
          </Button>
          <Button size="sm" variant="ghost" className="h-8 gap-1 text-xs"
            onClick={() => setBills([...bills, { id: crypto.randomUUID(), name: "", amount: 0, day: 1, freq: 0, category: "lain" }])}>
            <Plus className="h-3.5 w-3.5" /> Tagihan
          </Button>
        </div>
      </div>

      <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
        {bills.length === 0 && (
          <p className="rounded-xl border border-dashed py-8 text-center text-xs text-muted-foreground">
            Belum ada tagihan. Klik "+ Tagihan".
          </p>
        )}
        {bills.map((b) => (
          <div key={b.id} className="rounded-xl border bg-secondary/30 p-2.5 transition hover:border-primary/30">
            <div className="flex items-center gap-1.5">
              <Select value={b.category} onValueChange={(v) => update(b.id, { category: v as BillCategory })}>
                <SelectTrigger className="h-9 w-[60px] px-2 text-base">
                  <SelectValue>{CATEGORIES[b.category].icon}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(CATEGORIES).map(([k, c]) => (
                    <SelectItem key={k} value={k}>{c.icon} {c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input placeholder="Nama tagihan" value={b.name}
                onChange={(e) => update(b.id, { name: e.target.value })}
                className="h-9 flex-1 text-sm" />
              <Button size="icon" variant="ghost" className="h-9 w-9 text-muted-foreground hover:text-destructive"
                onClick={() => setBills(bills.filter((x) => x.id !== b.id))}>
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
            <div className="mt-1.5 grid grid-cols-12 gap-1.5">
              <Input type="number" placeholder="Jumlah Rp" value={b.amount || ""}
                onChange={(e) => update(b.id, { amount: parseFloat(e.target.value) || 0 })}
                className="col-span-6 h-9 text-sm font-semibold" />
              <Input type="number" min={1} max={31} placeholder="Tgl" value={b.day || ""}
                onChange={(e) => update(b.id, { day: parseInt(e.target.value) || 1 })}
                className="col-span-3 h-9 text-sm" title="Tanggal jatuh tempo" />
              <Input type="number" min={0} placeholder="Ulang" value={b.freq || ""}
                onChange={(e) => update(b.id, { freq: parseInt(e.target.value) || 0 })}
                className="col-span-3 h-9 text-sm" title="Ulang tiap X hari (0 = sekali)" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

import * as React from 'react';
import { Download, Calendar as CalIcon } from '@/lib/lucide-react';
import { Button } from '@/components/ui/button';
import { getOperations, getTypeBalanceFromAccounting } from '@/lib/storage';
import { generateFluxTresorerieWithCashTrackingPDF, downloadPDF } from '@/lib/pdf';
import { useToast } from '@/hooks/use-toast';

export default function JournalDesFlux() {
  const [operations, setOperations] = React.useState<any[]>([]);
  const [rangeStart, setRangeStart] = React.useState('');
  const [rangeEnd, setRangeEnd] = React.useState('');
  const { toast } = useToast();

  React.useEffect(() => {
    const load = async () => {
      try {
        const ops = await getOperations();
        // Trier en ordre croissant (ancien -> récent) pour que le premier soit en haut
        ops.sort((a: any, b: any) => new Date(a.created_at || a.operation_date || '').getTime() - new Date(b.created_at || b.operation_date || '').getTime());
        setOperations(ops);
      } catch (err) {
        console.error('load journal failed', err);
      }
    };
    load();

    const handler = () => load();
    try { window.addEventListener('ledger-updated', handler); } catch {}
    return () => { try { window.removeEventListener('ledger-updated', handler); } catch {} };
  }, []);

  const decodeHtmlEntities = (input: any) => {
    if (input == null) return '';
    try {
      const s = String(input);
      return s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/[\u0000-\u001F\u007F-\u009F]/g, '').trim();
    } catch (e) { return String(input); }
  };

  const totals = {
    totalOps: operations.length,
    totalFees: operations.reduce((s, o) => s + ((o as any).fees || 0), 0),
    totalCom: operations.reduce((s, o) => s + ((o as any).commission || 0), 0),
  };

  const handleExport = async () => {
    try {
      const cashBalance = await getTypeBalanceFromAccounting('zelle');
      const digitalBalance = await getTypeBalanceFromAccounting('moncash');
      const doc = generateFluxTresorerieWithCashTrackingPDF(operations, cashBalance.cash_balance, digitalBalance.digital_balance, rangeStart || '', rangeEnd || '');
      downloadPDF(doc, `journal-flux.pdf`);
      toast({ title: 'Rapport exporté' });
    } catch (err) {
      console.error(err);
      toast({ title: 'Erreur', description: 'Impossible d\'exporter le rapport', variant: 'destructive' });
    }
  };

  return (
    <div className="min-h-screen bg-[#0a192f] p-8 text-white">
      <div className="max-w-6xl mx-auto">
        <header className="flex items-center justify-between mb-6 border-b-2 border-[#D4AF37] pb-4">
          <div className="flex items-center gap-3">
            <Button className="bg-[#D4AF37] text-[#0a192f]" onClick={() => window.history.back()}>Retour</Button>
            <div>
              <h1 className="text-4xl font-serif italic text-[#D4AF37]">ScarWrite</h1>
              <h2 className="text-2xl font-bold text-white">Journal des Flux</h2>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-[#112240] px-3 py-2 rounded-lg border border-[#D4AF37]/30">
              <CalIcon className="text-[#D4AF37]" />
              <input type="month" className="bg-transparent outline-none" />
            </div>
            <Button className="bg-[#D4AF37] text-[#0a192f]" onClick={handleExport}><Download className="mr-2" />TÉLÉCHARGER RAPPORT</Button>
          </div>
        </header>

        <div className="bg-[#112240] rounded-xl overflow-hidden border border-white/10 shadow-2xl mb-8">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-white/50 text-xs uppercase tracking-widest">
                <th className="p-4">N°</th>
                <th className="p-4">Type</th>
                <th className="p-4">Service</th>
                <th className="p-4">Expéditeur / Bénéficiaire</th>
                <th className="p-4">Montant</th>
                <th className="p-4">Cash Avant</th>
                <th className="p-4">Cash Après</th>
              </tr>
            </thead>
            <tbody>
              {operations.map((op, idx) => (
                <tr key={op.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                  <td className="p-4">{op.operation_number || idx + 1}</td>
                  <td className="p-4">{op.operation_type}</td>
                  <td className="p-4">{decodeHtmlEntities(op.custom_service_name || op.service_name)}</td>
                  <td className="p-4">{(decodeHtmlEntities(op.sender_name) || '-') } / {(decodeHtmlEntities(op.receiver_name) || '-')}</td>
                  <td className="p-4">{(Number(op.amount_gourdes ?? op.amount_gdes ?? op.amount ?? 0)).toLocaleString('fr-FR')}</td>
                  <td className="p-4">{(Number(op.cash_before ?? 0)).toLocaleString('fr-FR')}</td>
                  <td className="p-4">{(Number(op.cash_after ?? 0)).toLocaleString('fr-FR')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="max-w-4xl mx-auto border-4 border-double border-[#D4AF37] p-6 rounded-2xl">
          <h3 className="text-2xl font-bold mb-4">Résumé des flux</h3>
          <ul className="space-y-2">
            <li>• TOTAL OPÉRATIONS : <strong className="text-[#D4AF37]">{totals.totalOps}</strong></li>
            <li>• TOTAL FRAIS : <strong className="text-[#D4AF37]">{totals.totalFees.toFixed(2)}</strong></li>
            <li>• TOTAL COMMISSIONS : <strong className="text-[#D4AF37]">{totals.totalCom.toFixed(2)}</strong></li>
          </ul>
        </div>
      </div>
    </div>
  );
}

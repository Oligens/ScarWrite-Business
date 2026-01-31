import { useEffect, useState } from 'react';
import type { ThirdParty, Sale } from '@/lib/database';
import { AppLayout } from '@/components/layout/AppLayout';
import { getThirdParties, getSales, getSettings, addOrUpdateThirdParty, createAccountingTransaction, deleteThirdParty, parseDecimalInput, type TransferType, processAccountingTransaction } from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import PaymentSelector, { type SelectedPayment } from '@/components/PaymentSelector';
import { useToast } from '@/hooks/use-toast';

interface ClientRow {
  id: string;
  name: string;
  balance: number;
  last_sale_date: string;
  last_product: string;
  status: string;
}

export default function Clients() {
  const { toast } = useToast();
  const [clients, setClients] = useState<ClientRow[]>([]);
  const [showRecouvrementDialog, setShowRecouvrementDialog] = useState(false);
  const [recouvrementData, setRecouvrementData] = useState<{ client: ClientRow | null; amount: number; product: string; date: string }>({ client: null, amount: 0, product: '', date: new Date().toISOString().slice(0,10) });
  const [selectedPayment, setSelectedPayment] = useState<SelectedPayment>({ accountCode: '5311' });
  const settings = getSettings();

  useEffect(() => {
    const load = async () => {
      const all = await getThirdParties('client');
      // filter clients with positive balance (they owe us money)
      const debtors = all.filter(c => (c.balance || 0) > 0);

      // For each debtor, find last sale
      const enriched = await Promise.all(debtors.map(async (d: ThirdParty) => {
        // naive: search sales for client name
        const sales = (await getSales()).filter((s: Sale) => s.client_name && s.client_name.toLowerCase() === d.name.toLowerCase());
        const last = sales.sort((a,b) => new Date(b.sale_date).getTime() - new Date(a.sale_date).getTime())[0];
        return {
          id: d.id,
          name: d.name,
          balance: d.balance,
          last_sale_date: last?.sale_date || '-',
          last_product: last?.product_name || '-',
          status: d.balance > 0 ? (d.balance === 0 ? 'Payé' : 'Non payé') : 'Payé',
        };
      }));
      setClients(enriched);
    };
    load();
    window.addEventListener('ledger-updated', load);
    return () => window.removeEventListener('ledger-updated', load);
  }, []);

  const handleRecouvrement = async (client: ClientRow) => {
    setRecouvrementData({ client, amount: 0, product: '', date: new Date().toISOString().slice(0,10) });
    setSelectedPayment({ accountCode: '5311' });
    setShowRecouvrementDialog(true);
  };

  const confirmRecouvrement = async () => {
    const { client, amount, product, date } = recouvrementData;
    if (!client || amount <= 0) {
      toast({ title: 'Montant invalide', variant: 'destructive' });
      return;
    }

    try {
      // Reduce client balance by paid amount
      const updated = await addOrUpdateThirdParty(client.name, 'client', -amount);

      // Record accounting entries
      const accountName = selectedPayment.accountCode === '5311' ? 'Caisse Centrale' : selectedPayment.accountCode === '512' ? 'Banque' : 'Argent Numérique';
      await createAccountingTransaction([
        { journal_date: date, transaction_type: 'recouvrement', account_code: selectedPayment.accountCode, account_name: accountName, debit: amount, credit: 0, description: `Recouvrement ${product} - ${client.name}` },
        { journal_date: date, transaction_type: 'recouvrement', account_code: '4110', account_name: 'Clients', debit: 0, credit: amount, description: `Recouvrement ${product} - ${client.name}` },
      ]);

      // Process treasury balance update (IN for recouvrement)
      const treasuryResult = await processAccountingTransaction({
        amount: amount,
        accountCode: selectedPayment.accountCode,
        serviceName: selectedPayment.serviceName as TransferType | undefined,
        direction: 'IN'
      });

      if (!treasuryResult.success) {
        toast({ title: 'Avertissement trésorerie', description: treasuryResult.warning, variant: 'destructive' });
      }

      if ((updated.balance || 0) <= 0) {
        await deleteThirdParty(updated.id);
        toast({ title: `Client supprimé (solde soldé): ${client.name}` });
      } else {
        toast({ title: `Recouvrement enregistré: ${amount.toFixed(2)} ${settings.currency_symbol}` });
      }

      // Refresh list
      const all = await getThirdParties('client');
      const debtors = all.filter(c => (c.balance || 0) > 0);
      const enriched = await Promise.all(debtors.map(async (d: ThirdParty) => {
        const sales = (await getSales()).filter((s: Sale) => s.client_name && s.client_name.toLowerCase() === d.name.toLowerCase());
        const last = sales.sort((a,b) => new Date(b.sale_date).getTime() - new Date(a.sale_date).getTime())[0];
        return { id: d.id, name: d.name, balance: d.balance, last_sale_date: last?.sale_date || '-', last_product: last?.product_name || '-', status: d.balance > 0 ? (d.balance === 0 ? 'Payé' : 'Non payé') : 'Payé' };
      }));
      setClients(enriched);
      setShowRecouvrementDialog(false);
    } catch (err) {
      console.error(err);
      toast({ title: 'Erreur recouvrement', variant: 'destructive' });
    }
  };

  return (
    <AppLayout title="Clients">
      <div className="space-y-6 max-w-4xl">
        <div className="card-premium p-6 flex items-center justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-card-foreground">Gestion des Clients</h1>
            <p className="text-sm text-muted-foreground mt-2">Suivi des dettes et gestion des ventes à crédit</p>
          </div>
          <div>
            <Button onClick={() => window.location.reload()}>Rafraîchir</Button>
          </div>
        </div>

        <div className="card-premium p-6">
          <table className="w-full">
            <thead>
              <tr>
                <th className="text-left text-black font-bold">Nom du Client</th>
                <th className="text-left text-black font-bold">Date de l'achat</th>
                <th className="text-left text-black font-bold">Produit</th>
                <th className="text-right text-black font-bold">Montant dû</th>
                <th className="text-left text-black font-bold">Statut</th>
                <th className="text-left text-black font-bold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {clients.map(c => (
                <tr key={c.id}>
                  <td className="text-black">{c.name}</td>
                  <td className="text-black">{c.last_sale_date}</td>
                  <td className="text-black">{c.last_product}</td>
                  <td className="text-right text-black font-bold">{Number(c.balance).toFixed(2)} {settings.currency_symbol}</td>
                  <td className="text-black">{c.status}</td>
                  <td>
                    <Button onClick={() => handleRecouvrement(c)}>Recouvrement</Button>
                  </td>
                </tr>
              ))}
              {clients.length === 0 && (
                <tr><td colSpan={6} className="text-center py-6 text-muted-foreground">Aucun client débiteur</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Recouvrement Dialog */}
        <Dialog open={showRecouvrementDialog} onOpenChange={setShowRecouvrementDialog}>
          <DialogContent className="max-w-md">
            <DialogTitle className="text-xl font-bold">Recouvrement - {recouvrementData.client?.name}</DialogTitle>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-black mb-2">Produit</label>
                <input
                  type="text"
                  value={recouvrementData.product}
                  onChange={(e) => setRecouvrementData({ ...recouvrementData, product: e.target.value })}
                  placeholder="Nom du produit (optionnel)"
                  className="w-full p-2 border rounded text-black"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-black mb-2">Montant payé</label>
                <input
                  type="number"
                  step="0.01"
                  value={recouvrementData.amount}
                  onChange={(e) => setRecouvrementData({ ...recouvrementData, amount: parseDecimalInput(e.target.value) })}
                  placeholder="0.00"
                  className="w-full p-2 border rounded text-black"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-black mb-2">Date</label>
                <input
                  type="date"
                  value={recouvrementData.date}
                  onChange={(e) => setRecouvrementData({ ...recouvrementData, date: e.target.value })}
                  className="w-full p-2 border rounded text-black"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-black mb-2">💳 Compte de réception (Où l'argent rentre)</label>
                <PaymentSelector value={selectedPayment} onChange={setSelectedPayment} />
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setShowRecouvrementDialog(false)}>Annuler</Button>
                <Button onClick={confirmRecouvrement} className="bg-emerald-600 text-white">✓ Confirmer</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}

import { useState, useEffect } from 'react';
import { getAllTransferAccounts, updateTransferAccount } from '@/utils/transferAccountManager';
import type { TransferAccount } from '@/lib/database';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';

const CURRENCIES = ['HTG', 'USD', 'EUR', 'CAD', 'MXN', 'COP', 'JMD', 'DOP'];

const SERVICES = [
  { id: 'zelle', name: 'Zelle', icon: '💜' },
  { id: 'moncash', name: 'MonCash', icon: '🟠' },
  { id: 'natcash', name: 'NatCash', icon: '🟢' },
  { id: 'cam_transfert', name: 'Cam Transfert', icon: '⚫' },
  { id: 'western_union', name: 'Western Union', icon: '🟡' },
  { id: 'moneygram', name: 'MoneyGram', icon: '🔴' },
  { id: 'autre', name: 'Autre', icon: '⚪' },
];

export function MobileMoneyInitialConfig() {
  const { toast } = useToast();
  const [accounts, setAccounts] = useState<TransferAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<Record<string, any>>({});

  useEffect(() => {
    const loadAccounts = async () => {
      try {
        const data = await getAllTransferAccounts();
        setAccounts(data.sort((a, b) => SERVICES.findIndex(s => s.id === a.service_id) - SERVICES.findIndex(s => s.id === b.service_id)));
        setLoading(false);
      } catch (error) {
        console.error('Erreur chargement comptes:', error);
        setLoading(false);
      }
    };
    loadAccounts();
  }, []);

  const handleEdit = (account: TransferAccount) => {
    setEditingId(account.id);
    setEditValues({
      [account.id]: {
        balance_digital: account.balance_digital,
        balance_cash: account.balance_cash,
        currency: account.currency,
      },
    });
  };

  const handleCancel = () => {
    setEditingId(null);
    setEditValues({});
  };

  const handleSave = async (accountId: string) => {
    try {
      const account = accounts.find(a => a.id === accountId);
      if (!account) return;

      const values = editValues[accountId];
      await updateTransferAccount(accountId, {
        balance_digital: Number(values.balance_digital || 0),
        balance_cash: Number(values.balance_cash || 0),
        currency: values.currency || 'HTG',
      });

      // Refresh list
      const updated = await getAllTransferAccounts();
      setAccounts(updated.sort((a, b) => SERVICES.findIndex(s => s.id === a.service_id) - SERVICES.findIndex(s => s.id === b.service_id)));
      setEditingId(null);
      setEditValues({});
      toast({ title: 'Solde mis à jour' });
    } catch (error) {
      console.error('Erreur sauvegarde:', error);
      toast({ title: 'Erreur', description: 'Impossible de sauvegarder', variant: 'destructive' });
    }
  };

  const calculateTotals = () => {
    const totalDigital = accounts.reduce((sum, a) => sum + (a.balance_digital || 0), 0);
    const totalCash = accounts.reduce((sum, a) => sum + (a.balance_cash || 0), 0);
    return { totalDigital, totalCash };
  };

  const { totalDigital, totalCash } = calculateTotals();
  const totalMobileBalance = totalDigital + totalCash;

  if (loading) {
    return <div className="text-center text-gray-600">Chargement...</div>;
  }

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 space-y-4">
      <h3 className="text-lg font-bold text-black border-b pb-2">💳 Configuration des Services de Transfert (517)</h3>
      
      <div className="text-sm text-gray-600 mb-4">
        <p>Configurez le solde initial pour chaque service de transfert.</p>
        <p className="text-[11px] text-blue-600 mt-1">✓ Chaque service a son propre solde NUMÉRIQUE et CASH</p>
        <p className="text-[11px] text-blue-600">✓ Le solde NUMÉRIQUE sera utilisé pour les opérations</p>
      </div>

      {/* Table des services */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="bg-gray-100 border-b-2 border-gray-300">
              <th className="p-2 text-left text-black font-bold">Service</th>
              <th className="p-2 text-right text-black font-bold">Solde Numérique</th>
              <th className="p-2 text-right text-black font-bold">Solde Cash</th>
              <th className="p-2 text-center text-black font-bold">Devise</th>
              <th className="p-2 text-center text-black font-bold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {accounts.map((account, idx) => {
              const service = SERVICES.find(s => s.id === account.service_id);
              const isEditing = editingId === account.id;
              const editVal = editValues[account.id];

              return (
                <tr key={account.id} className={`border-b border-gray-200 ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'} hover:bg-gray-100 transition`}>
                  <td className="p-3 text-black font-medium">
                    <span className="text-lg mr-2">{service?.icon}</span>
                    {service?.name}
                  </td>
                  <td className="p-3 text-right">
                    {isEditing ? (
                      <Input
                        type="number"
                        value={editVal?.balance_digital || 0}
                        onChange={(e) => setEditValues({
                          ...editValues,
                          [account.id]: { ...editVal, balance_digital: e.target.value }
                        })}
                        className="w-full text-right bg-blue-50 border-blue-300"
                        step="0.01"
                      />
                    ) : (
                      <span className="text-black font-semibold">{account.balance_digital?.toFixed(2) || '0.00'}</span>
                    )}
                  </td>
                  <td className="p-3 text-right">
                    {isEditing ? (
                      <Input
                        type="number"
                        value={editVal?.balance_cash || 0}
                        onChange={(e) => setEditValues({
                          ...editValues,
                          [account.id]: { ...editVal, balance_cash: e.target.value }
                        })}
                        className="w-full text-right bg-blue-50 border-blue-300"
                        step="0.01"
                      />
                    ) : (
                      <span className="text-gray-700">{account.balance_cash?.toFixed(2) || '0.00'}</span>
                    )}
                  </td>
                  <td className="p-3 text-center">
                    {isEditing ? (
                      <Select value={editVal?.currency || 'HTG'} onValueChange={(value) => setEditValues({
                        ...editValues,
                        [account.id]: { ...editVal, currency: value }
                      })}>
                        <SelectTrigger className="bg-blue-50 border-blue-300">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {CURRENCIES.map(curr => (
                            <SelectItem key={curr} value={curr}>{curr}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <span className="text-black font-semibold">{account.currency || 'HTG'}</span>
                    )}
                  </td>
                  <td className="p-3 text-center space-x-2">
                    {isEditing ? (
                      <>
                        <button
                          onClick={() => handleSave(account.id)}
                          className="px-3 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-700 transition"
                        >
                          Valider
                        </button>
                        <button
                          onClick={handleCancel}
                          className="px-3 py-1 bg-gray-400 text-white text-xs rounded hover:bg-gray-500 transition"
                        >
                          Annuler
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => handleEdit(account)}
                        className="px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700 transition"
                      >
                        Modifier
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Totaux */}
      <div className="mt-6 p-4 bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg border-2 border-blue-200">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-xs text-gray-600 uppercase font-semibold">Total Numérique</p>
            <p className="text-2xl font-bold text-blue-700">{totalDigital.toFixed(2)}</p>
          </div>
          <div>
            <p className="text-xs text-gray-600 uppercase font-semibold">Total Cash</p>
            <p className="text-2xl font-bold text-orange-700">{totalCash.toFixed(2)}</p>
          </div>
          <div>
            <p className="text-xs text-gray-600 uppercase font-semibold">Total 517</p>
            <p className="text-2xl font-bold text-green-700">{totalMobileBalance.toFixed(2)}</p>
          </div>
        </div>
      </div>

      <div className="text-xs text-gray-500 italic p-3 bg-gray-50 rounded border border-gray-200">
        <strong>📌 Important:</strong> Assurez-vous que le Total 517 (numérique + cash) correspond au "Solde Mobile Money Initial (517)" saisie ci-dessus dans la section Disponibilités Initiales.
      </div>
    </div>
  );
}

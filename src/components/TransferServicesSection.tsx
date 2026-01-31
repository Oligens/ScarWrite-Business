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

interface TransferServicesSectionProps {
  readOnly?: boolean;
}

export function TransferServicesSection({ readOnly = false }: TransferServicesSectionProps) {
  const { toast } = useToast();
  
  const [accounts, setAccounts] = useState<TransferAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<Record<string, any>>({});

  // Charger les comptes de transfert
  useEffect(() => {
    const loadData = async () => {
      try {
        const data = await getAllTransferAccounts();
        setAccounts(data.sort((a, b) => SERVICES.findIndex(s => s.id === a.service_id) - SERVICES.findIndex(s => s.id === b.service_id)));
        setLoading(false);
      } catch (error) {
        console.error('Erreur chargement services:', error);
        setLoading(false);
      }
    };
    loadData();

    // Écouter les mises à jour
    const handleUpdate = () => loadData();
    window.addEventListener('transfer-accounts-updated', handleUpdate);
    return () => window.removeEventListener('transfer-accounts-updated', handleUpdate);
  }, []);

  const handleEditService = (account: TransferAccount) => {
    if (readOnly) return;
    setEditingId(account.id);
    setEditValues({
      [account.id]: {
        balance_digital: account.balance_digital,
        balance_cash: account.balance_cash,
        currency: account.currency,
      },
    });
  };

  const handleSaveService = async (accountId: string) => {
    const editVal = editValues[accountId];
    try {
      await updateTransferAccount(accountId, {
        balance_digital: Number(editVal.balance_digital || 0),
        balance_cash: Number(editVal.balance_cash || 0),
        currency: editVal.currency || 'HTG',
      });
      
      const updated = accounts.map(a => 
        a.id === accountId 
          ? { ...a, ...editVal }
          : a
      ).sort((a, b) => SERVICES.findIndex(s => s.id === a.service_id) - SERVICES.findIndex(s => s.id === b.service_id));
      
      setAccounts(updated);
      setEditingId(null);
      setEditValues({});
      toast({ title: 'Service mis à jour avec succès' });
      
      // Notifier les autres composants
      window.dispatchEvent(new Event('transfer-accounts-updated'));
    } catch (error) {
      console.error('Erreur mise à jour service:', error);
      toast({ title: 'Erreur', description: 'Impossible de sauvegarder le service', variant: 'destructive' });
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditValues({});
  };

  if (loading) {
    return <div className="text-center text-gray-600">Chargement des services...</div>;
  }

  // Calculs des totaux
  const totalDigital = accounts.reduce((sum, a) => sum + (Number(a.balance_digital || 0)), 0);
  const totalCash = accounts.reduce((sum, a) => sum + (Number(a.balance_cash || 0)), 0);
  const totalAll = totalDigital + totalCash;

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 space-y-4">
      <h3 className="text-lg font-bold text-black border-b pb-3">
        💳 Configuration des Services de Transfert (517)
      </h3>

      <p className="text-sm text-gray-600">
        ✓ Chaque service a son propre solde NUMÉRIQUE (utilisable) et CASH (réserve)
      </p>

      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="bg-gray-100 border-b-2 border-gray-300">
              <th className="p-2 text-left text-black font-bold">Service</th>
              <th className="p-2 text-right text-black font-bold">Solde Numérique</th>
              <th className="p-2 text-right text-black font-bold">Solde Cash</th>
              <th className="p-2 text-center text-black font-bold">Devise</th>
              {!readOnly && <th className="p-2 text-center text-black font-bold">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {accounts.map((account, idx) => {
              const service = SERVICES.find((s) => s.id === account.service_id);
              const isEditing = editingId === account.id;
              const editVal = editValues[account.id];

              return (
                <tr
                  key={account.id}
                  className={`border-b border-gray-200 ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'} hover:bg-blue-50 transition`}
                >
                  <td className="p-3 text-black font-medium">
                    <span className="text-lg mr-2">{service?.icon}</span>
                    {service?.name}
                  </td>
                  <td className="p-3 text-right">
                    {isEditing ? (
                      <Input
                        type="number"
                        value={editVal?.balance_digital || 0}
                        onChange={(e) =>
                          setEditValues({
                            ...editValues,
                            [account.id]: { ...editVal, balance_digital: e.target.value },
                          })
                        }
                        className="w-full text-right bg-blue-50 border-blue-300"
                        step="0.01"
                      />
                    ) : (
                      <span className="text-black font-semibold">
                        {account.balance_digital?.toLocaleString('fr-FR', { maximumFractionDigits: 2 }) || '0.00'}
                      </span>
                    )}
                  </td>
                  <td className="p-3 text-right">
                    {isEditing ? (
                      <Input
                        type="number"
                        value={editVal?.balance_cash || 0}
                        onChange={(e) =>
                          setEditValues({
                            ...editValues,
                            [account.id]: { ...editVal, balance_cash: e.target.value },
                          })
                        }
                        className="w-full text-right bg-blue-50 border-blue-300"
                        step="0.01"
                      />
                    ) : (
                      <span className="text-gray-700">
                        {account.balance_cash?.toLocaleString('fr-FR', { maximumFractionDigits: 2 }) || '0.00'}
                      </span>
                    )}
                  </td>
                  <td className="p-3 text-center">
                    {isEditing ? (
                      <Select
                        value={editVal?.currency || 'HTG'}
                        onValueChange={(value) =>
                          setEditValues({
                            ...editValues,
                            [account.id]: { ...editVal, currency: value },
                          })
                        }
                      >
                        <SelectTrigger className="bg-blue-50 border-blue-300">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {CURRENCIES.map((curr) => (
                            <SelectItem key={curr} value={curr}>
                              {curr}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <span className="text-black font-semibold">{account.currency || 'HTG'}</span>
                    )}
                  </td>
                  {!readOnly && (
                    <td className="p-3 text-center space-x-2">
                      {isEditing ? (
                        <>
                          <button
                            onClick={() => handleSaveService(account.id)}
                            className="px-3 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-700 transition"
                          >
                            Valider
                          </button>
                          <button
                            onClick={handleCancelEdit}
                            className="px-3 py-1 bg-gray-400 text-white text-xs rounded hover:bg-gray-500 transition"
                          >
                            Annuler
                          </button>
                        </>
                      ) : (
                        <button
                          onClick={() => handleEditService(account)}
                          className="px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700 transition"
                        >
                          Modifier
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-6 p-4 bg-gradient-to-r from-emerald-50 to-emerald-100 rounded-lg border-2 border-emerald-200">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-xs text-gray-600 uppercase font-semibold">Total Numérique (517)</p>
            <p className="text-2xl font-bold text-emerald-700">
              {totalDigital.toLocaleString('fr-FR', { maximumFractionDigits: 2 })}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-600 uppercase font-semibold">Total Cash</p>
            <p className="text-2xl font-bold text-emerald-700">
              {totalCash.toLocaleString('fr-FR', { maximumFractionDigits: 2 })}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-600 uppercase font-semibold">Total 517</p>
            <p className="text-2xl font-bold text-emerald-700">
              {totalAll.toLocaleString('fr-FR', { maximumFractionDigits: 2 })}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

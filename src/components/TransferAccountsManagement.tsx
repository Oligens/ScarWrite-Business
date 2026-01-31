import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { TransferAccount, getAllTransferAccounts, updateTransferAccount } from "@/utils/transferAccountManager";
import { useFinance } from "@/context/FinanceContext";

const SERVICES = [
  { id: 'zelle', name: 'Zelle', icon: '💜' },
  { id: 'moncash', name: 'MonCash', icon: '🟠' },
  { id: 'natcash', name: 'NatCash', icon: '🟢' },
  { id: 'cam_transfert', name: 'Cam Transfert', icon: '⚫' },
  { id: 'western_union', name: 'Western Union', icon: '🟡' },
  { id: 'moneygram', name: 'MoneyGram', icon: '🔴' },
  { id: 'autre', name: 'Autre', icon: '⚪' },
];

const CURRENCIES = ['HTG', 'USD', 'EUR', 'CAD', 'GBP'];

interface TransferAccountsManagementProps {
  onBalanceChange?: () => void;
  refreshKey?: number;
}

export function TransferAccountsManagement({ onBalanceChange, refreshKey }: TransferAccountsManagementProps) {
  const { toast } = useToast();
  const { transferAccounts } = useFinance();
  const [accounts, setAccounts] = useState<TransferAccount[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<{ [key: string]: Partial<TransferAccount> }>({});
  const [loading, setLoading] = useState(false);

  // Load accounts from context
  useEffect(() => {
    const loadAccounts = async () => {
      try {
        setLoading(true);
        const data = await getAllTransferAccounts();
        setAccounts(data.sort((a, b) => SERVICES.findIndex(s => s.id === a.service_id) - SERVICES.findIndex(s => s.id === b.service_id)));
      } catch (error) {
        console.error('Error loading transfer accounts:', error);
        toast({ title: 'Erreur', description: 'Impossible de charger les comptes de transfert', variant: 'destructive' });
      } finally {
        setLoading(false);
      }
    };
    loadAccounts();
  }, [refreshKey, toast]);

  const handleEditService = (account: TransferAccount) => {
    setEditingId(account.id);
    setEditValues({
      [account.id]: { ...account },
    });
  };

  const handleSaveService = async (accountId: string) => {
    try {
      setLoading(true);
      const editVal = editValues[accountId];
      if (!editVal) return;

      const updated = await updateTransferAccount(accountId, {
        balance_digital: Number(editVal.balance_digital || 0),
        balance_cash: Number(editVal.balance_cash || 0),
        currency: editVal.currency || 'HTG',
      });

      setAccounts(updated.sort((a, b) => SERVICES.findIndex(s => s.id === a.service_id) - SERVICES.findIndex(s => s.id === b.service_id)));
      setEditingId(null);
      setEditValues({});
      toast({ title: 'Service mis à jour' });
      onBalanceChange?.();
    } catch (error) {
      console.error('Error saving service:', error);
      toast({ title: 'Erreur', description: 'Impossible de sauvegarder le service', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditValues({});
  };

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 space-y-4">
      <h3 className="text-lg font-bold text-black border-b pb-3">💳 Configuration des Services de Transfert (517)</h3>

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
              <th className="p-2 text-center text-black font-bold">Actions</th>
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
                            [account.id]: { ...editVal, balance_digital: Number(e.target.value) },
                          })
                        }
                        className="w-full text-right bg-blue-50 border-blue-300"
                        step="0.01"
                      />
                    ) : (
                      <span className="text-black font-semibold">
                        {Number(account.balance_digital || 0).toLocaleString('fr-FR', { maximumFractionDigits: 2 })}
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
                            [account.id]: { ...editVal, balance_cash: Number(e.target.value) },
                          })
                        }
                        className="w-full text-right bg-blue-50 border-blue-300"
                        step="0.01"
                      />
                    ) : (
                      <span className="text-gray-700">
                        {Number(account.balance_cash || 0).toLocaleString('fr-FR', { maximumFractionDigits: 2 })}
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
                  <td className="p-3 text-center space-x-2">
                    {isEditing ? (
                      <>
                        <button
                          onClick={() => handleSaveService(account.id)}
                          className="px-3 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-700 transition disabled:opacity-50"
                          disabled={loading}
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
              {accounts.reduce((sum, a) => sum + (Number(a.balance_digital || 0)), 0).toLocaleString('fr-FR', { maximumFractionDigits: 2 })}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-600 uppercase font-semibold">Total Cash (517)</p>
            <p className="text-2xl font-bold text-amber-700">
              {accounts.reduce((sum, a) => sum + (Number(a.balance_cash || 0)), 0).toLocaleString('fr-FR', { maximumFractionDigits: 2 })}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-600 uppercase font-semibold">Total 517</p>
            <p className="text-2xl font-bold text-blue-700">
              {accounts.reduce((sum, a) => sum + (Number(a.balance_digital || 0)) + (Number(a.balance_cash || 0)), 0).toLocaleString('fr-FR', { maximumFractionDigits: 2 })}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

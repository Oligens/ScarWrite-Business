import React, { useState, useEffect } from 'react';
import { useFinance } from '@/context/FinanceContext';
import { updateTransferAccount } from '@/utils/transferAccountManager';
import type { TransferAccount } from '@/lib/database';

export function TransferAccountsConfig() {
  const { transferAccounts, updateTransferAccounts } = useFinance();
  const [localAccounts, setLocalAccounts] = useState<TransferAccount[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  useEffect(() => {
    setLocalAccounts(transferAccounts);
  }, [transferAccounts]);

  const handleBalanceChange = (id: string, field: 'balance_digital' | 'balance_cash', value: number) => {
    setLocalAccounts(prev =>
      prev.map(acc => acc.id === id ? { ...acc, [field]: value } : acc)
    );
  };

  const handleCurrencyChange = (id: string, currency: string) => {
    setLocalAccounts(prev =>
      prev.map(acc => acc.id === id ? { ...acc, currency } : acc)
    );
  };

  const handleSave = async () => {
    try {
      for (const account of localAccounts) {
        await updateTransferAccount(account.id, {
          balance_digital: account.balance_digital,
          balance_cash: account.balance_cash,
          currency: account.currency,
        });
      }
      await updateTransferAccounts();
      setSaveMessage('✅ Comptes Mobile Money sauvegardés avec succès!');
      setTimeout(() => setSaveMessage(''), 3000);
    } catch (err) {
      setSaveMessage('❌ Erreur lors de la sauvegarde');
      console.error(err);
    }
  };

  const getTotalDigitalBalance = () =>
    localAccounts.reduce((sum, acc) => sum + acc.balance_digital, 0);

  const getTotalCashBalance = () =>
    localAccounts.reduce((sum, acc) => sum + acc.balance_cash, 0);

  return (
    <div className="p-6 bg-white rounded-lg border border-gray-200">
      <h3 className="text-lg font-bold mb-4 text-gray-800">
        💳 Solde Mobile Money Initial (517)
      </h3>

      {saveMessage && (
        <div className={`mb-4 p-3 rounded text-sm font-semibold ${
          saveMessage.includes('✅') 
            ? 'bg-green-100 text-green-800' 
            : 'bg-red-100 text-red-800'
        }`}>
          {saveMessage}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="px-4 py-2 text-left font-semibold text-gray-700">Service</th>
              <th className="px-4 py-2 text-right font-semibold text-gray-700">Solde Numérique 📱</th>
              <th className="px-4 py-2 text-right font-semibold text-gray-700">Solde Cash 💵</th>
              <th className="px-4 py-2 text-center font-semibold text-gray-700">Devise</th>
            </tr>
          </thead>
          <tbody>
            {localAccounts.map((account) => (
              <tr key={account.id} className="border-b border-gray-100 hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-800">{account.service_name}</td>
                <td className="px-4 py-3 text-right">
                  <input
                    type="number"
                    value={account.balance_digital}
                    onChange={(e) =>
                      handleBalanceChange(account.id, 'balance_digital', parseFloat(e.target.value) || 0)
                    }
                    disabled={!isEditing}
                    className={`w-24 px-2 py-1 text-right border rounded ${
                      isEditing
                        ? 'border-blue-400 bg-blue-50'
                        : 'border-gray-200 bg-gray-50'
                    }`}
                  />
                </td>
                <td className="px-4 py-3 text-right">
                  <input
                    type="number"
                    value={account.balance_cash}
                    onChange={(e) =>
                      handleBalanceChange(account.id, 'balance_cash', parseFloat(e.target.value) || 0)
                    }
                    disabled={!isEditing}
                    className={`w-24 px-2 py-1 text-right border rounded ${
                      isEditing
                        ? 'border-blue-400 bg-blue-50'
                        : 'border-gray-200 bg-gray-50'
                    }`}
                  />
                </td>
                <td className="px-4 py-3 text-center">
                  <select
                    value={account.currency}
                    onChange={(e) => handleCurrencyChange(account.id, e.target.value)}
                    disabled={!isEditing}
                    className={`px-2 py-1 border rounded text-sm ${
                      isEditing
                        ? 'border-blue-400 bg-blue-50'
                        : 'border-gray-200 bg-gray-50'
                    }`}
                  >
                    <option value="HTG">HTG</option>
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="CAD">CAD</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Totals Row */}
      <div className="mt-4 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
        <div className="flex justify-between text-sm font-semibold text-gray-700">
          <span>Total Solde Numérique:</span>
          <span className="text-blue-600">{getTotalDigitalBalance().toFixed(2)} HTG</span>
        </div>
        <div className="flex justify-between text-sm font-semibold text-gray-700 mt-2">
          <span>Total Solde Cash:</span>
          <span className="text-blue-600">{getTotalCashBalance().toFixed(2)} HTG</span>
        </div>
        <div className="flex justify-between text-sm font-semibold text-gray-700 mt-2">
          <span>TOTAL GENERAL (517):</span>
          <span className="text-green-600 text-lg">
            {(getTotalDigitalBalance() + getTotalCashBalance()).toFixed(2)} HTG
          </span>
        </div>
      </div>

      {/* Control Buttons */}
      <div className="mt-6 flex gap-3">
        <button
          onClick={() => setIsEditing(!isEditing)}
          className={`px-4 py-2 rounded font-semibold transition-colors ${
            isEditing
              ? 'bg-gray-400 text-white hover:bg-gray-500'
              : 'bg-blue-600 text-white hover:bg-blue-700'
          }`}
        >
          {isEditing ? '❌ Annuler' : '✏️ Modifier'}
        </button>
        {isEditing && (
          <button
            onClick={handleSave}
            className="px-4 py-2 bg-green-600 text-white rounded font-semibold hover:bg-green-700 transition-colors"
          >
            💾 Enregistrer
          </button>
        )}
      </div>

      {/* Info Box */}
      <div className="mt-4 p-3 bg-amber-50 border-l-4 border-amber-500 rounded text-sm text-amber-800">
        <strong>📌 Règle d'or:</strong> Toute opération via Mobile Money impacte UNIQUEMENT le solde
        Numérique. Le solde Cash ne bouge que lors de transferts internes (retrait/dépôt).
      </div>
    </div>
  );
}

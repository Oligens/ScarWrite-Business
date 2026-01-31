import { useState, useEffect } from 'react';
import { getAllTransferAccounts } from '@/utils/transferAccountManager';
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
import { createAccountingTransaction, saveSettings, getSettings, loadInitialSettings, saveInitialSetting } from '@/lib/storage';
import { TransferServicesSection } from '@/components/TransferServicesSection';

const CURRENCIES = ['HTG', 'USD', 'EUR', 'CAD', 'MXN', 'COP', 'JMD', 'DOP'];
const CURRENCY_SYMBOLS: Record<string, string> = {
  HTG: 'G',
  USD: '$',
  EUR: '€',
  CAD: 'C$',
  MXN: '$',
  COP: '$',
  JMD: '$',
  DOP: '$',
};

const SERVICES = [
  { id: 'zelle', name: 'Zelle', icon: '💜' },
  { id: 'moncash', name: 'MonCash', icon: '🟠' },
  { id: 'natcash', name: 'NatCash', icon: '🟢' },
  { id: 'cam_transfert', name: 'Cam Transfert', icon: '⚫' },
  { id: 'western_union', name: 'Western Union', icon: '🟡' },
  { id: 'moneygram', name: 'MoneyGram', icon: '🔴' },
  { id: 'autre', name: 'Autre', icon: '⚪' },
];

interface UnifiedConfigProps {
  onSaveComplete?: () => void;
}

export function UnifiedInitialConfiguration({ onSaveComplete }: UnifiedConfigProps) {
  const { toast } = useToast();
  
  // États pour les fonds et disponibilités
  const [initialCapital, setInitialCapital] = useState<number>(0);
  const [initialBNR, setInitialBNR] = useState<number>(0);
  const [initialCash, setInitialCash] = useState<number>(0);
  const [initialBank, setInitialBank] = useState<number>(0);
  const [baseCurrency, setBaseCurrency] = useState('HTG');
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [totalMobileMoney, setTotalMobileMoney] = useState<number>(0);

  // Charger les données initiales au montage
  useEffect(() => {
    const loadData = async () => {
      try {
        // Charger les paramètres initiaux sauvegardés
        const savedSettings = loadInitialSettings();
        setInitialCapital(savedSettings.initialCapital);
        setInitialBNR(savedSettings.initialBNR);
        setInitialCash(savedSettings.initialCash);
        setInitialBank(savedSettings.initialBank);
        setBaseCurrency(savedSettings.baseCurrency);

        setLoading(false);
      } catch (error) {
        console.error('Erreur chargement données initiales:', error);
        setLoading(false);
      }
    };
    loadData();
  }, []);

  // Écouter les mises à jour du total mobile money depuis TransferServicesSection
  useEffect(() => {
    const updateTotalMobileMoney = async () => {
      try {
        const data = await getAllTransferAccounts();
        const total = data.reduce((sum, a) => sum + (Number(a.balance_digital || 0) + Number(a.balance_cash || 0)), 0);
        setTotalMobileMoney(total);
      } catch (error) {
        console.error('Erreur calcul mobile money:', error);
      }
    };

    updateTotalMobileMoney();
    window.addEventListener('transfer-accounts-updated', updateTotalMobileMoney);
    return () => window.removeEventListener('transfer-accounts-updated', updateTotalMobileMoney);
  }, []);

  // Calcul des totaux
  const totalAssets = Number(initialCash || 0) + Number(initialBank || 0) + totalMobileMoney;
  const totalLiabilities = Number(initialCapital || 0) + Number(initialBNR || 0);
  const diff = Math.round((totalAssets - totalLiabilities) * 100) / 100;
  const isBalanced = diff === 0;
  const currencySymbol = CURRENCY_SYMBOLS[baseCurrency] || 'G';

  // Handlers pour sauvegarder en temps réel
  const handleCapitalChange = async (value: string) => {
    const num = Number(value) || 0;
    setInitialCapital(num);
    await saveInitialSetting('initial_capital', num);
  };

  const handleBNRChange = async (value: string) => {
    const num = Number(value) || 0;
    setInitialBNR(num);
    await saveInitialSetting('initial_bnr', num);
  };

  const handleCashChange = async (value: string) => {
    const num = Number(value) || 0;
    setInitialCash(num);
    await saveInitialSetting('initial_cash', num);
  };

  const handleBankChange = async (value: string) => {
    const num = Number(value) || 0;
    setInitialBank(num);
    await saveInitialSetting('initial_bank', num);
  };

  const handleCurrencyChange = async (value: string) => {
    setBaseCurrency(value);
    await saveInitialSetting('initial_currency', value);
  };

  const handleFinalSave = async () => {
    if (!isBalanced) {
      toast({ title: 'Erreur', description: 'Le bilan n\'est pas équilibré', variant: 'destructive' });
      return;
    }

    setSaving(true);
    try {
      // Sauvegarder les settings
      await saveSettings({ ...getSettings(), initial_capital: initialCapital, initial_bnr: initialBNR });

      // Créer les écritures d'ouverture
      const today = new Date().toISOString().slice(0, 10);
      const entries: any[] = [];
      
      if (initialCash && Number(initialCash) > 0) {
        entries.push({
          journal_date: today,
          transaction_type: 'ouverture',
          account_code: '5311',
          account_name: 'Caisse',
          debit: Number(initialCash),
          credit: 0,
          description: 'Solde initial Caisse',
        });
      }

      if (initialBank && Number(initialBank) > 0) {
        entries.push({
          journal_date: today,
          transaction_type: 'ouverture',
          account_code: '5120',
          account_name: 'Banque',
          debit: Number(initialBank),
          credit: 0,
          description: 'Solde initial Banque',
        });
      }

      if (totalMobileMoney && totalMobileMoney > 0) {
        entries.push({
          journal_date: today,
          transaction_type: 'ouverture',
          account_code: '517',
          account_name: 'Argent Numérique (Mobile Money)',
          debit: totalMobileMoney,
          credit: 0,
          description: 'Solde initial Mobile Money',
        });
      }

      if (initialCapital && Number(initialCapital) > 0) {
        entries.push({
          journal_date: today,
          transaction_type: 'ouverture',
          account_code: '101',
          account_name: 'Capital social',
          debit: 0,
          credit: Number(initialCapital),
          description: 'Capital initial',
        });
      }

      if (initialBNR && Number(initialBNR) > 0) {
        entries.push({
          journal_date: today,
          transaction_type: 'ouverture',
          account_code: '110',
          account_name: 'BNR (Résultats non répartis)',
          debit: 0,
          credit: Number(initialBNR),
          description: 'BNR initial',
        });
      }

      if (entries.length > 0) {
        await createAccountingTransaction(entries);
      }

      // Persister balances
      try {
        const { db } = await import('@/lib/database');
        if (typeof initialCash === 'number') {
          await db.balances.put({ id: 'balance_cash', type: 'cash', amount: Number(initialCash), updated_at: new Date().toISOString() } as any);
        }
        if (typeof initialBank === 'number') {
          await db.balances.put({ id: 'balance_bank', type: 'digital', amount: Number(initialBank), updated_at: new Date().toISOString() } as any);
        }
        if (typeof totalMobileMoney === 'number') {
          await db.balances.put({ id: 'balance_mobile', type: 'digital', amount: totalMobileMoney, updated_at: new Date().toISOString() } as any);
        }
      } catch (err) {
        console.warn('Impossible de mettre à jour db.balances:', err);
      }

      // Dispatch events
      try {
        window.dispatchEvent(new CustomEvent('ledger-updated'));
        window.dispatchEvent(new CustomEvent('financials-updated'));
      } catch (e) {}

      toast({ title: 'Configuration enregistrée avec succès', description: 'Le bilan est équilibré et verrouillé' });
      
      if (onSaveComplete) onSaveComplete();
    } catch (err) {
      console.error('Erreur sauvegarde configuration:', err);
      toast({ title: 'Erreur', description: 'Impossible d\'enregistrer la configuration', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="text-center text-gray-600">Chargement...</div>;
  }

  return (
    <div className="space-y-8 pb-40">
      {/* SECTION 1: FONDS DE DÉPART (PASSIF) */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 space-y-4">
        <h3 className="text-lg font-bold text-black border-b pb-3">💰 FONDS DE DÉPART (Passif)</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label className="text-black font-semibold">Capital Initial (101)</Label>
            <Input
              type="number"
              value={initialCapital}
              onChange={(e) => handleCapitalChange(e.target.value)}
              className="bg-white border-gray-300 text-black"
              placeholder="Ex: 1,000,000"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-black font-semibold">BNR Exercice Précédent (110)</Label>
            <Input
              type="number"
              value={initialBNR}
              onChange={(e) => handleBNRChange(e.target.value)}
              className="bg-white border-gray-300 text-black"
              placeholder="Ex: 0"
            />
          </div>
        </div>

        <div className="pt-2 p-3 bg-blue-50 rounded border border-blue-200">
          <p className="text-sm text-blue-700 font-semibold">
            Total Passif: {(totalLiabilities).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} {currencySymbol}
          </p>
        </div>
      </div>

      {/* SECTION 2: DISPONIBILITÉS INITIALES (ACTIF) */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 space-y-4">
        <h3 className="text-lg font-bold text-black border-b pb-3">🏦 DISPONIBILITÉS INITIALES (Actif)</h3>

        <div className="space-y-2">
          <Label className="text-black font-semibold">Devise de Base</Label>
          <Select value={baseCurrency} onValueChange={handleCurrencyChange}>
            <SelectTrigger className="bg-white border-gray-300">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CURRENCIES.map((curr) => (
                <SelectItem key={curr} value={curr}>
                  {curr} {CURRENCY_SYMBOLS[curr]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label className="text-black font-semibold">Caisse Espèces (5311)</Label>
            <Input
              type="number"
              value={initialCash}
              onChange={(e) => handleCashChange(e.target.value)}
              className="bg-white border-gray-300 text-black"
              placeholder="Ex: 100,000"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-black font-semibold">Solde Banque (5120)</Label>
            <Input
              type="number"
              value={initialBank}
              onChange={(e) => handleBankChange(e.target.value)}
              className="bg-white border-gray-300 text-black"
              placeholder="Ex: 400,000"
            />
          </div>
        </div>

        <div className="pt-2 space-y-2 p-3 bg-orange-50 rounded border border-orange-200">
          <p className="text-sm text-orange-700 font-semibold">
            Caisse + Banque: {(Number(initialCash) + Number(initialBank)).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} {currencySymbol}
          </p>
        </div>
      </div>

      {/* SECTION 3: SERVICES DE TRANSFERT (517) */}
      <TransferServicesSection readOnly={false} />

      {/* SECTION 4: BARRE D'ÉQUILIBRE FINALE (STICKY) */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t-2 border-gray-200 shadow-2xl z-50">
        <div className="max-w-5xl mx-auto p-6">
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="p-4 bg-red-50 rounded-lg border-2 border-red-200">
              <p className="text-xs text-red-600 uppercase font-bold">Total Actif</p>
              <p className="text-3xl font-black text-red-700">
                {totalAssets.toLocaleString('fr-FR', { maximumFractionDigits: 2 })}
              </p>
              <p className="text-xs text-gray-600 mt-1">Caisse + Banque + 517</p>
            </div>

            <div className={`p-4 rounded-lg border-2 transition-all ${
              isBalanced
                ? 'bg-emerald-50 border-emerald-300'
                : 'bg-yellow-50 border-yellow-300'
            }`}>
              <p className="text-xs uppercase font-bold" style={{ color: isBalanced ? '#047857' : '#b45309' }}>
                {isBalanced ? '✅ BILAN ÉQUILIBRÉ' : '⚠️ ÉCART DÉTECTÉ'}
              </p>
              <p className={`text-3xl font-black ${isBalanced ? 'text-emerald-700' : 'text-yellow-700'}`}>
                {isBalanced ? '0.00' : Math.abs(diff).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} {currencySymbol}
              </p>
              <p className="text-xs text-gray-600 mt-1">
                {isBalanced ? 'Passif = Actif' : `${diff > 0 ? 'Actif > Passif de' : 'Passif > Actif de'}`}
              </p>
            </div>

            <div className="p-4 bg-blue-50 rounded-lg border-2 border-blue-200">
              <p className="text-xs text-blue-600 uppercase font-bold">Total Passif</p>
              <p className="text-3xl font-black text-blue-700">
                {totalLiabilities.toLocaleString('fr-FR', { maximumFractionDigits: 2 })}
              </p>
              <p className="text-xs text-gray-600 mt-1">Capital + BNR</p>
            </div>
          </div>

          <div className="flex gap-4">
            <button
              disabled={!isBalanced || saving}
              onClick={handleFinalSave}
              className={`flex-1 px-10 py-4 rounded-xl font-bold text-white text-lg transition-all ${
                isBalanced
                  ? 'bg-emerald-600 hover:bg-emerald-700 shadow-lg cursor-pointer'
                  : 'bg-gray-300 cursor-not-allowed opacity-60'
              }`}
            >
              {saving ? '⏳ Enregistrement...' : '✅ Enregistrer la Configuration Initiale'}
            </button>

            <div className="flex-1 flex items-center justify-center p-4 bg-gray-50 rounded-xl border-2 border-gray-200">
              <p className="text-sm text-gray-600 font-semibold text-center">
                {isBalanced
                  ? '✓ Configuration prête à être enregistrée'
                  : `⚠️ Équilibrez le bilan (écart: ${diff > 0 ? '+' : ''}${diff.toLocaleString('fr-FR', { maximumFractionDigits: 2 })})`}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

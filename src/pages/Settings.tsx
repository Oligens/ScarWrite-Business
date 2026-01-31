import { useState, useEffect } from "react";
import { useNavigate } from 'react-router-dom';
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogFooter, AlertDialogTitle, AlertDialogDescription, AlertDialogAction, AlertDialogCancel, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Save, Download, Upload, Lock, Unlock } from "@/lib/lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { AppLayout } from "@/components/layout/AppLayout";
import { TaxManagement } from "@/components/TaxManagement";
import { UnifiedInitialConfiguration } from "@/components/UnifiedInitialConfiguration";
import {
  getSettings,
  saveSettings,
  createAccountingTransaction,
  updateBalanceWithEntry,
  getPIN,
  setPIN,
  clearPIN,
  exportAllData,
  importAllData,
  getCompanyProfile,
  saveCompanyProfile,
  clearAllTransactions,
  factoryReset,
  CompanyType,
  getShareholders,
  saveShareholders,
  setActiveEntity,
} from "@/lib/storage";
import { ShareholderManager } from "@/components/ShareholderManager";

const COMPANY_TYPES: CompanyType[] = [
  "Entreprise Individuelle",
  "Societe Anonyme",
  "Societe par Actions Simplifiee",
  "Societe a Responsabilite Limitee",
  "Organisation Non Gouvernementale",
  "Fondation",
  "Organisation Internationale",
];

export default function Settings() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [settings, setSettings] = useState(getSettings());
  const [companyType, setCompanyType] = useState<CompanyType | null>(null);
  const [companyName, setCompanyName] = useState("");
  const [newPIN, setNewPIN] = useState("");
  const [loading, setLoading] = useState(true);
  const hasPIN = getPIN() !== null;

  useEffect(() => {
    const loadCompanyProfile = async () => {
      const profile = await getCompanyProfile();
      if (profile) {
        setCompanyType(profile.company_type);
        setCompanyName(profile.company_name);
      }
      setLoading(false);
    };
    loadCompanyProfile();
  }, []);

  const handleSaveSettings = () => {
    saveSettings(settings);
    toast({ title: "Paramètres sauvegardés" });
  };

  // --- Configuration Comptable Initiale ---
  const [initialCapital, setInitialCapital] = useState<number>(getSettings().initial_capital || 0);
  const [initialBNR, setInitialBNR] = useState<number>((getSettings() as any).initial_bnr || 0);
  const [initialCash, setInitialCash] = useState<number>(0);
  const [initialBank, setInitialBank] = useState<number>(0);
  const [initialMobile, setInitialMobile] = useState<number>(0);

  const validateOpeningBalance = () => {
    const assets = Number(initialCash || 0) + Number(initialBank || 0) + Number(initialMobile || 0);
    const liabilities = Number(initialCapital || 0) + Number(initialBNR || 0);
    return Math.round(assets * 100) / 100 === Math.round(liabilities * 100) / 100;
  };

  const handleSaveInitialConfiguration = async () => {
    try {
      const assets = Number(initialCash || 0) + Number(initialBank || 0) + Number(initialMobile || 0);
      const liabilities = Number(initialCapital || 0) + Number(initialBNR || 0);
      if (Math.round(assets * 100) / 100 !== Math.round(liabilities * 100) / 100) {
        toast({ title: 'Erreur', description: "Total Actifs ≠ Total Passifs. Vérifiez les montants.", variant: 'destructive' });
        return;
      }

      // Persist settings (store initial capital and BNR)
      await saveSettings({ ...getSettings(), initial_capital: initialCapital, initial_bnr: initialBNR });

      // Build opening journal entries: debit assets (5311/5120/517) and credit 101 & 110
      const today = new Date().toISOString().slice(0,10);
      const entries: any[] = [];
      if (initialCash && Number(initialCash) > 0) entries.push({ journal_date: today, transaction_type: 'ouverture', account_code: '5311', account_name: 'Caisse', debit: Number(initialCash), credit: 0, description: 'Solde initial Caisse' });
      if (initialBank && Number(initialBank) > 0) entries.push({ journal_date: today, transaction_type: 'ouverture', account_code: '5120', account_name: 'Banque', debit: Number(initialBank), credit: 0, description: 'Solde initial Banque' });
      if (initialMobile && Number(initialMobile) > 0) entries.push({ journal_date: today, transaction_type: 'ouverture', account_code: '517', account_name: 'Argent Numérique (Mobile Money)', debit: Number(initialMobile), credit: 0, description: 'Solde initial Mobile Money' });

      if (initialCapital && Number(initialCapital) > 0) entries.push({ journal_date: today, transaction_type: 'ouverture', account_code: '101', account_name: 'Capital social', debit: 0, credit: Number(initialCapital), description: 'Capital initial' });
      if (initialBNR && Number(initialBNR) > 0) entries.push({ journal_date: today, transaction_type: 'ouverture', account_code: '110', account_name: 'BNR (Résultats non répartis)', debit: 0, credit: Number(initialBNR), description: 'BNR initial' });

      // Persist accounting entries
      if (entries.length > 0) {
        await createAccountingTransaction(entries);
      }

      // Initialize transfer accounts (517) with default balances set to 0 (user will configure via MobileMoneyInitialConfig)
      try {
        const { initializeDefaultTransferAccounts } = await import('@/utils/transferAccountManager');
        await initializeDefaultTransferAccounts();
      } catch (err) {
        console.warn('Erreur initialisation comptes transfert:', err);
      }

      // Persist balances for UI quick access (balances table)
      try {
        const { db } = await import('@/lib/database');
        if (typeof initialCash === 'number') await db.balances.put({ id: 'balance_cash', type: 'cash', amount: Number(initialCash), updated_at: new Date().toISOString() } as any);
        if (typeof initialBank === 'number') await db.balances.put({ id: 'balance_bank', type: 'digital', amount: Number(initialBank), updated_at: new Date().toISOString() } as any);
        if (typeof initialMobile === 'number') await db.balances.put({ id: 'balance_moncash', type: 'digital', amount: Number(initialMobile), updated_at: new Date().toISOString() } as any);
      } catch (err) {
        console.warn('Impossible de mettre à jour db.balances:', err);
      }

      // Notify UI
      try { window.dispatchEvent(new CustomEvent('ledger-updated')); window.dispatchEvent(new CustomEvent('financials-updated')); } catch(e){}

      toast({ title: 'Configuration initiale enregistrée' });
    } catch (err) {
      console.error('Erreur sauvegarde config initiale', err);
      toast({ title: 'Erreur', description: 'Impossible d\'enregistrer la configuration initiale', variant: 'destructive' });
    }
  };

  const handleSaveCompanyProfile = async () => {
    if (!companyType || !companyName.trim()) {
      toast({
        title: "Erreur",
        description: "Veuillez remplir tous les champs",
        variant: "destructive",
      });
      return;
    }

    try {
      await saveCompanyProfile({
        company_type: companyType,
        company_name: companyName,
        fiscal_year_start: 10, // Octobre par défaut
      });
      // Set active entity to this company name so the app filters data accordingly
      try { setActiveEntity(companyName); } catch (e) { /* ignore */ }
      toast({ title: "Profil entreprise sauvegardé" });
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Impossible de sauvegarder le profil",
        variant: "destructive",
      });
    }
  };

  const handleSetPIN = () => {
    if (newPIN.length >= 4) {
      setPIN(newPIN);
      setNewPIN("");
      toast({ title: "Code PIN défini" });
    } else {
      toast({
        title: "Erreur",
        description: "Le PIN doit avoir au moins 4 caractères",
        variant: "destructive",
      });
    }
  };

  const handleClearPIN = () => {
    clearPIN();
    toast({ title: "Code PIN supprimé" });
  };

  const handleExport = async () => {
    const data = await exportAllData();
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `scarwrite-backup-${new Date().toISOString().split("T")[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "Sauvegarde exportée" });
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (importAllData(content)) {
        setSettings(getSettings());
        toast({ title: "Données importées avec succès" });
      } else {
        toast({
          title: "Erreur",
          description: "Fichier invalide",
          variant: "destructive",
        });
      }
    };
    reader.readAsText(file);
  };

  if (loading) {
    return (
      <AppLayout title="Paramètres">
        <div className="flex items-center justify-center h-96">
          <p className="text-muted-foreground">Chargement...</p>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Paramètres">
      <div className="space-y-6 max-w-2xl">
        {/* Header */}
        <div className="card-premium p-6">
          <h1 className="font-display text-2xl font-bold text-card-foreground">
            Paramètres
          </h1>
        </div>

        {/* Company Profile - Le Cerveau */}
        <div className="card-premium p-6 border-2 border-primary/30 bg-gradient-to-br from-primary/5 to-transparent">
          <h2 className="font-display text-lg font-semibold text-card-foreground mb-4 flex items-center gap-2">
            🧠 Profil Entreprise (Le Cerveau)
          </h2>
          <p className="text-sm text-muted-foreground mb-4">
            Sélectionnez le type d'entité pour adapter automatiquement la navigation et les fonctionnalités.
          </p>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="text-card-foreground font-semibold">Type d'entité</Label>
              <Select value={companyType || ""} onValueChange={(value) => setCompanyType(value as CompanyType)}>
                <SelectTrigger className="bg-muted border-border">
                  <SelectValue placeholder="Sélectionnez un type d'entité" />
                </SelectTrigger>
                <SelectContent>
                  {COMPANY_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-card-foreground font-semibold">Nom de l'entité</Label>
              <Input
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Ex: ScarWrite SARL"
                className="bg-muted border-border"
              />
            </div>

            {companyType && ['Organisation Non Gouvernementale', 'Fondation', 'Organisation Internationale'].includes(companyType) && (
              <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/30">
                <p className="text-sm text-blue-900 dark:text-blue-200">
                  ✓ Mode entité sociale détecté: Le menu s'adaptera pour afficher "Dons et Apports", "Membres" et "Projets".
                </p>
              </div>
            )}

            <Button onClick={handleSaveCompanyProfile} className="bg-primary text-primary-foreground w-full">
              <Save className="mr-2 h-4 w-4" />
              Configurer le profil entreprise
            </Button>
          </div>
        </div>

        {/* Tax Management */}
        <TaxManagement />

        {/* Restaurant Settings */}
        <div className="card-premium p-6">
          <h2 className="font-display text-lg font-semibold text-card-foreground mb-4">
            Entreprise
          </h2>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="text-card-foreground">Nom de l'entreprise (pour les rapports)</Label>
              <Input
                value={settings.restaurant_name}
                onChange={(e) => setSettings({ ...settings, restaurant_name: e.target.value })}
                className="bg-muted border-border"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-card-foreground">Symbole de devise</Label>
              <Input
                value={settings.currency_symbol}
                onChange={(e) => setSettings({ ...settings, currency_symbol: e.target.value })}
                placeholder="G"
                className="bg-muted border-border"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-card-foreground">Impôt sur le Revenu (%)</Label>
              <Input
                type="number"
                value={(settings.income_tax_rate ?? 0)}
                onChange={(e) => setSettings({ ...settings, income_tax_rate: Number(e.target.value) })}
                placeholder="30"
                className="bg-muted border-border"
              />
              <p className="text-xs text-muted-foreground">Taux appliqué sur le Résultat Avant Impôt pour calculer la provision ISR.</p>
            </div>
            <div className="space-y-2">
              <Label className="text-card-foreground">Activer Maison de Transfert</Label>
              <div className="flex items-center gap-3">
                <input
                  id="transfer-house-toggle"
                  type="checkbox"
                  checked={!!settings.transfer_house_enabled}
                  onChange={(e) => setSettings({ ...settings, transfer_house_enabled: e.target.checked })}
                />
                <label htmlFor="transfer-house-toggle" className="text-sm">Module Maison de Transfert</label>
              </div>
            </div>
            <Button onClick={handleSaveSettings} className="bg-primary text-primary-foreground">
              <Save className="mr-2 h-4 w-4" />
              Sauvegarder
            </Button>
          </div>
        </div>

        {/* Shareholders manager for SA/SAS */}
        {companyType && ['Societe Anonyme', 'Societe par Actions Simplifiee'].includes(companyType) && (
          <div className="card-premium p-6">
            <h2 className="font-display text-lg font-semibold text-card-foreground mb-4">Actionnaires (SA)</h2>
            <ShareholderManager />
          </div>
        )}

        {/* Transfer Settings */}
        <div className="card-premium p-6">
          <h2 className="font-display text-lg font-semibold text-card-foreground mb-4">
            💱 Paramètres de transfert
          </h2>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="text-card-foreground">Taux de change USD → Gourdes</Label>
              <Input
                type="text"
                inputMode="decimal"
                value={settings.exchange_rate || ""}
                onChange={(e) => {
                  const value = e.target.value.replace(",", ".");
                  const parsed = parseFloat(value);
                  if (!isNaN(parsed) || value === "" || value === ".") {
                    setSettings({
                      ...settings,
                      exchange_rate: isNaN(parsed) ? 0 : parsed,
                    });
                  }
                }}
                placeholder="133"
                className="bg-muted border-border"
              />
              <p className="text-xs text-muted-foreground">
                Modifiable quotidiennement selon le taux du jour
              </p>
            </div>
            <div className="space-y-2">
              <Label className="text-card-foreground">
                Frais de transfert par défaut (Gourdes)
              </Label>
              <Input
                type="text"
                inputMode="decimal"
                value={settings.default_transfer_fee || ""}
                onChange={(e) => {
                  const value = e.target.value.replace(",", ".");
                  const parsed = parseFloat(value);
                  if (!isNaN(parsed) || value === "" || value === ".") {
                    setSettings({
                      ...settings,
                      default_transfer_fee: isNaN(parsed) ? 0 : parsed,
                    });
                  }
                }}
                placeholder="0"
                className="bg-muted border-border"
              />
            </div>
            <Button onClick={handleSaveSettings} className="bg-primary text-primary-foreground">
              <Save className="mr-2 h-4 w-4" />
              Sauvegarder
            </Button>
          </div>
        </div>

        {/* UNIFIED INITIAL CONFIGURATION - REPLACES OLD SECTIONS */}
        <UnifiedInitialConfiguration
          onSaveComplete={() => {
            toast({ title: 'Configuration initiale enregistrée avec succès' });
            setSettings(getSettings());
          }}
        />

        {/* PIN Security */}
        <div className="card-premium p-6">
          <h2 className="font-display text-lg font-semibold text-card-foreground mb-4">
            Sécurité
          </h2>
          {hasPIN ? (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Un code PIN est actuellement défini.
              </p>
              <Button
                onClick={handleClearPIN}
                variant="outline"
                className="border-destructive text-destructive"
              >
                <Unlock className="mr-2 h-4 w-4" />
                Supprimer le code PIN
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-card-foreground">Définir un code PIN</Label>
                <Input
                  type="password"
                  value={newPIN}
                  onChange={(e) => setNewPIN(e.target.value)}
                  placeholder="Minimum 4 caractères"
                  className="bg-muted border-border"
                />
              </div>
              <Button
                onClick={handleSetPIN}
                variant="outline"
                className="border-primary/30"
              >
                <Lock className="mr-2 h-4 w-4" />
                Définir le PIN
              </Button>
            </div>
          )}
        </div>

        {/* Backup & Restore */}
        <div className="card-premium p-6">
          <h2 className="font-display text-lg font-semibold text-card-foreground mb-4">
            Sauvegarde
          </h2>
          <div className="flex flex-wrap gap-3">
            <Button
              onClick={handleExport}
              variant="outline"
              className="border-primary/30 bg-card"
            >
              <Download className="mr-2 h-4 w-4 text-primary" />
              Exporter les données
            </Button>
            <label>
              <Button
                asChild
                variant="outline"
                className="border-primary/30 bg-card cursor-pointer"
              >
                <span>
                  <Upload className="mr-2 h-4 w-4 text-primary" />
                  Importer les données
                </span>
              </Button>
              <input
                type="file"
                accept=".json"
                onChange={handleImport}
                className="hidden"
              />
            </label>
          </div>
        </div>
        {/* Reset transactional data */}
        <div className="card-premium p-6">
          <h2 className="font-display text-lg font-semibold text-card-foreground mb-4">Réinitialisation</h2>
          <p className="text-sm text-muted-foreground mb-4">Remet toutes les opérations à zéro sans toucher au plan comptable ni aux paramètres.</p>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button className="bg-destructive text-destructive-foreground w-full">Réinitialiser toutes les opérations</Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Attention — action irréversible</AlertDialogTitle>
                <AlertDialogDescription>Toutes vos écritures comptables seront supprimées. Continuer ?</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Annuler</AlertDialogCancel>
                <AlertDialogAction
                  onClick={async () => {
                    try {
                      await factoryReset();
                      toast({ title: 'Réinitialisation complète effectuée' });
                      // Force full reload so app restarts on a clean state
                      try { window.location.reload(); } catch (e) { navigate('/dashboard'); }
                    } catch (err) {
                      console.error('Factory reset failed', err);
                      toast({ title: 'Erreur', description: 'Impossible de réinitialiser l\'application', variant: 'destructive' });
                    }
                  }}
                >
                  Confirmer
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </AppLayout>
  );
}

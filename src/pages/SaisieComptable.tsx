import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { X } from '@/lib/lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useFinance } from '@/context/FinanceContext';
// PaymentCard replaced by luxury pill buttons UI below
import { MATRICE_COMPTABLE } from '@/utils/dictionnaire_compta';
import { 
  getSettings, 
  saveSettings,
  processAccountingTransaction,
  updateAccountBalance,
  updateServiceDigitalBalance,
  getTypeBalanceFromAccounting,
  saveToJournal,
  transformerFormulairEnEcriture,
  appliquerEcriture,
  type ComptableFormData,
  type EcritureComptable
} from '@/lib/storage';
import PaymentSelector, { type SelectedPayment } from '@/components/PaymentSelector';
import SCENARIOS_PCG_2026 from '@/utils/scenarios_ir4';
import scanAgainstIR4 from '@/utils/ir4Matcher';

type OperationType = 'dépense' | 'investissement' | 'apport';

export default function SaisieComptable() {
  const navigate = useNavigate();
  const { soldes, soldesInitiaux, transferAccounts, soustraireMontant, ajouterMontant, verifierSolde, rafraichirSoldes } = useFinance();
  const { toast } = useToast();
  
  const [operationType, setOperationType] = React.useState<OperationType>('dépense');
  const [montant, setMontant] = React.useState<string>('');
  const [libelle, setLibelle] = React.useState<string>('');
  const [suggestion, setSuggestion] = React.useState<null | { compte: string; label: string; confiance: 'Haute' | 'Moyenne' | 'Basse'; type: 'DEPENSE' | 'INVESTISSEMENT' | 'APPORT' | 'PRÉLÈVEMENT' }>(null);
  const [ir4Match, setIr4Match] = React.useState<any | null>(null);
  const [selectedPayment, setSelectedPayment] = React.useState<SelectedPayment>({ accountCode: '5311' });
  const [durée, setDurée] = React.useState<number>(36); // Durée en mois
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string>('');

  // New state for luxury source pills
  const [selectedSource, setSelectedSource] = React.useState<'caisse' | 'banque' | 'mobile'>(selectedPayment.accountCode === '5311' ? 'caisse' : (selectedPayment.accountCode === '512' ? 'banque' : 'mobile'));
  const [selectedService, setSelectedService] = React.useState<any>(selectedPayment.serviceName ? transferAccounts.find(a => a.service_id === selectedPayment.serviceName) : null);
  const [isServiceMenuOpen, setIsServiceMenuOpen] = React.useState(false);

  const settings = getSettings();
  // Ensure we load real persisted values from localStorage / settings at mount to avoid showing zeros
  React.useEffect(() => {
    (async () => {
      try {
        await rafraichirSoldes();
      } catch (e) { /* ignore */ }

      try {
        const raw = localStorage.getItem('app_settings');
        if (raw) {
          const app = JSON.parse(raw || '{}');
          if (typeof app.caisse_5311 !== 'undefined') localStorage.setItem('balance_5311', String(app.caisse_5311));
          if (typeof app.banque_5120 !== 'undefined') localStorage.setItem('balance_5120', String(app.banque_5120));
          if (Array.isArray(app.transfer_accounts)) {
            (app.transfer_accounts || []).forEach((t: any) => {
              try {
                localStorage.setItem(`balance_service_${t.service_id}`, JSON.stringify({ balance_cash: t.balance_cash, balance_digital: t.balance_digital }));
              } catch (e) { /* ignore individual */ }
            });
          }
        }
      } catch (e) { /* ignore */ }
    })();
  }, []);
  // Compute available balance for the currently selected source/service
  const montantNum = parseFloat(montant) || 0;
  // Live-read of balances from localStorage (force sync with Settings/db.balances)
  const availableBalance = (() => {
    const code = selectedPayment.accountCode;

    // Read raw app settings if present
    const settingsRaw = JSON.parse(localStorage.getItem('app_settings') || '{}');
    const caisseSolde = parseFloat(localStorage.getItem('balance_5311') || (settingsRaw.caisse_5311 || '0')) || 0;
    const banqueSolde = parseFloat(localStorage.getItem('balance_5120') || (settingsRaw.banque_5120 || '0')) || 0;

    if (code === '5311') return caisseSolde;
    if (code === '5120' || code === '512') return banqueSolde;

    if (code === '517') {
      const svc = transferAccounts.find(a => a.service_id === selectedPayment.serviceName) || selectedService;
      return svc ? (svc.balance_digital || 0) : 0;
    }

    return 0;
  })();

  // Vérifier si solde insuffisant pour le compte sélectionné
  const isSoldeInsuffisant = montantNum > availableBalance;

  const getPaymentLabel = (code: string) => {
    switch (code) {
      case '5311': return 'Caisse';
      case '512': return 'Banque';
      case '517': return 'Mobile Money';
      default: return code;
    }
  };

  // Auto-suggestion: écoute sur le champ libellé
  const handleLibelleChange = (e: any) => {
    const texte = e.target.value;
    setLibelle(texte);

    const low = texte.toLowerCase();
    setSuggestion(null);
    setIr4Match(null);

    const montantNumLocal = parseFloat(montant) || 0;

    for (const [compte, data] of Object.entries(MATRICE_COMPTABLE)) {
      const matchingKeyword = (data as any).keywords.find((keyword: string) => low.includes(keyword));
      if (matchingKeyword) {
        // Détermination du type final avec règle de seuil
        let typeFinal = (data as any).type; // 'DEPENSE' | 'INVESTISSEMENT' | 'APPORT' | 'PRÉLÈVEMENT'

        // RÈGLE D'OR : Toute dépense de matériel >= 500 est un INVESTISSEMENT
        if (montantNumLocal >= 500 && (compte.startsWith('606') || compte.startsWith('21'))) {
          typeFinal = 'INVESTISSEMENT';
        }

        // Mise à jour de l'onglet d'interface
        if (typeFinal === 'DEPENSE') setOperationType('dépense');
        if (typeFinal === 'INVESTISSEMENT') setOperationType('investissement');
        if (typeFinal === 'APPORT') setOperationType('apport');

        // Stocker la suggestion avec confiance
        setSuggestion({ compte, label: (data as any).label, confiance: 'Haute', type: typeFinal });

        // Si c'est un investissement, proposer une durée d'amortissement par défaut (en mois)
        if (typeFinal === 'INVESTISSEMENT') {
          // 36 mois (3 ans) pour postes 21 (informatique / matériel info), 60 mois (5 ans) sinon
          setDurée(compte.startsWith('21') ? 36 : 60);
        }

        break;
      }
    }

    // Scan technique: comparer la saisie avec les scénarios IR4 (PCG 2026)
    const ir4 = scanAgainstIR4(texte, montantNumLocal);
    setIr4Match(ir4);
  };

  const scanAgainstIR4 = (libelleText: string, montantValue: number) => {
    const texte = libelleText.toLowerCase();
    const match = SCENARIOS_PCG_2026.find((s) => s.pattern.some((p: string) => texte.includes(p)));
    if (match) {
      const suggestedAction = match.action || null;
      const confidence = 'Expert (Source: PCG 2026 IR4)';
      return {
        success: true,
        message: match.recommendation,
        suggestedAction,
        confidence,
        scenario: match,
      };
    }
    return null;
  };

  const applyIR4Suggestion = (suggestionObj: any) => {
    if (!suggestionObj || !suggestionObj.suggestedAction) return;
    const action = suggestionObj.suggestedAction;
    const scenario = suggestionObj.scenario;

    // Déduire le type (simple heuristique)
    const isInvest = !!action.amortissement || !!action.duree_standard_ans;
    const newType: OperationType = isInvest ? 'investissement' : 'dépense';
    setOperationType(newType);

    // Mettre à jour la suggestion comptable (compte de débit proposé)
    if (action.debit) {
      setSuggestion({ compte: action.debit, label: scenario.description || scenario.id, confiance: 'Haute', type: isInvest ? 'INVESTISSEMENT' : 'DEPENSE' });
    }

    // Si la suggestion contient une durée en années, la convertir en mois
    if (action.duree_standard_ans) {
      setDurée(action.duree_standard_ans * 12);
    }
  };

  const getPaymentEmoji = (code: string) => {
    switch (code) {
      case '5311': return '💵';
      case '512': return '🏦';
      case '517': return '📱';
      default: return '💰';
    }
  };

  const handleValidate = async () => {
    setErrorMessage('');

    // Validations préalables
    if (!libelle.trim()) {
      setErrorMessage('⚠️ Veuillez entrer un libellé');
      return;
    }

    const amount = parseFloat(montant);
    if (isNaN(amount) || amount <= 0) {
      setErrorMessage('⚠️ Veuillez entrer un montant valide');
      return;
    }

    // ✅ VALIDATION FINANCIÈRE STRICTE via le Context (Conforme normes de conformité)
    // Pour 517, vérifie UNIQUEMENT la balance_digital du service sélectionné
    // Pour 5311/512, vérification normale
    let verificationResult: any = { valide: false, mode: 'SIMPLE' };
    
    if (selectedPayment.accountCode === '517' && selectedPayment.serviceName) {
      // Pour 517, vérifier balance_digital du service
      const account = transferAccounts.find(a => a.service_id === selectedPayment.serviceName);
      if (!account) {
        setErrorMessage('🚫 Service Mobile Money non trouvé');
        return;
      }
      
      if (amount > account.balance_digital) {
        verificationResult = {
          valide: false,
          mode: 'SIMPLE',
          message: `Solde Numérique insuffisant sur ${account.service_name}`
        };
      } else {
        verificationResult = {
          valide: true,
          mode: 'SIMPLE'
        };
      }
    } else {
      // Pour 5311/512, utiliser la logique standard
      verificationResult = verifierSolde(
        selectedPayment.accountCode === '5311' && ['dépense', 'investissement'].includes(operationType) ? 'retrait' : 'transfert',
        amount,
        selectedPayment.accountCode as '5311' | '512' | '517',
        selectedPayment.serviceName as string
      );
    }

    if (!verificationResult.valide) {
      if (verificationResult.mode === 'CRITIQUE') {
        // L'overlay est déjà affiché automatiquement par verifierSolde
        return;
      }
      // Mode SIMPLE: afficher le message d'erreur avec mention du service si 517
      let errorText = `🚫 Solde insuffisant`;
      const soldeActuel = availableBalance; // Utilise la valeur synchronisée
      const soldeInitial = soldesInitiaux[selectedPayment.accountCode as '5311' | '512' | '517'] || 0;
      
      if (selectedPayment.accountCode === '517' && selectedPayment.serviceName) {
        const account = transferAccounts.find(a => a.service_id === selectedPayment.serviceName);
        if (account) {
          errorText = `🚫 Solde Numérique insuffisant sur ${account.service_name}\n`;
          errorText += `   Disponible: ${account.balance_digital.toFixed(2)} ${account.currency}\n`;
          errorText += `   Demandé: ${amount.toFixed(2)} ${account.currency}\n`;
          errorText += `   Manquant: ${(amount - account.balance_digital).toFixed(2)} ${account.currency}\n\n`;
          errorText += `💡 Le cash associé (${account.balance_cash.toFixed(2)} ${account.currency}) ne peut pas être utilisé pour cette opération.`;
        }
      } else {
        errorText = `🚫 ${getPaymentLabel(selectedPayment.accountCode)} : Solde insuffisant.\n`;
        errorText += `   Demandé: ${amount.toFixed(2)} ${settings.currency_symbol}\n`;
        errorText += `   Solde Initial: ${soldeInitial.toFixed(2)} ${settings.currency_symbol}\n`;
        errorText += `   Solde Actuel: ${soldeActuel.toFixed(2)} ${settings.currency_symbol}\n`;
        errorText += `   Manquant: ${(amount - soldeActuel).toFixed(2)} ${settings.currency_symbol}`;
      }
      setErrorMessage(errorText);
      return;
    }

    setIsSubmitting(true);

    try {
      // Étape 1: Vérifier et mettre à jour la trésorerie via les helpers centralisés
      // Récupérer soldes avant
      let cashBefore = 0;
      let digitalBefore = 0;
      try {
        if (selectedPayment.accountCode === '517' && selectedPayment.serviceName) {
          const computed = await getTypeBalanceFromAccounting(selectedPayment.serviceName as any);
          cashBefore = computed.cash_balance || 0;
          digitalBefore = computed.digital_balance || 0;
        } else {
          const s = getSettings();
          cashBefore = s.current_cash || 0;
          digitalBefore = s.current_bank || 0; // not digital but keep for journal shape
        }
      } catch (e) { /* ignore */ }

      let updateRes: any = { success: true };
      if (selectedPayment.accountCode === '517' && selectedPayment.serviceName) {
        updateRes = await updateServiceDigitalBalance(selectedPayment.serviceName as string, operationType === 'dépense' ? -amount : amount);
      } else if (selectedPayment.accountCode === '512') {
        updateRes = await updateAccountBalance('512', operationType === 'dépense' ? -amount : amount);
      } else {
        updateRes = await updateAccountBalance('5311', operationType === 'dépense' ? -amount : amount);
      }

      if (!updateRes || !updateRes.success) {
        setErrorMessage(`🚫 ${updateRes?.warning || 'Solde insuffisant'}`);
        setIsSubmitting(false);
        return;
      }

      // soldes après
      let cashAfter = cashBefore;
      let digitalAfter = digitalBefore;
      try {
        if (selectedPayment.accountCode === '517' && selectedPayment.serviceName) {
          const computed = await getTypeBalanceFromAccounting(selectedPayment.serviceName as any);
          cashAfter = computed.cash_balance || 0;
          digitalAfter = computed.digital_balance || 0;
        } else {
          const s = getSettings();
          cashAfter = s.current_cash || 0;
          digitalAfter = s.current_bank || 0;
        }
      } catch (e) { /* ignore */ }

      // Étape 2: Transformer le formulaire en écriture comptable
      const typeMap: Record<string, 'DEPENSE' | 'INVESTISSEMENT' | 'APPORT'> = {
        'dépense': 'DEPENSE',
        'investissement': 'INVESTISSEMENT',
        'apport': 'APPORT',
      };

      // Déterminer le type final en tenant compte de la suggestion du dictionnaire
      let finalType: 'DEPENSE' | 'INVESTISSEMENT' | 'APPORT' = typeMap[operationType];
      if (suggestion) {
        if (suggestion.type === 'INVESTISSEMENT') finalType = 'INVESTISSEMENT';
        // Règle spéciale: si matériel (606) et montant élevé, forcer INVESTISSEMENT
        if (suggestion.compte === '606' && amount > 500) finalType = 'INVESTISSEMENT';
      }

      const dureeForForm = finalType === 'INVESTISSEMENT' ? (operationType === 'investissement' ? durée : 36) : undefined;

      const formData: ComptableFormData = {
        type: finalType,
        description: libelle,
        montant: amount,
        source_id: selectedPayment.accountCode as '5311' | '512' | '517',
        duree_amortissement: dureeForForm,
        serviceName: selectedPayment.serviceName,
      };

      // Transformer les données brutes en écriture comptable normalisée
      const ecriture: EcritureComptable = transformerFormulairEnEcriture(formData);

      // Valider l'équilibre
      if (ecriture.header.statut !== 'EQUILIBRE') {
        setErrorMessage(`❌ Écriture comptable déséquilibrée`);
        console.error('Écriture déséquilibrée:', ecriture);
        setIsSubmitting(false);
        return;
      }

      // Étape 3: Appliquer l'écriture à la base de données
      const success = await appliquerEcriture(ecriture);
      
      if (!success) {
        setErrorMessage(`❌ Erreur lors de l'application de l'écriture`);
        setIsSubmitting(false);
        return;
      }

      // Étape 4: Mettre à jour les soldes du context
      const accountCode = selectedPayment.accountCode as '5311' | '512' | '517';
      if (operationType === 'apport') {
        ajouterMontant(accountCode, amount);
      } else {
        soustraireMontant(accountCode, amount);
      }

      // Enregistrer l'opération dans le journal des flux (avec soldes avant/après)
      try {
        await saveToJournal({
          date: ecriture.ecriture.date,
          type: finalType,
          service: selectedPayment.serviceName || accountCode,
          montant: amount,
          reference: 'SAISIE_COMPTABLE',
          cashBefore,
          cashAfter,
          digitalBefore,
          digitalAfter,
          note: libelle,
        });
      } catch (journalErr) {
        console.warn('Could not save to journal:', journalErr);
      }

      // Log & quick alert for before/after verification (helpful for debugging and user feedback)
      console.info('[SaisieComptable] Soldes avant/après', { cashBefore, cashAfter, digitalBefore, digitalAfter });
      try {
        // also show a non-blocking visual confirmation to the user
        alert(`Soldes mis à jour\nCAISSE avant: ${cashBefore} -> après: ${cashAfter}\nDIGITAL avant: ${digitalBefore} -> après: ${digitalAfter}`);
      } catch (e) { /* ignore alert failures */ }
      // Succès: afficher un résumé avec les détails de l'écriture
      let message = `✅ Opération enregistrée avec succès!\n\n`;
      message += `📋 ${ecriture.ecriture.libelle}\n`;
      message += `📅 ${ecriture.ecriture.date}\n`;
      message += `📊 Journal: ${ecriture.header.journal}\n`;
      message += `💰 Montant: ${amount.toFixed(2)} ${settings.currency_symbol}\n`;
      
      if (ecriture.plan_amortissement) {
        message += `\n📈 Plan d'Amortissement:\n`;
        message += `   • Durée: ${ecriture.plan_amortissement.fin}\n`;
        message += `   • Dotation annuelle: ${ecriture.plan_amortissement.dotation_annuelle.toFixed(2)} ${settings.currency_symbol}\n`;
      }

      message += `\n💾 Les soldes ont été mis à jour automatiquement.`;

      alert(message);

      // Réinitialiser le formulaire
      setOperationType('dépense');
      setMontant('');
      setLibelle('');
      setSelectedPayment({ accountCode: '5311' });
      setDurée(36); // Réinitialiser à 36 mois par défaut
      setErrorMessage('');
    } catch (err) {
      console.error('Erreur traitement écriture:', err);
      setErrorMessage(`❌ ${(err as any).message || 'Impossible d\'enregistrer l\'opération'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AppLayout title="Saisie Comptable">
      {/* Note: ErrorOverlay est géré globalement dans App.tsx */}
      
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-4">
        <div className="max-w-2xl w-full bg-white shadow-2xl rounded-2xl overflow-hidden">
          {/* Header */}
          <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gradient-to-r from-blue-50 to-white">
            <h2 className="text-3xl font-bold text-gray-800">Nouvelle Opération</h2>
            <button
              onClick={() => navigate(-1)}
              className="text-gray-400 hover:text-gray-600 text-2xl transition-colors"
            >
              ×
            </button>
          </div>

          {/* Tabs Segmentés */}
          <div className="flex p-2 bg-gray-50 m-6 rounded-xl gap-1 border border-gray-200">
            {(['dépense', 'investissement', 'apport'] as OperationType[]).map((type) => (
              <button
                key={type}
                onClick={() => setOperationType(type)}
                className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                  operationType === type
                    ? 'bg-white shadow-md text-blue-600 font-semibold'
                    : 'text-gray-600 hover:bg-white/50'
                }`}
              >
                {type.charAt(0).toUpperCase() + type.slice(1)}
              </button>
            ))}
          </div>

          {/* Top balances panel removed per minimalist design */}
          {/* Top balances panel (show real balances from FinanceProvider) */}
          <div className="px-10 pt-6">
            <div className="flex gap-4 mb-6 items-center">
              <div className="flex-1 p-4 bg-white/5 rounded-2xl border border-white/10 text-center">
                <p className="text-xs text-white/50">Disponible (Caisse)</p>
                <p className="text-xl font-bold text-[#D4AF37]">{(soldes['5311'] || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2 })} {settings.currency_symbol}</p>
              </div>
              <div className="flex-1 p-4 bg-white/5 rounded-2xl border border-white/10 text-center">
                <p className="text-xs text-white/50">Disponible (Banque)</p>
                <p className="text-xl font-bold text-[#D4AF37]">{(soldes['512'] || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2 })} {settings.currency_symbol}</p>
              </div>
              <div className="flex-1 p-4 bg-white/5 rounded-2xl border border-white/10 text-center">
                <p className="text-xs text-white/50">Disponible (Mobile)</p>
                <p className="text-xl font-bold text-[#D4AF37]">{(availableBalance || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2 })} {settings.currency_symbol}</p>
              </div>
              <div className="ml-4">
                <button
                  onClick={async () => {
                    try {
                      await rafraichirSoldes();
                      toast({ title: 'Soldes synchronisés depuis Paramètres' });
                    } catch (e) {
                      console.error('Force sync failed', e);
                      toast({ title: 'Erreur synchronisation', variant: 'destructive' });
                    }
                  }}
                  className="px-3 py-2 rounded-xl bg-[#D4AF37] text-[#0a192f] font-semibold"
                >
                  Forcer sync depuis Paramètres
                </button>
              </div>
            </div>
          </div>

          {/* Formulaire Central */}
          <div className="px-10 py-8 space-y-8">
            {/* Message d'erreur */}
            {errorMessage && (
              <div className="p-3 bg-red-100 border-l-4 border-red-600 rounded">
                <p className="text-red-800 font-semibold text-sm">{errorMessage}</p>
              </div>
            )}

            {/* Montant */}
            <div className="text-center">
              <label className="block text-xs font-bold text-gray-400 uppercase mb-4 tracking-wide">
                Montant ({settings.currency_symbol})
              </label>
              <input
                type="number"
                placeholder="0.00"
                value={montant}
                onChange={(e) => setMontant(e.target.value)}
                className="text-6xl font-extrabold text-center w-full focus:outline-none text-blue-600 bg-transparent border-b-2 border-blue-300 pb-2"
                inputMode="decimal"
              />
            </div>

            {/* Libellé */}
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase mb-2 tracking-wide">
                Libellé
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Pour quoi est-ce ? (ex: Achat Laptop ou Loyer Bureau...)"
                  value={libelle}
                  onChange={(e) => handleLibelleChange(e)}
                  className="w-full border-b-2 border-gray-200 p-3 text-lg focus:border-blue-500 transition-colors outline-none bg-transparent"
                />
                
                {/* Badge d'Intention IA */}
                {suggestion && (
                  <div className="absolute right-2 top-2 animate-bounce">
                    <span className="bg-gradient-to-r from-blue-600 to-blue-700 text-white text-[11px] px-3 py-1.5 rounded-full font-bold shadow-lg flex items-center gap-1 whitespace-nowrap">
                      <span className="text-sm">✨</span>
                      <span>{suggestion.label}</span>
                      <span className="text-blue-200 ml-1">(C-{suggestion.compte})</span>
                    </span>
                  </div>
                )}

                {/* Assistant Expert (IR4) */}
                {ir4Match && (
                  <div className="absolute left-0 top-full mt-3 w-full z-20">
                    <div className="p-3 bg-amber-50 border-l-4 border-amber-500 rounded text-sm">
                      <div className="flex items-center text-amber-800 font-bold mb-1">
                        📚 Référence Norme PCG 2026
                      </div>
                      <p className="text-amber-900">{ir4Match.message}</p>
                      <div className="mt-2 flex gap-2">
                        <button
                          onClick={() => applyIR4Suggestion(ir4Match)}
                          className="text-xs bg-amber-600 text-white px-2 py-1 rounded hover:bg-amber-700"
                        >
                          Appliquer le schéma comptable officiel
                        </button>
                        <button
                          onClick={() => setIr4Match(null)}
                          className="text-xs bg-gray-100 text-gray-800 px-2 py-1 rounded hover:bg-gray-200"
                        >
                          Ignorer
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Luxury pill payment source selector */}
            <div className="space-y-4">
              <label className="text-[#D4AF37] text-xs font-bold tracking-widest uppercase">💳 Source de Paiement</label>

              <div className="flex items-center gap-[15px]">
                <button
                              onClick={() => { 
                                setSelectedSource('caisse'); 
                                setSelectedPayment({ accountCode: '5311' }); 
                                try {
                                  const s = getSettings();
                                  const valeur = Number(soldes?.['5311'] || 0);
                                  localStorage.setItem('balance_5311', String(valeur));
                                  saveSettings({ ...s, caisse_5311: valeur } as any);
                                  try { window.dispatchEvent(new CustomEvent('financials-updated')); window.dispatchEvent(new CustomEvent('ledger-updated')); } catch(e){}
                                } catch (e) { console.warn('Sync caisse -> settings failed', e); }
                              }}
                  className={`flex-1 py-3 px-4 rounded-full border-2 transition-all flex items-center justify-center gap-2 font-bold ${selectedSource === 'caisse' ? 'border-[#D4AF37] bg-[#D4AF37]/10 shadow-[0_0_15px_rgba(212,175,55,0.3)] text-white' : 'border-gray-300 text-gray-500 hover:border-[#D4AF37]/50'}`}
                >
                  <span>💵</span> Caisse
                </button>

                <button
                  onClick={() => { 
                    setSelectedSource('banque'); 
                    setSelectedPayment({ accountCode: '5120' }); 
                    try {
                      const s = getSettings();
                      const valeur = Number(soldes?.['512'] || 0);
                      localStorage.setItem('balance_5120', String(valeur));
                      saveSettings({ ...s, banque_5120: valeur } as any);
                      try { window.dispatchEvent(new CustomEvent('financials-updated')); window.dispatchEvent(new CustomEvent('ledger-updated')); } catch(e){}
                    } catch (e) { console.warn('Sync banque -> settings failed', e); }
                  }}
                  className={`flex-1 py-3 px-4 rounded-full border-2 transition-all flex items-center justify-center gap-2 font-bold ${selectedSource === 'banque' ? 'border-[#D4AF37] bg-[#D4AF37]/10 shadow-[0_0_15px_rgba(212,175,55,0.3)] text-white' : 'border-gray-300 text-gray-500 hover:border-[#D4AF37]/50'}`}
                >
                  <span>🏦</span> Banque
                </button>

                <div className="flex-1 relative">
                  <button
                    onClick={() => { setSelectedSource('mobile'); setIsServiceMenuOpen(!isServiceMenuOpen); setSelectedPayment({ accountCode: '517', serviceName: selectedService?.service_id }); }}
                    className={`w-full py-3 px-4 rounded-full border-2 transition-all flex items-center justify-center gap-2 font-bold ${selectedSource === 'mobile' ? 'border-[#D4AF37] bg-[#D4AF37]/10 shadow-[0_0_15px_rgba(212,175,55,0.3)] text-white' : 'border-gray-300 text-gray-500 hover:border-[#D4AF37]/50'}`}
                  >
                    <span>📱</span> {selectedService ? selectedService.service_name : 'Mobile Money'}
                  </button>

                  {isServiceMenuOpen && (
                    <div className="absolute top-full mt-2 w-full bg-[#112240] border-2 border-[#D4AF37] rounded-2xl p-2 z-50 shadow-2xl">
                      <div className="grid grid-cols-1 gap-1">
                        {transferAccounts.map((service) => (
                          <button
                            key={service.id}
                            onClick={() => {
                              setSelectedService(service);
                              setIsServiceMenuOpen(false);
                              setSelectedPayment({ accountCode: '517', serviceName: service.service_id });
                              try {
                                const s = getSettings();
                                const valeur = Number(service.balance_digital || 0);
                                // store service balance in localStorage for quick access
                                localStorage.setItem(`balance_service_${service.service_id}`, String(valeur));
                                // also store a generic mobile balance key for Settings initial mobile field
                                localStorage.setItem('balance_517', String(valeur));
                                saveSettings({ ...s, mobile_selected_service: service.service_id, mobile_selected_balance: valeur } as any);
                                try { window.dispatchEvent(new CustomEvent('financials-updated')); window.dispatchEvent(new CustomEvent('ledger-updated')); } catch(e){}
                              } catch (e) { console.warn('Sync mobile service -> settings failed', e); }
                            }}
                            className="flex items-center gap-3 p-3 hover:bg-[#D4AF37]/20 rounded-xl transition-colors text-sm text-left"
                          >
                            <span className="font-semibold text-white">{service.service_name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Option Amortissement (Visible uniquement si Investissement) */}
            {operationType === 'investissement' && (
              <div className="bg-gradient-to-r from-blue-50 to-blue-100 p-4 rounded-xl border border-blue-200">
                <label className="block text-sm font-semibold text-blue-900 mb-4">
                  📅 Durée d'amortissement : {durée} mois ({(durée / 12).toFixed(1)} ans)
                </label>
                <input
                  type="range"
                  min="12"
                  max="120"
                  step="12"
                  value={durée}
                  onChange={(e) => setDurée(Number(e.target.value))}
                  className="w-full h-2 bg-blue-200 rounded-lg appearance-none cursor-pointer"
                />
                <div className="flex justify-between text-xs text-blue-700 mt-3 font-semibold px-1">
                  <span>1 an (12m)</span>
                  <span>5 ans (60m)</span>
                  <span>10 ans (120m)</span>
                </div>
                <div className="mt-3 text-xs text-blue-800 bg-white/50 p-2 rounded">
                  💡 Dotation mensuelle : <strong>{(parseFloat(montant || '0') / (durée / 12)).toFixed(2)}</strong> {settings.currency_symbol}
                </div>
              </div>
            )}
          </div>

          {/* Footer avec bouton Glow */}
          <div className="p-8 bg-gradient-to-t from-gray-50 to-white border-t border-gray-100">
            <button
              onClick={handleValidate}
              disabled={isSubmitting || !libelle.trim() || !montant || isSoldeInsuffisant}
              className={`w-full py-4 rounded-xl font-bold text-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${
                isSoldeInsuffisant
                  ? 'bg-red-600 text-white shadow-[0_0_30px_rgba(220,38,38,0.3)] hover:shadow-[0_0_40px_rgba(220,38,38,0.5)]'
                  : 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-[0_0_30px_rgba(37,99,235,0.3)] hover:shadow-[0_0_40px_rgba(37,99,235,0.5)] hover:scale-[1.01] active:scale-[0.99]'
              }`}
            >
              {isSoldeInsuffisant 
                ? '❌ Solde insuffisant' 
                : isSubmitting 
                ? '⏳ Validation en cours...' 
                : '✅ Valider l\'écriture'}
            </button>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

# 🔌 Guide d'Intégration - Phase 4.2

## Adaptations Requises pour Composants Existants

Après l'implémentation de la Phase 4.1 (transaction manager), les composants doivent être adaptés pour utiliser la nouvelle infrastructure.

---

## 1️⃣ SaisieComptable.tsx (PRIORITÉ HAUTE)

**Localisation**: `src/pages/SaisieComptable.tsx`

### Changements Requis

#### Import des nouvelles dépendances
```typescript
// Avant
import { useFinance } from '@/context/FinanceContext';
import { getAccountBalance, processAccountingTransaction } from '@/lib/storage';

// Après
import { useFinance } from '@/context/FinanceContext';
import { getAccountBalance, processAccountingTransaction } from '@/lib/storage';
import { 
  processSaleTransaction, 
  processDepositTransaction, 
  processWithdrawalTransaction,
  processInvestmentTransaction,
  generateTransactionReportLine
} from '@/utils/transactionManager';
import { 
  generateReceiptLine, 
  validateReportSummary 
} from '@/utils/reportGenerators';
```

#### Modification du handleSubmit (Form submission)
```typescript
// Avant
const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  
  if (!formData.type || !formData.montant || !formData.source) {
    setError('Tous les champs sont requis');
    return;
  }

  try {
    soustraireMontant(formData.source as any, formData.montant);
    // ... processus comptable
  } catch (err) {
    setError((err as any).message);
  }
};

// Après
const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  
  if (!formData.type || !formData.montant || !formData.source) {
    setError('Tous les champs sont requis');
    return;
  }

  try {
    // NOUVEAU: Validation avec règles métier 517
    if (formData.source === '517' && formData.service) {
      const validation = validateTransaction517(
        formData.type,
        formData.service,
        formData.montant,
        formData.currency || 'HTG'
      );

      if (!validation.valid) {
        setError(validation.message || 'Transaction refusée');
        return;
      }

      // NOUVEAU: Exécuter avec transaction manager
      let transactionLog;
      
      switch (formData.type.toLowerCase()) {
        case 'vente':
        case 'dépense':
          transactionLog = await processSaleTransaction({
            serviceId: formData.service as any,
            serviceName: getServiceName(formData.service),
            currency: formData.currency || 'HTG',
            amount: formData.montant,
            description: formData.libellé || formData.type,
            balanceAffected: 'digital'
          });
          break;

        case 'investissement':
          transactionLog = await processInvestmentTransaction({
            serviceId: formData.service as any,
            serviceName: getServiceName(formData.service),
            currency: formData.currency || 'HTG',
            amount: formData.montant,
            description: formData.libellé || formData.type,
            balanceAffected: 'digital'
          });
          break;

        case 'dépôt':
          transactionLog = await processDepositTransaction({
            serviceId: formData.service as any,
            serviceName: getServiceName(formData.service),
            currency: formData.currency || 'HTG',
            amount: formData.montant,
            description: formData.libellé || 'Dépôt',
            balanceAffected: 'both'
          });
          break;

        case 'retrait':
          transactionLog = await processWithdrawalTransaction({
            serviceId: formData.service as any,
            serviceName: getServiceName(formData.service),
            currency: formData.currency || 'HTG',
            amount: formData.montant,
            description: formData.libellé || 'Retrait',
            balanceAffected: 'both'
          });
          break;

        default:
          throw new Error(`Type de transaction inconnu: ${formData.type}`);
      }

      // NOUVEAU: Générer reçu avec détails service
      const receiptLine = generateTransactionReportLine(transactionLog);
      console.log('Receipt:\n', receiptLine);

      // ANCIEN: Processus comptable (gardé pour compatibilité)
      await processAccountingTransaction(formData);

    } else {
      // Comptes 5311/512: logique existante
      soustraireMontant(formData.source as any, formData.montant);
      await processAccountingTransaction(formData);
    }

    // Rafraîchir et réinitialiser
    await rafraichirSoldes();
    setFormData(initialFormData);
    setSuccess('Transaction enregistrée avec succès');
    setTimeout(() => setSuccess(''), 3000);

  } catch (err) {
    setError((err as any).message);
    console.error('Transaction failed:', err);
  }
};

// Fonction helper pour obtenir le nom du service
const getServiceName = (serviceId: string): string => {
  const account = transferAccounts.find(a => a.service_id === serviceId);
  return account?.service_name || serviceId;
};
```

#### Validation côté formulaire (Real-time)
```typescript
// Avant
const handleSourceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
  setFormData(prev => ({...prev, source: e.target.value}));
};

// Après
const handleSourceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
  const newSource = e.target.value;
  setFormData(prev => ({...prev, source: newSource}));
  
  // NOUVEAU: Afficher validations en temps réel
  if (newSource === '517' && formData.type && formData.montant) {
    const validation = validateTransaction517(
      formData.type,
      formData.service,
      formData.montant,
      formData.currency || 'HTG'
    );
    
    if (!validation.valid) {
      setValidationWarning(validation.message);
    } else {
      setValidationWarning('');
    }
  }
};

// Similaire pour handleTypeChange et handleMontantChange
const handleMontantChange = (e: React.ChangeEvent<HTMLInputElement>) => {
  const newAmount = parseFloat(e.target.value) || 0;
  setFormData(prev => ({...prev, montant: newAmount}));
  
  // NOUVEAU: Revalider si tous les champs sont remplis
  if (formData.source === '517' && formData.type) {
    const validation = validateTransaction517(
      formData.type,
      formData.service,
      newAmount,
      formData.currency || 'HTG'
    );
    
    if (!validation.valid) {
      setValidationWarning(validation.message);
    } else {
      setValidationWarning('');
    }
  }
};
```

#### Affichage des messages de validation
```typescript
// Dans le JSX du formulaire, ajouter:
<div className="mt-4">
  {validationWarning && (
    <div className="p-3 bg-yellow-100 border border-yellow-400 rounded text-yellow-800">
      ⚠️ {validationWarning}
    </div>
  )}
  
  {error && (
    <div className="p-3 bg-red-100 border border-red-400 rounded text-red-800">
      ❌ {error}
    </div>
  )}
  
  {success && (
    <div className="p-3 bg-green-100 border border-green-400 rounded text-green-800">
      ✅ {success}
    </div>
  )}
</div>

// Ajouter aussi un affichage de la balance disponible:
{formData.source === '517' && formData.service && (
  <div className="mt-3 p-2 bg-blue-50 rounded">
    <p className="text-sm text-gray-600">
      💳 Solde numérique disponible: 
      <strong> {selectedAccount?.balance_digital.toFixed(2)} {selectedAccount?.currency}</strong>
    </p>
  </div>
)}
```

---

## 2️⃣ TransferForm.tsx (PRIORITÉ HAUTE)

**Localisation**: `src/components/TransferForm.tsx`

### Changements Requis

#### Validation au moment de la soumission
```typescript
// Avant
const handleSubmit = async () => {
  // Logique de transfert
};

// Après
const handleSubmit = async () => {
  // Valider avec les nouvelles règles
  const validation = validateTransaction517(
    'dépôt',  // ou 'retrait'
    selectedService,
    amount,
    account.currency
  );

  if (!validation.valid) {
    setError(validation.message);
    return;
  }

  // Exécuter le transfert
  try {
    if (transferType === 'deposit') {
      await processDepositTransaction({
        serviceId: selectedService,
        serviceName: account.service_name,
        currency: account.currency,
        amount,
        description: `Dépôt vers ${account.service_name}`,
        balanceAffected: 'both'
      });
    } else {
      await processWithdrawalTransaction({
        serviceId: selectedService,
        serviceName: account.service_name,
        currency: account.currency,
        amount,
        description: `Retrait depuis ${account.service_name}`,
        balanceAffected: 'both'
      });
    }

    // Générer reçu
    const receiptLine = generateTransactionReportLine(transactionLog);
    
    // Réinitialiser
    setAmount(0);
    setError('');
    setSuccess('Transfert effectué avec succès');
    
  } catch (err) {
    setError((err as any).message);
  }
};
```

---

## 3️⃣ PDF Generation (pdf.ts) (PRIORITÉ MOYENNE)

**Localisation**: `src/lib/pdf.ts`

### Changements Requis

#### Importer les nouveaux générateurs
```typescript
// Ajouter en haut du fichier
import { 
  generateReceiptLine, 
  validateReceiptCurrency,
  generateReportSummary,
  formatReportSummaryForDisplay
} from '@/utils/reportGenerators';
import { generateTransactionReportLine } from '@/utils/transactionManager';
```

#### Modifier generateOperationReceipt()
```typescript
// Avant
export const generateOperationReceipt = (op: any): jsPDF => {
  const doc = createDoc();
  addHeader(doc, 'Reçu d\'opération');
  
  // Détails génériques
  doc.setFontSize(12);
  doc.text(`Montant: ${op.amount} G`, 20, 80);
  doc.text(`Type: ${op.type}`, 20, 90);
  
  return doc;
};

// Après
export const generateOperationReceipt = (op: any): jsPDF => {
  const doc = createDoc();
  addHeader(doc, 'Reçu d\'opération');
  
  // NOUVEAU: Récupérer détails du service
  const account = transferAccounts.find(a => a.service_id === op.service_id);
  
  if (!account) {
    throw new Error(`Account not found for service ${op.service_id}`);
  }
  
  // NOUVEAU: Valider la devise
  const currencyValidation = validateReceiptCurrency(
    account.currency,
    { serviceName: account.service_name, currency: account.currency }
  );
  
  if (!currencyValidation.isValid) {
    console.warn('[PDF]', currencyValidation.warning);
  }
  
  // NOUVEAU: Générer ligne formatée
  const receiptLineDetails = {
    transactionType: op.type,
    serviceName: account.service_name,
    serviceCurrency: account.currency,
    currencySymbol: getCurrencySymbol(account.currency),
    amount: op.amount,
    balanceAffected: op.balanceAffected || 'digital',
    timestamp: op.date || new Date().toISOString(),
    description: op.description || op.libellé
  };
  
  const receiptLine = generateReceiptLine(receiptLineDetails);
  
  // Ajouter au PDF
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(receiptLine.split('\n'), 20, 80);
  
  return doc;
};

// Helper function
const getCurrencySymbol = (currency: string): string => {
  const symbols: Record<string, string> = {
    'HTG': 'G',
    'USD': '$',
    'EUR': '€',
    'CAD': 'C$',
  };
  return symbols[currency] || currency;
};
```

---

## 4️⃣ OperationForm.tsx (PRIORITÉ MOYENNE)

**Localisation**: `src/components/OperationForm.tsx`

### Changements Requis

#### Valider en temps réel
```typescript
// Ajouter validation onChange des champs critiques
const handleAmountChange = (value: number) => {
  setAmount(value);
  
  // NOUVEAU
  if (source === '517' && service && type) {
    const validation = validateTransaction517(type, service, value, 'HTG');
    if (!validation.valid) {
      setFieldError('amount', validation.message);
    } else {
      setFieldError('amount', '');
    }
  }
};
```

---

## 5️⃣ Storage.ts (PRIORITÉ MOYENNE)

**Localisation**: `src/lib/storage.ts`

### Changements Requis

#### Enregistrer le type de balance dans le journal comptable
```typescript
// Dans processAccountingTransaction()
const entry = {
  // ... champs existants
  
  // NOUVEAU: Enregistrer quel balance a été affecté
  balance_affected: validation.balanceType,  // 'digital' | 'cash' | 'both'
  
  // NOUVEAU: Enregistrer le service utilisé
  service_used: formData.service,
  
  // NOUVEAU: Enregistrer le type de transaction 517
  transaction_type_517: formData.type,  // 'vente', 'dépôt', etc.
};

// Enregistrer dans le journal
await createAccountingEntry(entry);
```

---

## 🧪 Plan de Test Intégration

### Test 1: Vente Normal
```
Passos:
1. Ouvrir SaisieComptable
2. Remplir: Type=Vente, Service=Moncash, Montant=500
3. Cliquer Submit
4. Vérifier: ✅ balance_digital(Moncash) -= 500
5. Vérifier: ✅ Reçu affiché
```

### Test 2: Validation Temps Réel
```
Passos:
1. Remplir Montant = 999999 (hors limites)
2. Vérifier: ⚠️ Message d'avertissement s'affiche
3. Montant = 100
4. Vérifier: ✅ Message disparaît
```

### Test 3: Dépôt (Transfert)
```
Passos:
1. Service Zelle: digital=5000, cash=0
2. Type=Dépôt, Montant=2000
3. Submit
4. Vérifier: ✅ Zelle digital=3000, cash=2000
```

### Test 4: Devise Incorrecte
```
Passos:
1. Créer transaction en USD
2. Service utilise HTG
3. Vérifier: ❌ Erreur devise
```

---

## 📋 Checklist d'Implémentation

- [ ] SaisieComptable: Imports ajoutés
- [ ] SaisieComptable: handleSubmit modifié
- [ ] SaisieComptable: Validation temps réel
- [ ] SaisieComptable: Messages d'erreur affichés
- [ ] TransferForm: Validation intégrée
- [ ] TransferForm: Receipt generation
- [ ] PDF: generateOperationReceipt() amélioré
- [ ] PDF: getCurrencySymbol() ajouté
- [ ] OperationForm: Validation temps réel
- [ ] Storage: Balance affected enregistré
- [ ] Tests: Tous les scenarios passent
- [ ] Documentation: Guide utilisateur à jour

---

## 🔍 Dépannage

### Erreur: "validateTransaction517 is undefined"
**Solution**: S'assurer que `validateTransaction517` est bien exporté de FinanceContext
```typescript
const { validateTransaction517, transferAccounts } = useFinance();
```

### Erreur: "Service not found"
**Solution**: Vérifier que le serviceId est bien défini et existe dans transferAccounts
```typescript
console.log('Available services:', transferAccounts.map(a => a.service_id));
```

### Reçu ne s'affiche pas
**Solution**: Vérifier que transactionLog est bien retourné par la fonction
```typescript
const log = await processSaleTransaction(...);
console.log('Transaction Log:', log);
const line = generateTransactionReportLine(log);
```

---

## 📞 Support

Pour des questions sur l'intégration, consulter:
- `PHASE_4_TRANSACTION_UNIFICATION.md` - Documentation architecturale
- `src/utils/transactionManager.ts` - Exemples dans les commentaires
- `src/context/FinanceContext.tsx` - Implémentation de validateTransaction517()

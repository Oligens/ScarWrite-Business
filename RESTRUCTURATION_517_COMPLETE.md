# Restructuration du Module "Comptes de Transfert (517)"

## 📋 Vue d'ensemble de l'implémentation

Le système d'enregistrement des comptes Mobile Money (517) a été restructuré pour supporter plusieurs services avec séparation stricte entre les soldes numériques et les soldes cash.

---

## 1. Architecture des Données

### Interface TransferAccount (database.ts)
```typescript
interface TransferAccount {
  id: string;                    // Format: 'transfer_zelle', 'transfer_moncash'
  service_id: TransferType;      // 'zelle' | 'moncash' | 'natcash' | etc.
  service_name: string;          // Nom lisible (ex: "Zelle", "MonCash")
  balance_digital: number;       // 📱 Argent strictement numérique
  balance_cash: number;          // 💵 Argent liquide lié au point de service
  currency: string;              // HTG | USD | EUR | CAD (modifiable)
  created_at: string;
  updated_at: string;
}
```

### Schéma Dexie (v12)
- Table `transfer_accounts` ajoutée à la base de données
- Index primaire: `service_id`
- Historique des modifications: champs `created_at`, `updated_at`

---

## 2. Gestion des Comptes (transferAccountManager.ts)

Nouveau module utilitaire pour opérations sur les comptes:

### Fonctions principales:
- `initializeDefaultTransferAccounts()` - Crée les comptes par défaut au premier lancement
- `getAllTransferAccounts()` - Récupère tous les comptes
- `getTransferAccountById(id)` - Obtient un compte spécifique
- `updateTransferAccount(id, updates)` - Met à jour un compte
- `updateDigitalBalance(serviceId, amount, 'add'|'subtract')` - Gère le solde numérique
- `updateCashBalance(serviceId, amount, 'add'|'subtract')` - Gère le solde cash

### Règle d'or:
```typescript
// Les opérations commerciales impactent UNIQUEMENT balance_digital
const op = { serviceId: 'moncash', amount: 500 };
await updateDigitalBalance(op.serviceId, op.amount, 'subtract');  // ✅ Autorisé

// balance_cash ne change que lors de transferts internes
await updateCashBalance(op.serviceId, op.amount, 'add');  // ⚠️ Transfert interne uniquement
```

---

## 3. Contexte Financier Amélioré (FinanceContext.tsx)

### État étendu:
```typescript
interface FinanceState {
  soldes: { '5311': number; '512': number; '517': number };      // Totaux historiques
  transferAccounts: TransferAccount[];                            // Nouveaux comptes détaillés
  verifierSolde: (type, montant, source, serviceId?) => Result;  // Signature mise à jour
  updateTransferAccounts: () => Promise<void>;                   // Rafraîchissement manuel
}
```

### Logique de vérification pour 517:
```typescript
// Vérification pour les comptes Mobile Money
const result = verifierSolde('transfert', 500, '517', 'moncash');
// → Valide uniquement si: transferAccounts[moncash].balance_digital >= 500
// → Cash balance IGNORÉE pour la validation des opérations
```

---

## 4. Interface de Configuration (TransferAccountsConfig.tsx)

Nouveau composant React pour la section **"⚖️ Configuration Comptable Initiale"**

### Fonctionnalités:
✅ Tableau dynamique pour tous les services (7 lignes)
✅ Colonnes: Nom du Service | Solde Numérique 📱 | Solde Cash 💵 | Devise
✅ Mode édition/affichage avec boutons Modifier/Enregistrer
✅ Affichage des totaux en temps réel
✅ Validation stricte du bilan
✅ Sélecteur de devise par service (HTG/USD/EUR/CAD)

### Règle d'affichage:
```
Solde Numérique: 1000 HTG (impacté par les opérations)
Solde Cash:      500 HTG  (inchangé sauf transferts internes)
─────────────────────────
TOTAL:          1500 HTG
```

---

## 5. Sélecteur de Paiement Amélioré (PaymentSelector.tsx)

### Améliorations:
✅ Affichage du solde numérique en temps réel pour chaque compte
✅ Icônes distinctives (💵 Caisse, 🏦 Banque, 📱 Mobile Money)
✅ Pour 517: dropdown avec soldes individuels par service
✅ Devise affichée pour chaque service

### Format du dropdown:
```
Zelle - 1500.00 HTG
MonCash - 2000.00 HTG
NatCash - 800.00 HTG
...
```

---

## 6. Validation et Sécurité (SaisieComptable.tsx)

### Règle d'or appliquée:
```typescript
// ❌ REFUSÉ: Utiliser le cash associé pour une opération 517
if (selectedPayment.accountCode === '517') {
  const account = transferAccounts.find(a => a.service_id === serviceName);
  // Vérification: account.balance_digital >= montant
  // Cache balance IGNORÉ
}
```

### Messages d'erreur spécifiques:
```
✅ Dépense via Banque (5311): "Solde insuffisant. Disponible: 250.00 HTG"
✅ Dépense via MonCash (517): "🚫 Solde Numérique insuffisant sur MonCash. 
                                Le cash associe ne peut pas etre utilise 
                                pour cette operation."
```

---

## 7. Flux de Données Complet

### Opération Commerciale (ex: Vente via MonCash)
```
1. Utilisateur saisit: Libellé + Montant (500 HTG) + Service (MonCash)
                       ↓
2. SaisieComptable appelle:
   verifierSolde('transfert', 500, '517', 'moncash')
                       ↓
3. FinanceContext vérifie:
   transferAccounts[moncash].balance_digital >= 500
   (balance_cash = IGNORÉE)
                       ↓
4. Si ✅ Valide:
   - Crée l'écriture comptable (débit 701, crédit 517)
   - Appelle updateDigitalBalance('moncash', 500, 'subtract')
   - Balance_digital passe de 2000 à 1500 HTG
   - Balance_cash INCHANGÉE
                       ↓
5. PaymentSelector affiche:
   MonCash: 1500.00 HTG (balance_digital nouvelle)
```

### Transfert Interne (ex: Dépôt MonCash → Banque)
```
1. Utilisateur initie un dépôt (500 HTG) de MonCash
                       ↓
2. Logique de transfert (à implémenter):
   - updateDigitalBalance('moncash', 500, 'subtract')   // -500 numérique
   - updateCashBalance('moncash', 500, 'add')          // +500 cash
   - ajouterMontant('512', 500)                         // +500 banque
   - Solde numérique et cash se rééquilibrent
```

---

## 8. Implémentation Technique

### Fichiers créés:
- `src/utils/transferAccountManager.ts` - Gestion des comptes
- `src/components/TransferAccountsConfig.tsx` - UI configuration
- `src/utils/__tests__/transferAccountManager.test.ts` (recommandé)

### Fichiers modifiés:
- `src/lib/database.ts` - Interface + table Dexie v12
- `src/context/FinanceContext.tsx` - Nouvelles props et logique
- `src/components/PaymentSelector.tsx` - Affichage soldes numériques
- `src/pages/SaisieComptable.tsx` - Validation 517 stricte

### Imports critiques:
```typescript
import { useFinance } from '@/context/FinanceContext';  // Accès aux comptes
import { updateDigitalBalance } from '@/utils/transferAccountManager';  // Opérations
import type { TransferAccount } from '@/lib/database';  // Types
```

---

## 9. Tests Recommandés

### Unit tests (transferAccountManager.test.ts)
```typescript
describe('updateDigitalBalance', () => {
  it('should subtract from digital balance', async () => {
    await updateDigitalBalance('moncash', 100, 'subtract');
    const account = await getTransferAccountById('transfer_moncash');
    expect(account.balance_digital).toBe(1900);  // 2000 - 100
  });

  it('should reject if balance insufficient', async () => {
    await expect(updateDigitalBalance('moncash', 5000, 'subtract'))
      .rejects.toThrow('Insufficient digital balance');
  });
});
```

### Integration tests (SaisieComptable)
- Vente via MonCash → balance_digital doit diminuer
- Cash balance doit rester INCHANGÉ
- PaymentSelector doit afficher le nouveau solde en temps réel

---

## 10. Déploiement et Activation

### Étapes de mise en production:
1. ✅ Dexie schéma v12 (auto-migration lors du premier chargement)
2. ✅ Initialisation des comptes par défaut (7 services)
3. ✅ FinanceContext propagation des nouveaux objets
4. ✅ Configuration initiale → Affecter les soldes initiaux par service
5. ✅ SaisieComptable → Tester avec montants > balance_digital pour valider refus

### Vérification de conformité:
```bash
# TypeScript check
npx tsc --noEmit --skipLibCheck

# Run tests
npm run test

# Visual check
npm run dev  # Démarrer dev server
# Naviguer vers Configuration → Solde Mobile Money (517)
# Éditer les soldes, vérifier synchronisation temps réel
```

---

## 11. Points d'Extension Future

### À implémenter ensuite:
- [ ] Transfert interne (Retrait/Dépôt/Transfert entre services)
- [ ] Rapport de conformité (bilan balance_digital vs balance_cash)
- [ ] Synchronisation avec APIs externes (MonCash API, Zelle API)
- [ ] Audit trail pour chaque opération 517
- [ ] Export/Import de configuration pour multi-site

---

**Notes finales:**
- Le système est **backward compatible** (517 global balance reste intact)
- La rule "digital-only pour opérations" est **strictement appliquée**
- Les messages d'erreur sont **localisés en français**
- Le code suit la convention **path alias @/** du projet

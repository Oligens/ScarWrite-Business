# 📱 Configuration Mobile Money (517) - Nouvelle Architecture

**Date:** 29 janvier 2026  
**Version:** 2.0  
**État:** ✅ Complet et intégré

---

## 🎯 Objectif

Réorganiser la gestion du compte Mobile Money (517) directement dans la **Configuration Comptable Initiale** avec:
- Support multi-service (Zelle, MonCash, NatCash, etc.)
- Soldes séparés: **Numérique** et **Cash** par service
- Devise configurable par service
- Validation intégrée: **Total Actifs = Total Passifs**

---

## 📋 Structure de la Configuration

### Page: Paramètres (`/settings`)

#### Section 1️⃣: Configuration Comptable Initiale
```
⚖️ Configuration Comptable Initiale
├── Fonds de Départ
│   ├── Capital Initial (101)
│   └── BNR Exercice Précédent (110)
│
├── Disponibilités Initiales
│   ├── Solde Caisse Espèces (5311)
│   ├── Solde Banque Initial (512)
│   └── Solde Mobile Money Initial (517)
│       └── ⚠️ "Somme de Zelle, MonCash, NatCash, etc."
│
└── Validation: Total Actifs = Total Passifs
    └── Bouton: Enregistrer la Configuration Initiale
```

#### Section 2️⃣: Configuration des Services de Transfert (517)
```
💳 Configuration des Services de Transfert (517)
├── Service 1: Zelle
│   ├── Solde Numérique: [input]
│   ├── Solde Cash: [input]
│   ├── Devise: [HTG | USD | EUR | CAD]
│   └── Actions: [Modifier | Valider | Annuler]
├── Service 2: MonCash
├── Service 3: NatCash
├── Service 4: Cam Transfert
├── Service 5: Western Union
├── Service 6: MoneyGram
└── Service 7: Autre

Total Numérique: XXX.XX
Total Cash: XXX.XX
Total 517: XXX.XX (Numérique + Cash)
```

---

## 🔄 Logique d'Opérations

### Règle Fondamentale
> **Seul le solde NUMÉRIQUE est utilisé pour les opérations comptables.**  
> Le solde CASH est un réserve physique non-utilisable pour les transactions.

### Scénarios d'Opération

#### ✅ Vente de Produit/Service
```
Opération: Vente via MonCash (montant 1000 HTG)
├─ Vérification: balance_digital >= 1000 ✓
├─ Action: Décrémenter balance_digital de 1000
└─ Écriture: Dr. 517 (MonCash) / Cr. Vente
```

#### ✅ Achat/Dépense
```
Opération: Paiement fournisseur via Zelle (montant 500 USD)
├─ Vérification: balance_digital (Zelle) >= 500 USD ✓
├─ Action: Décrémenter balance_digital de 500
└─ Écriture: Dr. Dépense / Cr. 517 (Zelle)
```

#### ✅ Investissement
```
Opération: Investissement via Western Union (montant 2000 HTG)
├─ Vérification: balance_digital (WU) >= 2000 HTG ✓
├─ Action: Décrémenter balance_digital de 2000
└─ Écriture: Dr. Immobilisation / Cr. 517 (WU)
```

#### ✅ Retrait du Cash
```
Opération: Convertir Numérique → Cash
├─ Vérification: balance_digital >= montant
├─ Action: balance_digital -= montant
├─ Action: balance_cash += montant
└─ Écriture: Dr. 5311 (Caisse) / Cr. 517
```

#### ✅ Dépôt en Numérique
```
Opération: Convertir Cash → Numérique
├─ Vérification: balance_cash >= montant
├─ Action: balance_cash -= montant
├─ Action: balance_digital += montant
└─ Écriture: Dr. 517 / Cr. 5311 (Caisse)
```

#### ✅ Transfert Inter-Services
```
Opération: Zelle → MonCash (montant 100 USD)
├─ Vérification: Zelle.balance_digital >= 100 USD ✓
├─ Action: Zelle.balance_digital -= 100
├─ Action: MonCash.balance_digital += 100 (même devise)
└─ Écriture: Dr. 517 (MonCash) / Cr. 517 (Zelle)
```

---

## 🚫 Erreurs Bloquantes

### ❌ Cas 1: Solde Numérique Insuffisant
```
Opération: Vente via MonCash (1000 HTG)
Balance disponible: 500 HTG (numérique)
Erreur: "🚫 Solde Numérique insuffisant sur MonCash. 
         Le cash associé ne peut pas être utilisé pour cette opération."
```

### ❌ Cas 2: Total 517 ≠ Somme des Services
```
Configuration Initiale:
  Solde Mobile Money (517): 5000 HTG
Configuration Détaillée Services:
  Zelle: 1000 digital + 500 cash = 1500
  MonCash: 1000 digital + 1000 cash = 2000
  Total: 3500 HTG ≠ 5000 HTG
Avertissement: "Vérifiez la cohérence des totaux"
```

### ❌ Cas 3: Total Actifs ≠ Total Passifs
```
Fonds: Capital 5000 + BNR 1000 = 6000
Disponibilités: Cash 1000 + Banque 2000 + Mobile 1000 = 4000
Total Actifs (4000) ≠ Total Passifs (6000)
Erreur: "Total Actifs ≠ Total Passifs. Vérifiez les montants."
```

---

## 📊 Validation Comptable

### ✅ Formule d'Équilibre
```
Total Actifs = Cash (5311) + Banque (512) + Mobile Money (517)
Total Passifs = Capital Social (101) + BNR (110)

Condition: Total Actifs = Total Passifs (avec tolérance 0.01)
```

### ✅ Cohérence Mobile Money
```
Somme des Services = Zelle + MonCash + NatCash + ... (toutes devises HTG)
Condition: Somme des Services = Solde Mobile Money (517)

Note: Convertir toutes les devises en devise de référence (HTG)
```

---

## 🔧 Implémentation Technique

### Composants Impliqués

#### 1. **MobileMoneyInitialConfig.tsx** (NEW)
```tsx
// Affichage table interactive avec:
- Édition en ligne des balances numériques et cash
- Sélecteur devise par service
- Totaux automatiques
- Boutons Modifier/Valider/Annuler

Props: None
State: 
  - accounts: TransferAccount[]
  - editingId: string | null
  - editValues: Record<string, ...>
```

#### 2. **transferAccountManager.ts** (ENHANCED)
```ts
// Nouvelles fonctions:
- getTotalMobileMoneyBalance(): {digital, cash, total}

// Fonctions existantes:
- initializeDefaultTransferAccounts()
- getAllTransferAccounts()
- updateTransferAccount()
- updateDigitalBalance()
- updateCashBalance()
```

#### 3. **FinanceContext.tsx** (EXISTING)
```tsx
// Hook useFinance() retourne:
- transferAccounts: TransferAccount[]
- updateTransferAccounts: () => Promise<void>
- verifierSolde(): avec support serviceId pour 517
```

#### 4. **Settings.tsx** (MODIFIED)
```tsx
// Intégration:
- Import MobileMoneyInitialConfig
- Affiche section Configuration Comptable Initiale
- Appel handleSaveInitialConfiguration()
  - Crée écritures d'ouverture
  - Initialise transfer_accounts (DB v12)
```

### Database Schema (Dexie v12)

```ts
interface TransferAccount {
  id: string;                    // transfer_zelle, transfer_moncash, etc.
  service_id: TransferType;      // zelle | moncash | natcash | ...
  service_name: string;          // Zelle, MonCash, etc.
  balance_digital: number;       // Solde utilisable (opérations)
  balance_cash: number;          // Réserve cash (non utilisable)
  currency: string;              // HTG, USD, EUR, CAD, etc.
  created_at: string;            // ISO date
  updated_at: string;            // ISO date
}

Table: transfer_accounts
Index: id, service_id, created_at, updated_at
```

---

## 🔐 Sécurité et Validation

### ✅ Avant Chaque Opération
```
1. Charger account via getAllTransferAccounts()
2. Vérifier: account.balance_digital >= montant_operation
3. Si INSUFFISANT → Afficher erreur avec montant manquant
4. Si OK → Exécuter updateDigitalBalance('subtract')
5. Persister écriture comptable (transaction)
```

### ✅ Événements Déclencheurs
```
- Sauvegarde Configuration Initiale
  → initializeDefaultTransferAccounts()
  → createAccountingTransaction(opening_entries)
  
- Opération depuis SaisieComptable
  → verifierSolde(type, montant, serviceId)
  → updateDigitalBalance() or updateCashBalance()
  
- Modification Settings
  → updateTransferAccount()
  → window.dispatchEvent('financials-updated')
```

---

## 📝 Checklist d'Implémentation

- ✅ Interface MobileMoneyInitialConfig.tsx créée
- ✅ Fonction getTotalMobileMoneyBalance() ajoutée
- ✅ Settings.tsx intégration complète
- ✅ Validation Total Actifs = Total Passifs
- ✅ Support multi-devise par service
- ✅ Table éditable en ligne
- ✅ Appel initializeDefaultTransferAccounts() au save
- ✅ TypeScript compilation 100% ✓
- ⏳ Tests unitaires (à venir)
- ⏳ Tests UI (à venir)

---

## 🎨 Aperçu Visuel

```
┌─────────────────────────────────────────────────────────────┐
│ ⚖️ Configuration Comptable Initiale                         │
├──────────────────────────────────────────────────────────────┤
│ Fonds de Départ          │ Disponibilités Initiales        │
│ ├─ Capital: [1000000]    │ ├─ Caisse: [500000]             │
│ └─ BNR: [0]              │ ├─ Banque: [1000000]            │
│                          │ └─ Mobile Money 517: [1000000]  │
│ Validation: ✅ OK                                           │
│ [Enregistrer la Configuration Initiale]                     │
└──────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│ 💳 Configuration des Services de Transfert (517)            │
├──────────────────────────────────────────────────────────────┤
│ Service    │ Numérique  │ Cash      │ Devise │ Actions      │
├────────────┼────────────┼───────────┼────────┼──────────────┤
│ 💜 Zelle   │ 200000     │ 50000     │ HTG    │ [Modifier]   │
│ 🟠 MonCash │ 300000     │ 100000    │ HTG    │ [Modifier]   │
│ 🟢 NatCash │ 200000     │ 100000    │ HTG    │ [Modifier]   │
│ ⚫ Cam Tr.  │ 150000     │ 50000     │ HTG    │ [Modifier]   │
│ 🟡 West.U. │ 100000     │ 0         │ USD    │ [Modifier]   │
│ 🔴 MoneyG. │ 50000      │ 50000     │ USD    │ [Modifier]   │
│ ⚪ Autre    │ 0          │ 0         │ HTG    │ [Modifier]   │
├────────────┼────────────┼───────────┼────────┼──────────────┤
│ TOTAL      │ 1000000    │ 350000    │        │ TOTAL: 1350K │
└──────────────────────────────────────────────────────────────┘
```

---

## 📖 Exemples de Configuration

### Exemple 1: Petite Entreprise (HTG)
```
Configuration Initiale:
├─ Capital: 500,000 HTG
├─ BNR: 0
└─ Mobile Money: 500,000 HTG

Répartition Services (517):
├─ MonCash: 300,000 (numérique) + 100,000 (cash)
├─ Zelle: 50,000 (numérique) + 50,000 (cash)
└─ Autre: 0 + 0

Total: 500,000 ✓
```

### Exemple 2: Multidevises (HTG + USD)
```
Configuration Initiale:
├─ Capital: 1,000,000 HTG
├─ BNR: 0
└─ Mobile Money: 1,000,000 HTG

Répartition Services (517):
├─ MonCash: 500,000 HTG (numérique) + 200,000 HTG (cash)
├─ Western Union: 200 USD (numérique) + 0 (cash)
│  [Équivalent HTG: ~20,000 HTG]
└─ Zelle: 279,800 HTG (numérique) + 0 (cash)

Total: 1,000,000 HTG ✓ (conversion USD → HTG)
```

---

## 🚀 Prochaines Étapes

1. **Tests Unitaires** - Valider la logique operationnelle
2. **Tests UI** - Vérifier l'affichage et l'interaction
3. **Tests E2E** - Opérations complètes (vente, achat, retrait, etc.)
4. **Documentation Utilisateur** - Guide pour les utilisateurs finaux
5. **Optimisations Visuelles** - Ajuster le design selon retours

---

**Dernière mise à jour:** 29 janvier 2026  
**Responsable:** AI Assistant

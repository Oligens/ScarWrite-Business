# 🔍 AUDIT STRUCTURE - FICHIERS À VÉRIFIER PHASE 4.3

## 📋 RÉSUMÉ

Phase 4.2 a corrigé `SaisieComptable.tsx` pour utiliser `transferAccounts.balance_digital` au lieu de `soldes['517']` pour l'Account 517.

Phase 4.3 doit chercher les **autres composants** qui utilisent le même pattern (513, 517, soldes fixes) et appliquer les mêmes corrections.

---

## 🎯 FICHIERS À AUDITER DANS PHASE 4.3

### Priorité 🔴 **CRITIQUE** (Autres formulaires de paiement 517)

#### 1. `src/components/TransferForm.tsx`
- **Raison**: Formulaire de transfert, probablement traite aussi Account 517
- **À Chercher**: 
  - `soldes['517']` ou similaire
  - Affichage de balance pour services
  - Service selector (MonCash, Zelle, etc.)
- **Correction Requise**: Même logique que SaisieComptable
  - Validation contre `transferAccounts[service].balance_digital`
  - Affichage balance depuis `transferAccounts[service]`
  - Devise dynamique `transferAccounts[service].currency`

#### 2. `src/components/OperationForm.tsx`
- **Raison**: Peut gérer opérations 517 (retraits, dépôts)
- **À Chercher**: 
  - Vérification de solde pour 517
  - Affichage balance fixe
  - Service sélection
- **Correction Requise**: Même pattern SaisieComptable

#### 3. `src/pages/Transfers.tsx`
- **Raison**: Page de gestion des transferts 517
- **À Chercher**: 
  - Affichage des balances par service
  - Formulaires de transfert intégrés
  - Logique de validation
- **Correction Requise**: Dépend si utilise TransferForm ou code custom

---

### Priorité 🟡 **ÉLEVÉE** (Autres composants de paiement)

#### 4. `src/components/SalesForm.tsx`
- **Raison**: Ventes peuvent impliquer Account 517 (paiements)
- **À Chercher**: Choix de service/devise pour reçus
- **Correction Requise**: Si 517 impliqué, appliquer même pattern

#### 5. `src/components/RestockForm.tsx`
- **Raison**: Approvisionnement peut payer via services 517
- **À Chercher**: Validation de solde pour paiement
- **Correction Requise**: Si 517 impliqué

#### 6. `src/components/MissionReportForm.tsx`
- **Raison**: Rapports missions peuvent impliquer Account 517
- **À Chercher**: Paiements via services
- **Correction Requise**: Si 517 utilisé

---

### Priorité 🟠 **MOYENNE** (Affichage général balances)

#### 7. `src/components/BalanceHeader.tsx`
- **Raison**: Affiche les balances globales
- **À Chercher**: 
  - Affichage du compte 517
  - Si affiche soldes[517] ou transferAccounts
- **Action**: Vérifier que 517 affiche correctement ou pas du tout

#### 8. `src/pages/Dashboard.tsx`
- **Raison**: Vue d'ensemble des balances
- **À Chercher**: Widgets de balance par service
- **Correction Requise**: Si affiche 517, utiliser transferAccounts

#### 9. `src/pages/Accounting.tsx`
- **Raison**: Vue comptable générale
- **À Chercher**: Sommaire des comptes 5311/512/517
- **Correction Requise**: Si 517, utiliser balance_digital

---

### Priorité 🟢 **BASSE** (Rapports & Rapports)

#### 10. `src/pages/Reports.tsx` & `src/pages/TransferReports.tsx`
- **Raison**: Rapports utilisant les balances
- **À Chercher**: Calculs impliquant Account 517
- **Correction Requise**: Vérifier rapports utilisent correct balance_digital

#### 11. `src/pages/Financials.tsx`
- **Raison**: Tableaux financiers
- **À Chercher**: Affichage des balances 517
- **Correction Requise**: Utiliser transferAccounts si 517 affiché

---

## 🔧 COMMENT AUDITER UN FICHIER

### Étape 1: Chercher les patterns
```bash
grep -n "517\|soldes\|transferAccounts\|serviceName\|balance_digital" src/components/TransferForm.tsx
```

### Étape 2: Identifier les problèmes
Si vous trouvez:
```typescript
// ❌ PROBLÈME 1: Validation contre soldes['517']
const isSoldeInsuffisant = amount > (soldes['517'] || 0);

// ❌ PROBLÈME 2: Affichage balance fixe
<balance>{soldes['517']}</balance>

// ❌ PROBLÈME 3: Devise fixe
<currency>{settings.currency_symbol}</currency>

// ❌ PROBLÈME 4: Service selector hardcodé
<select>
  <option value="moncash">MonCash</option>
  <option value="zelle">Zelle</option>
</select>
```

### Étape 3: Appliquer corrections (même que SaisieComptable)
```typescript
// ✅ CORRECTION 1: Validation contre balance_digital
let isSoldeInsuffisant = false;
if (accountCode === '517' && serviceName) {
  const account = transferAccounts.find(a => a.service_id === serviceName);
  isSoldeInsuffisant = amount > (account?.balance_digital || 0);
} else {
  isSoldeInsuffisant = amount > (soldes[accountCode] || 0);
}

// ✅ CORRECTION 2: Balance dynamique
let displayBalance = soldes[accountCode];
if (accountCode === '517' && serviceName) {
  const account = transferAccounts.find(a => a.service_id === serviceName);
  displayBalance = account?.balance_digital || 0;
}
<balance>{displayBalance}</balance>

// ✅ CORRECTION 3: Devise dynamique
let displayCurrency = settings.currency_symbol;
if (accountCode === '517' && serviceName) {
  const account = transferAccounts.find(a => a.service_id === serviceName);
  displayCurrency = account?.currency || settings.currency_symbol;
}
<currency>{displayCurrency}</currency>

// ✅ CORRECTION 4: Service selector dynamique
<select value={serviceName || 'moncash'}>
  {transferAccounts.map((account) => (
    <option key={account.service_id} value={account.service_id}>
      {account.service_name} - {account.balance_digital} {account.currency}
    </option>
  ))}
</select>
```

---

## 📊 MATRICE D'AUDIT

Remplir cette matrice pendant l'audit Phase 4.3:

| Fichier | Account 517 Utilisé? | Pattern Trouvé | Correction Requise? | Status |
|---------|---|---|---|---|
| TransferForm.tsx | ? | ? | ? | ⏳ À faire |
| OperationForm.tsx | ? | ? | ? | ⏳ À faire |
| Transfers.tsx | ? | ? | ? | ⏳ À faire |
| SalesForm.tsx | ? | ? | ? | ⏳ À faire |
| RestockForm.tsx | ? | ? | ? | ⏳ À faire |
| MissionReportForm.tsx | ? | ? | ? | ⏳ À faire |
| BalanceHeader.tsx | ? | ? | ? | ⏳ À faire |
| Dashboard.tsx | ? | ? | ? | ⏳ À faire |
| Accounting.tsx | ? | ? | ? | ⏳ À faire |
| Reports.tsx | ? | ? | ? | ⏳ À faire |
| TransferReports.tsx | ? | ? | ? | ⏳ À faire |
| Financials.tsx | ? | ? | ? | ⏳ À faire |

---

## 🚀 COMMANDE POUR AUDITER RAPIDEMENT

```bash
# Chercher tous les fichiers utilisant soldes['517'] ou 517
cd c:\scarwrite_ok\flutter_projetgit\scarwrite
grep -r "517\|soldes\[" src/ --include="*.tsx" --include="*.ts" | grep -v node_modules

# Ou juste chercher transferAccounts pour voir qui l'utilise déjà
grep -r "transferAccounts" src/ --include="*.tsx" --include="*.ts"
```

---

## 🎯 RÉSUMÉ AUDIT RAPIDE (2 minutes)

**Fichier le plus important**: `src/components/TransferForm.tsx`
- C'est le formulaire principal pour Account 517
- Probablement utilise même pattern que SaisieComptable.tsx
- TRÈS probablement à corriger

**Fichiers importants secondaires**:
- `src/pages/Transfers.tsx` (page principale 517)
- `src/components/OperationForm.tsx` (formulaire opérations)

**Autres fichiers**: À auditer après si temps reste

---

## 📝 TEMPLATE POUR CHAQUE CORRECTION

Une fois trouvé un problème, utiliser ce template:

```markdown
## Correction: [NomFichier.tsx]

**Problème Identifié**:
[Description du problème - quelle ligne, quel pattern]

**Ancien Code** (❌):
[Copier le code problématique]

**Nouveau Code** (✅):
[Code corrigé avec même pattern que SaisieComptable]

**Impact**:
- Avant: [Comportement incorrect]
- Après: [Comportement correct]

**Vérification**:
- [x] TypeScript compile
- [x] Build Vite réussit
- [ ] Test manuel dans navigateur
```

---

## 📚 PHASE 4.2 vs PHASE 4.3

| Phase | Fichiers | Scope | Status |
|---|---|---|---|
| **4.2** | SaisieComptable.tsx | 1 formulaire clé | ✅ COMPLÈTE |
| **4.3** | TransferForm.tsx + 11+ autres | Tous les formulaires 517 | ⏳ À FAIRE |
| **4.4** | Tests intégration | Vérification globale | ⏳ À FAIRE |
| **4.5** | Documentation finale | Guide utilisateur | ⏳ À FAIRE |

---

**Généré**: 29 Janvier 2025
**Pour**: Planification Phase 4.3 - Audit Systématique
**Estimé**: 2-3 heures audit + 4-6 heures corrections

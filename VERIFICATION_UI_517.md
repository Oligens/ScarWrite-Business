# 📱 Intégration UI - Section Mobile Money (517) dans Settings

## ✅ Vérification de l'intégration

### 1. **Où regarder ?**
- Ouvre: **Paramètres** → Onglet **Paramètres**
- Descends jusqu'à: **⚖️ Configuration Comptable Initiale**
- Cherche la nouvelle section: **💳 Solde Mobile Money Initial (517)**

### 2. **Qu'est-ce que tu dois voir ?**

#### En mode Affichage (par défaut):
```
┌─────────────────────────────────────────────────────────┐
│ 💳 Solde Mobile Money Initial (517)                      │
├─────────────────────────────────────────────────────────┤
│                                                           │
│ Service         | Solde Numérique 📱 | Cash 💵 | Devise │
├─────────────────────────────────────────────────────────┤
│ Zelle           | [    0.00      ] | [  0.00 ] | HTG    │
│ Moncash         | [    0.00      ] | [  0.00 ] | HTG    │
│ Natcash         | [    0.00      ] | [  0.00 ] | HTG    │
│ Cam Transfert   | [    0.00      ] | [  0.00 ] | HTG    │
│ Western Union   | [    0.00      ] | [  0.00 ] | HTG    │
│ Moneygram       | [    0.00      ] | [  0.00 ] | HTG    │
│ Autre           | [    0.00      ] | [  0.00 ] | HTG    │
├─────────────────────────────────────────────────────────┤
│ Total Solde Numérique:    0.00 HTG                       │
│ Total Solde Cash:         0.00 HTG                       │
│ TOTAL GENERAL (517):      0.00 HTG                       │
├─────────────────────────────────────────────────────────┤
│ [✏️ Modifier]                                             │
│                                                           │
│ 📌 Règle d'or: Toute opération via Mobile Money          │
│ impacte UNIQUEMENT le solde Numérique...                │
└─────────────────────────────────────────────────────────┘
```

#### Après clic sur "✏️ Modifier":
- Les champs deviennent **éditables** (fond bleu)
- Les boutons changent: `[❌ Annuler] [💾 Enregistrer]`

### 3. **Actions à tester**

**Test 1: Voir les services**
```
✅ Vérifie que les 7 services s'affichent:
   - Zelle
   - Moncash
   - Natcash
   - Cam Transfert
   - Western Union
   - Moneygram
   - Autre
```

**Test 2: Éditer les soldes**
```
✅ Clique "✏️ Modifier"
✅ Entre 1000 dans "Solde Numérique 📱" de MonCash
✅ Entre 500 dans "Solde Cash 💵" de MonCash
✅ Vérifie que les TOTAUX se mettent à jour en temps réel
   → Total Solde Numérique: 1000.00 HTG
   → Total Solde Cash: 500.00 HTG
   → TOTAL GENERAL: 1500.00 HTG
```

**Test 3: Changer la devise**
```
✅ Clique "✏️ Modifier"
✅ Sélectionne la devise pour MonCash: USD ou EUR
✅ Vérifie que le changement s'affiche
```

**Test 4: Sauvegarder**
```
✅ Clique "✏️ Modifier"
✅ Change des valeurs
✅ Clique "💾 Enregistrer"
✅ Un message vert apparaît: "✅ Comptes Mobile Money sauvegardés avec succès!"
✅ Après 3 secondes, le message disparaît
```

---

## 🔧 Intégration Technique

### Flux de données:

```
Settings.tsx (Page)
    ↓
    ├─→ Import: TransferAccountsConfig
    │
    ├─→ Rendu: <TransferAccountsConfig />
    │
    └─→ TransferAccountsConfig.tsx (Composant)
            ↓
            ├─→ useFinance() hook
            │   ├─→ transferAccounts[] (état)
            │   └─→ updateTransferAccounts() (fonction)
            │
            ├─→ État local: localAccounts[]
            │
            ├─→ Handlers:
            │   ├─→ handleBalanceChange()
            │   ├─→ handleCurrencyChange()
            │   ├─→ handleSave()
            │
            └─→ Rendu: tableau + totaux + boutons
                    ↓
                    updateTransferAccount() × N
                        ↓
                    Dexie: transfer_accounts table
```

### Stack d'appel complètement intégré:

```
1. Settings.tsx charge le composant
2. TransferAccountsConfig.tsx:
   - useFinance() récupère transferAccounts du context
   - Affiche le tableau avec localAccounts
   - handleSave() met à jour chaque compte
   - updateTransferAccount() → Dexie
   - await updateTransferAccounts() → Rafraîchit context
3. Context propage les changements
4. Tout composant utilisant useFinance() voit les nouveaux soldes
```

---

## 📊 Données sauvegardées

Après clic sur **"Enregistrer"**, chaque compte est sauvegardé dans **Dexie**:

```typescript
// Structure sauvegardée pour MonCash:
{
  id: 'transfer_moncash',
  service_id: 'moncash',
  service_name: 'Moncash',
  balance_digital: 1000,     // ← Impacté par les opérations
  balance_cash: 500,         // ← Inchangé sauf transferts internes
  currency: 'HTG',
  created_at: '2026-01-29T...',
  updated_at: '2026-01-29T...'
}
```

---

## 🐛 Si ça n'apparaît pas...

### Checklist:

- [ ] **Settings.tsx** a l'import `TransferAccountsConfig`?
  ```tsx
  import { TransferAccountsConfig } from "@/components/TransferAccountsConfig";
  ```

- [ ] **Settings.tsx** a le rendu dans le JSX?
  ```tsx
  <TransferAccountsConfig />
  ```

- [ ] **FinanceContext** exporte `transferAccounts` et `updateTransferAccounts`?
  ```tsx
  interface FinanceState {
    transferAccounts: TransferAccount[];
    updateTransferAccounts: () => Promise<void>;
    ...
  }
  ```

- [ ] **TransferAccountsConfig.tsx** appelle `useFinance()` correctement?
  ```tsx
  const { transferAccounts, updateTransferAccounts } = useFinance();
  ```

- [ ] **transferAccountManager.ts** existe et est importé?
  ```tsx
  import { getAllTransferAccounts, updateTransferAccount } from '@/utils/transferAccountManager';
  ```

- [ ] **database.ts** a la table `transfer_accounts` (v12)?
  ```tsx
  transfer_accounts!: Table<TransferAccount>;
  transfer_accounts: 'id, service_id, created_at, updated_at',
  ```

---

## ✨ Prochaines étapes

Une fois vérifié visuellement:

1. **Navigue vers "Saisie Comptable"**
   - Sélectionne un service Mobile Money
   - Vérifie que le solde numérique s'affiche dans PaymentSelector

2. **Teste une opération**
   - Crée une dépense via MonCash (500 HTG)
   - Reviens à Settings → Solde Mobile Money
   - Vérifie que le solde numérique a DIMINUÉ de 500
   - Le solde cash doit rester INCHANGÉ

3. **Valide la règle de sécurité**
   - Essaie une dépense plus grande que le solde numérique
   - Doit être bloquée: "🚫 Solde Numérique insuffisant sur MonCash"

---

## 📞 Support visuel

Si tu veux voir la structure du tableau en HTML:

```html
<div class="overflow-x-auto">
  <table class="w-full text-sm border-collapse">
    <thead>
      <tr class="bg-gray-50 border-b border-gray-200">
        <th>Service</th>
        <th>Solde Numérique 📱</th>
        <th>Solde Cash 💵</th>
        <th>Devise</th>
      </tr>
    </thead>
    <tbody>
      <!-- 7 lignes de services -->
    </tbody>
  </table>
</div>
```

**À afficher directement sous "⚖️ Configuration Comptable Initiale" dans Settings! ✅**

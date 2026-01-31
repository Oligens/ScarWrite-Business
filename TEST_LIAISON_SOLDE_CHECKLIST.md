# 🧪 CHECKLIST TEST LIAISON SOLDE FIXÉE

## ✅ À VÉRIFIER MAINTENANT (Phase 4.2)

### 1. **Page SaisieComptable Charge Correctement**
```
URL: http://localhost:8080/accounting
Attendre: Page de saisie comptable chargée sans erreur
✓ Cocher si OK
```

### 2. **Balance MonCash Affichée Correctement**
```
Étape 1: Localisez le bouton/carte MonCash sur la page
Étape 2: Vérifiez que le solde affiché est "5000 G" (ou proche)
         AVANT: Affichait "0.00 HTG" ❌
         APRÈS: Affiche "5000.00 G" ✅
         
Attendre: Voir le nombre 5000 avec devise G (Gourde)
✓ Cocher si OK - Bouton affiche "5000 G"
✗ Cocher si ERREUR - Bouton affiche quelque chose d'autre
```

### 3. **Service Selecteur Affiche les Balances**
```
Étape 1: Ouvrez le selecteur des services
         (Devrait montrer: "MonCash - 5000.00 G", "Zelle - 2500.00 USD", etc.)
Étape 2: Vérifiez que chaque service affiche son solde numérique ET devise

AVANT: 
  <option>MonCash</option>
  <option>Zelle</option>
  ❌ Pas d'info de solde

APRÈS:
  MonCash - 5000.00 G
  Zelle - 2500.00 USD
  ✅ Solde et devise affichés

✓ Cocher si OK - Selecteur affiche soldes et devises
✗ Cocher si ERREUR - Selecteur vide ou pas de soldes
```

### 4. **Validation Montant 500 G (Le Test Critique)**
```
Étape 1: Assurez-vous que "MonCash" est sélectionné
Étape 2: Entrez MONTANT = 500
Étape 3: Regardez le bouton "Valider"

AVANT: Bouton rouge ❌ (disait solde insuffisant)
APRÈS: Bouton VERT ✅ (accepte le montant car 500 < 5000)

✓ Cocher si VERT - Validation correcte (500 < 5000 = OK)
✗ Cocher si ROUGE - Validation toujours incorrecte
```

### 5. **Validation Montant 5500 G (Dépassement Limite)**
```
Étape 1: Assurez-vous que "MonCash" est sélectionné
Étape 2: Entrez MONTANT = 5500 (dépassement)
Étape 3: Regardez le bouton "Valider"

APRÈS Correction: Bouton ROUGE ❌ (rejet car 5500 > 5000)

✓ Cocher si ROUGE - Validation correcte (rejet du montant excessif)
✗ Cocher si VERT - Validation incorrecte (aurait dû rejeter)
```

### 6. **Message d'Erreur Détaillé (Si montant > solde)**
```
Étape 1: Gardez montant = 5500 (qui dépasse 5000)
Étape 2: Essayez de soumettre (cliquez "Valider")
Étape 3: Regardez le message d'erreur

AVANT: Message vague "Solde insuffisant"
APRÈS: Message détaillé montrant:
  - Solde Numérique disponible: 5000.00 G
  - Montant demandé: 5500.00 G
  - Montant manquant: 500.00 G
  - Info: "Le cash associé (XXX G) ne peut pas être utilisé..."

✓ Cocher si DÉTAILLÉ - Message enrichi affiché
✗ Cocher si VAGUE - Ancien message simple
```

### 7. **Changement Service = Changement Balance/Devise**
```
Étape 1: Sélectionnez "Zelle" dans le selecteur
Étape 2: Vérifiez que:
  - La balance affichée change (ex: 2500.00)
  - La devise change (USD au lieu de G)
  - La devise dans PaymentCard = la devise du service

Étape 3: Sélectionnez "NatCash"
Étape 4: Vérifiez que balance/devise changent à nouveau

✓ Cocher si DYNAMIQUE - Devise et balance changent par service
✗ Cocher si STATIQUE - Tout reste identique peu importe le service
```

### 8. **Soumettre Transaction Réussit**
```
Étape 1: Sélectionnez "MonCash"
Étape 2: Entrez montant = 500
Étape 3: Cliquez "Valider"
Étape 4: Attendez confirmation

RÉSULTAT ATTENDU:
  ✓ Transaction créée avec succès
  ✓ Page de confirmation / retour au tableau
  ✓ Balance MonCash peut être décrémentée (si synchronisation)

✓ Cocher si SUCCÈS - Transaction créée
✗ Cocher si ERREUR - Erreur lors de soumission
```

---

## 📊 RÉSUMÉ DES RÉSULTATS

Cochez une seule option pour chaque test:

| Test | ✅ PASS | ❌ FAIL | Notes |
|------|---------|---------|-------|
| Page charge | ☐ | ☐ | |
| Balance MonCash "5000 G" | ☐ | ☐ | |
| Selecteur affiche soldes | ☐ | ☐ | |
| 500 G validé (VERT) | ☐ | ☐ | **CRITIQUE** |
| 5500 G rejeté (ROUGE) | ☐ | ☐ | **CRITIQUE** |
| Message erreur détaillé | ☐ | ☐ | |
| Balance change par service | ☐ | ☐ | |
| Transaction se soumet | ☐ | ☐ | |

---

## 🔴 SI VOUS VOYEZ DES ERREURS

### Erreur 1: "Cannot read property 'balance_digital' of undefined"
```
Cause: transferAccounts n'est pas chargé
Solution: Vérifier que FinanceContext initialise transferAccounts correctement
Action: Allez à Settings.tsx pour relancer la configuration initiale
```

### Erreur 2: "500 G toujours rejeté (bouton rouge quand devrait être vert)"
```
Cause: Validation compare toujours contre soldes['517'] (0) au lieu de balance_digital
Solution: Vérifier que la correction ligne 42-53 a bien été appliquée
Action: Regardez le fichier SaisieComptable.tsx lignes 42-53
```

### Erreur 3: "Devise toujours 'HTG' peu importe le service"
```
Cause: Currency n'est pas récupérée depuis account.currency
Solution: Vérifier que displayCurrency est bien utilisée dans PaymentCard
Action: Vérifier lignes 430-485 du fichier SaisieComptable.tsx
```

### Erreur 4: "Selecteur vide ou affiche 'undefined'"
```
Cause: transferAccounts est vide ou la boucle map() a un problème
Solution: Vérifier que getAllTransferAccounts() retourne les données
Action: Ouvrir console browser (F12) et chercher 'transferAccounts' dans Console
```

---

## 💡 COMMANDES UTILES

```bash
# Voir les logs du serveur
cd c:\scarwrite_ok\flutter_projetgit\scarwrite
npm run dev

# Ouvrir la console du navigateur (F12)
# Taper: console.log(JSON.stringify(transferAccounts, null, 2))
# Vérifier que les données sont présentes

# Relancer la configuration
URL: http://localhost:8080/settings
Cliquez "Initialiser Configuration"
```

---

## 🎯 RÉSULTAT FINAL ATTENDU

✅ **SUCCÈS COMPLET**:
- MonCash affiche "5000 G" (pas "0.00 HTG")
- 500 G accepté (bouton VERT)
- 5500 G rejeté (bouton ROUGE)
- Messages d'erreur détaillés
- Devises changent par service
- Transaction se soumet avec succès

❌ **ÉCHEC** (à reporter):
- Une ou plusieurs des vérifications ci-dessus ne passent
- Message d'erreur en console (F12)
- Page crash au chargement

---

**Généré**: 29 Janvier 2025
**Pour**: Vérification Phase 4.2 - Liaison Solde

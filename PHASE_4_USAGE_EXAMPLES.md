# 🔨 Phase 4: Usage Examples & Patterns

## Real-World Implementation Examples

### Example 1: Sale Transaction (Vente)

#### Scenario
A customer buys goods for 2500 HTG using Moncash Mobile Money.

#### Implementation

```typescript
// In SaisieComptable.tsx or any transaction form
import { useFinance } from '@/context/FinanceContext';
import { processSaleTransaction, generateTransactionReportLine } from '@/utils/transactionManager';
import { generateReceiptLine } from '@/utils/reportGenerators';

export function SalesForm() {
  const { validateTransaction517, transferAccounts, rafraichirSoldes } = useFinance();
  const [amount, setAmount] = useState(2500);
  const [service] = useState('moncash');
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    try {
      // Step 1: Validate with business rules
      const validation = validateTransaction517(
        'vente',           // Transaction type
        'moncash',         // Service
        2500,              // Amount
        'HTG'              // Currency
      );

      if (!validation.valid) {
        setError(validation.message);
        return;
      }

      // Step 2: Get service details
      const account = transferAccounts.find(a => a.service_id === 'moncash');
      if (!account) throw new Error('Service not found');

      // Step 3: Process transaction
      const transactionLog = await processSaleTransaction({
        serviceId: 'moncash',
        serviceName: account.service_name,
        currency: account.currency,
        amount: 2500,
        description: 'Vente marchandises',
        balanceAffected: 'digital'
      });

      // Step 4: Generate receipt line
      const receiptLine = generateTransactionReportLine(transactionLog);
      console.log('Receipt:', receiptLine);
      
      // Step 5: Display formatted receipt
      const receipt = generateReceiptLine({
        transactionType: 'sale',
        serviceName: account.service_name,
        serviceCurrency: account.currency,
        currencySymbol: 'G',
        amount: 2500,
        balanceAffected: 'digital',
        timestamp: new Date().toISOString(),
        description: 'Vente marchandises'
      });
      
      console.log(receipt);
      
      // Step 6: Refresh and show success
      await rafraichirSoldes();
      alert('Transaction réussie!');
      
    } catch (err) {
      setError((err as any).message);
    }
  };

  return (
    <div>
      <h3>Vente Moncash</h3>
      <p>Montant: {amount} HTG</p>
      <button onClick={handleSubmit}>Confirmer</button>
      {error && <div style={{color: 'red'}}>{error}</div>}
    </div>
  );
}
```

#### Output

**Console Receipt**:
```
╔════════════════════════════════════════════════════════════╗
║ REÇU DE TRANSACTION - MONCASH
║════════════════════════════════════════════════════════════║
║ Type: Vente
║ Montant: 2500.00 G
║ Devise: HTG
║ Flux: Moncash (Flux Numérique)
║ Description: Vente marchandises
║ Date: Lundi 24 Janvier 2025 14:30
║════════════════════════════════════════════════════════════║
║ Important: Ce montant affecte uniquement le flux digital
╚════════════════════════════════════════════════════════════╝
```

#### Balance Changes
```
Before:
  Moncash.balance_digital = 5000 HTG
  Moncash.balance_cash = 1000 HTG

After Sale:
  Moncash.balance_digital = 2500 HTG  (5000 - 2500)
  Moncash.balance_cash = 1000 HTG     (unchanged)
```

---

### Example 2: Deposit Transaction (Dépôt)

#### Scenario
Customer received 3000 HTG in physical cash and wants to deposit it into their Zelle account.

#### Implementation

```typescript
// In TransferForm.tsx or deposit component
import { useFinance } from '@/context/FinanceContext';
import { processDepositTransaction, generateTransactionReportLine } from '@/utils/transactionManager';

export function DepositForm() {
  const { validateTransaction517, transferAccounts, rafraichirSoldes } = useFinance();
  const [amount, setAmount] = useState(3000);
  const [service] = useState('zelle');

  const handleDeposit = async () => {
    try {
      // Validate deposit operation
      const validation = validateTransaction517(
        'dépôt',           // Deposit operation
        'zelle',           // Service
        3000,              // Amount
        'USD'              // Zelle uses USD
      );

      if (!validation.valid) {
        alert(validation.message);
        return;
      }

      const account = transferAccounts.find(a => a.service_id === 'zelle');
      if (!account) throw new Error('Account not found');

      // Process deposit (transfers digital → cash)
      const transactionLog = await processDepositTransaction({
        serviceId: 'zelle',
        serviceName: account.service_name,
        currency: account.currency,
        amount: 3000,
        description: 'Dépôt d\'argent liquide',
        balanceAffected: 'both'
      });

      console.log('Deposit Success:', transactionLog);
      await rafraichirSoldes();
      alert('Dépôt enregistré!');
      
    } catch (err) {
      alert('Erreur: ' + (err as any).message);
    }
  };

  return (
    <div>
      <h3>Dépôt Zelle</h3>
      <p>Montant: {amount} USD</p>
      <button onClick={handleDeposit}>Déposer</button>
    </div>
  );
}
```

#### Output (Transaction Log)
```json
{
  "timestamp": "2025-01-24T14:35:00.000Z",
  "type": "deposit",
  "service": "zelle",
  "serviceName": "Zelle",
  "amount": 3000,
  "currency": "USD",
  "balanceAffected": "Zelle (Transfert Numérique vers Cash)",
  "description": "Dépôt d'argent liquide"
}
```

#### Balance Changes
```
Before Deposit:
  Zelle.balance_digital = 8500 USD
  Zelle.balance_cash = 500 USD

After Deposit (3000 USD):
  Zelle.balance_digital = 5500 USD   (8500 - 3000)
  Zelle.balance_cash = 3500 USD      (500 + 3000)

Interpretation:
  - 3000 USD digital money was converted to physical cash
  - Total balance unchanged (8500 → 9000 total? No, total is same: 9000)
```

---

### Example 3: Withdrawal Transaction (Retrait)

#### Scenario
Customer wants to withdraw 2000 HTG from physical cash reserve to use as digital balance.

#### Implementation

```typescript
import { processWithdrawalTransaction, generateTransactionReportLine } from '@/utils/transactionManager';

export function WithdrawalForm() {
  const { validateTransaction517, transferAccounts, rafraichirSoldes } = useFinance();

  const handleWithdrawal = async (serviceId: string, amount: number) => {
    try {
      // Validate withdrawal
      const validation = validateTransaction517(
        'retrait',         // Withdrawal
        serviceId,
        amount,
        'HTG'
      );

      if (!validation.valid) {
        throw new Error(validation.message);
      }

      const account = transferAccounts.find(a => a.service_id === serviceId);
      if (!account) throw new Error('Service not found');

      // Process withdrawal (transfers cash → digital)
      const log = await processWithdrawalTransaction({
        serviceId: serviceId as any,
        serviceName: account.service_name,
        currency: account.currency,
        amount,
        description: `Retrait depuis réserve cash`,
        balanceAffected: 'both'
      });

      console.log('Withdrawal processed:', log);
      await rafraichirSoldes();
      
    } catch (err) {
      console.error('Withdrawal failed:', err);
      throw err;
    }
  };

  return (
    <button onClick={() => handleWithdrawal('natcash', 2000)}>
      Retirer 2000 HTG
    </button>
  );
}
```

#### Balance Changes
```
Before Withdrawal:
  Natcash.balance_digital = 3000 HTG
  Natcash.balance_cash = 4000 HTG
  Total = 7000 HTG

After Withdrawal (2000 HTG):
  Natcash.balance_digital = 5000 HTG   (3000 + 2000)
  Natcash.balance_cash = 2000 HTG      (4000 - 2000)
  Total = 7000 HTG (unchanged)
```

---

### Example 4: Error Handling - Insufficient Balance

#### Scenario
Customer tries to make 5000 HTG sale but only has 2000 HTG digital.

#### Implementation

```typescript
const handleSale = async () => {
  const validation = validateTransaction517(
    'vente',
    'moncash',
    5000,    // Want to sell for 5000
    'HTG'
  );

  // validation.valid === false
  // validation.message === "Solde numérique insuffisant. Disponible: 2000 HTG, Demandé: 5000 HTG"
  
  if (!validation.valid) {
    showErrorDialog({
      title: 'Transaction Impossible',
      message: validation.message,
      suggestions: [
        'Vérifiez votre solde Moncash',
        'Faites un dépôt pour augmenter le solde',
        'Réduisez le montant de la vente'
      ]
    });
    return;
  }
};
```

#### Output
```
❌ Transaction Impossible

Solde numérique insuffisant. Disponible: 2000 HTG, Demandé: 5000 HTG

Suggestions:
• Vérifiez votre solde Moncash
• Faites un dépôt pour augmenter le solde
• Réduisez le montant de la vente
```

---

### Example 5: Error Handling - Wrong Currency

#### Scenario
Customer tries to make transaction in USD but selected a HTG-only service.

#### Implementation

```typescript
const handleTransaction = async () => {
  const validation = validateTransaction517(
    'vente',
    'natcash',  // HTG-only service
    1000,
    'USD'       // Wrong currency!
  );

  // validation.valid === false
  // validation.message === "Devise incorrecte. Service natcash utilise HTG, vous avez spécifié USD"
};
```

#### Output
```
❌ Devise Incorrecte

Service natcash utilise HTG, vous avez spécifié USD

Veuillez sélectionner le bon service ou vérifier la devise de votre transaction.
```

---

### Example 6: Real-Time Validation in Form

#### Scenario
Form that validates as user types.

#### Implementation

```typescript
export function SmartTransactionForm() {
  const { validateTransaction517, transferAccounts } = useFinance();
  const [formData, setFormData] = useState({
    type: 'vente',
    service: 'moncash',
    amount: 0,
    currency: 'HTG'
  });
  const [validation, setValidation] = useState<TransactionValidationInfo | null>(null);

  // Validate whenever form data changes
  useEffect(() => {
    if (formData.amount > 0 && formData.service && formData.type) {
      const result = validateTransaction517(
        formData.type,
        formData.service,
        formData.amount,
        formData.currency
      );
      setValidation(result);
    }
  }, [formData]);

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newAmount = parseFloat(e.target.value) || 0;
    setFormData(prev => ({ ...prev, amount: newAmount }));
  };

  return (
    <div>
      <input
        type="number"
        value={formData.amount}
        onChange={handleAmountChange}
        placeholder="Montant"
      />
      
      {validation && !validation.valid && (
        <div className="error-box">
          ❌ {validation.message}
        </div>
      )}
      
      {validation && validation.valid && (
        <div className="success-box">
          ✅ Transaction possible
          <p>Balance affecté: {validation.balanceType}</p>
          <p>Montant disponible: {getAvailableBalance()} HTG</p>
        </div>
      )}
      
      <button disabled={!validation?.valid}>
        Confirmer
      </button>
    </div>
  );
}
```

#### User Experience
```
User types: 1000
↓
Validation runs automatically
↓
Display: ✅ Transaction possible
         Balance affecté: digital
         Montant disponible: 5000 HTG
↓
Button enabled
↓
User can click Confirm
```

---

### Example 7: Report Generation

#### Scenario
Generate complete report of all transactions for a specific service.

#### Implementation

```typescript
import { generateReportSummary, formatReportSummaryForDisplay } from '@/utils/reportGenerators';

export function GenerateServiceReport() {
  const handleGenerateReport = async () => {
    // Fetch all transactions for Moncash
    const transactions = await fetchServiceTransactions('moncash');
    
    // Convert to receipt line details
    const receiptLines = transactions.map(tx => ({
      transactionType: tx.type,
      serviceName: 'Moncash',
      serviceCurrency: 'HTG',
      currencySymbol: 'G',
      amount: tx.amount,
      balanceAffected: tx.balance_affected || 'digital',
      timestamp: tx.date,
      description: tx.description
    }));
    
    // Generate summary
    const summary = generateReportSummary(
      'Moncash',
      'HTG',
      'G',
      receiptLines
    );
    
    // Format for display
    const report = formatReportSummaryForDisplay(summary);
    
    // Show or download
    console.log(report);
    downloadReport(report, 'moncash-report.txt');
  };

  return <button onClick={handleGenerateReport}>Générer Rapport</button>;
}
```

#### Output

```
═══════════════════════════════════════════════════════════
RAPPORT CONSOLIDÉ - MONCASH
═══════════════════════════════════════════════════════════
Date: 24/01/2025
Devise: HTG (G)

📊 RÉSUMÉ GLOBAL
───────────────────────────────────────────────────────────
Total transactions: 12
Montant total: 45000.00 G

💳 FLUX NUMÉRIQUE (balance_digital)
───────────────────────────────────────────────────────────
Transactions: 10
Montant: 42000.00 G

💰 CASH PHYSIQUE (balance_cash)
───────────────────────────────────────────────────────────
Transactions: 2
Montant: 3000.00 G
═══════════════════════════════════════════════════════════
```

---

### Example 8: PDF Receipt Integration

#### Scenario
Generate PDF receipt with complete transaction details.

#### Implementation

```typescript
import { generateReceiptLine, validateReceiptCurrency } from '@/utils/reportGenerators';
import jsPDF from 'jspdf';

export function GeneratePDFReceipt(transaction: any) {
  const generatePDF = async () => {
    const doc = new jsPDF();
    
    // Get account details
    const account = await getTransferAccount(transaction.service_id);
    
    // Validate currency
    const currencyCheck = validateReceiptCurrency(
      account.currency,
      { serviceName: account.service_name, currency: account.currency }
    );
    
    if (!currencyCheck.isValid) {
      console.warn(currencyCheck.warning);
    }
    
    // Generate receipt line
    const receiptDetails = {
      transactionType: transaction.type,
      serviceName: account.service_name,
      serviceCurrency: account.currency,
      currencySymbol: 'G',
      amount: transaction.amount,
      balanceAffected: transaction.balance_affected,
      timestamp: transaction.date,
      description: transaction.description
    };
    
    const receiptLine = generateReceiptLine(receiptDetails);
    
    // Add to PDF
    doc.setFont('helvetica', 'normal');
    doc.text(receiptLine, 10, 50);
    
    // Download
    doc.save(`receipt-${transaction.id}.pdf`);
  };

  return <button onClick={generatePDF}>Télécharger PDF</button>;
}
```

---

## 🎯 Key Patterns

### Pattern 1: Validate First, Then Execute
```typescript
// GOOD
const validation = validateTransaction517(...);
if (validation.valid) {
  await executeTransaction();
}

// BAD - Don't execute then check
await executeTransaction();  // Risk!
if (validation.valid) { ... }
```

### Pattern 2: Always Check Service Exists
```typescript
const account = transferAccounts.find(a => a.service_id === serviceId);
if (!account) throw new Error('Service not found');

// Then use account.service_name, account.currency, etc.
```

### Pattern 3: Include Service Details in Every Receipt
```typescript
const receipt = generateReceiptLine({
  transactionType: type,
  serviceName: account.service_name,      // ← Always include
  serviceCurrency: account.currency,       // ← Always include
  currencySymbol: getCurrencySymbol(...),  // ← Always include
  // ... rest of details
});
```

### Pattern 4: Validate Currency After User Input
```typescript
const currencyValidation = validateReceiptCurrency(
  userInput.currency,
  { serviceName: account.service_name, currency: account.currency }
);

if (!currencyValidation.isValid) {
  showWarning(currencyValidation.warning);  // But let them continue
  // or
  showError(currencyValidation.warning);    // Block transaction
}
```

### Pattern 5: Refresh Balances After Transaction
```typescript
try {
  await processTransaction(...);
  await rafraichirSoldes();  // ← Always refresh
} catch (err) {
  // Handle error
}
```

---

## ✨ Best Practices

1. **Always validate before executing** - Catch errors early
2. **Use FinanceContext for validation** - Centralized, single source of truth
3. **Include service details in receipts** - Dynamic, not hardcoded
4. **Check currency matching** - Prevent money mix-ups
5. **Provide clear error messages** - Help users fix issues
6. **Refresh balances after transactions** - Keep UI in sync
7. **Log all transactions** - For audit trail
8. **Handle edge cases** - Zero amounts, whitespace, etc.

---

**These examples demonstrate the complete flow from validation through execution to reporting.**

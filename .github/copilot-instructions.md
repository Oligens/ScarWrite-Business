# Copilot Instructions — ScarWrite

**Purpose**: Quickly orient AI coding agents to be immediately productive in this repo. Follow the project-specific rules below—they are discoverable in the codebase and **required** for correct changes.

---

## Quick Start (Windows)

```bash
npm i           # Install dependencies
npm run dev     # Dev server (Vite, port 8080, host ::)
npm run build   # Production build
npm run preview # Preview built app locally
```

Alternative batch scripts: `start-dev.bat` / `start-dev.ps1` (available in repo root).

---

## Architecture: Offline-First Financial PWA

**ScarWrite** is a fully offline React + TypeScript single-page app using:
- **Vite** (SWC, no Babel) + **React Router** for routing
- **Dexie.js** (IndexedDB wrapper) as the **single source of truth** — no external server APIs
- **Tailwind CSS** + local shadcn primitives (in `src/components/ui/`, NOT from npm)
- **React Context** (`FinanceContext.tsx`) for balance state & form validation
- **vite-plugin-pwa** for offline-first service worker + manifest

**Key domain entities** (domain-organized in storage.ts):
- **Sales**: Product revenues, credit tracking, per-entity accounting
- **Transfers**: Multi-service money transfers (Zelle, MonCash, NatCash, CAM Transfert, Western Union, MoneyGram, custom)
- **Financial Operations**: Deposits/withdrawals per service with dual cash/digital ledger
- **Accounting**: Caméléon chart (~100 pre-seeded accounts), tax configs, suppliers/clients, journal entries
- **Multi-entity**: Separate configs for individual, corporation, NGO, nonprofit

---

## Critical Rule: Single Source of Truth (Data Layer)

### ⚠️ NEVER write to `db.*` directly from components

**Pattern**:
1. Components call storage helpers in `src/lib/storage.ts` (e.g., `addSale()`, `addTransfer()`)
2. Storage helpers may call `executeFinancialTransaction()` in `src/lib/database.ts` for atomic multi-table operations
3. After write completes, component refetches state via `useState` callbacks

**Example** (from TransferForm.tsx):
```tsx
const handleSubmit = async (e: React.FormEvent) => {
  const transfer = { id: uuid(), transfer_type: 'moncash', amount_gourdes, ... };
  await addTransferWithTransaction(transfer); // from storage.ts
  toast({ description: 'Transfer recorded' });
  onSuccess?.(); // parent refetches data
};
```

### Key files for data operations:
- **`src/lib/storage.ts`** (3579 lines): Public API with ~70 functions organized by domain:
  - Sales: `addSale()`, `getSalesByDate()`, `updateSale()`, `recordTaxedTransaction()`
  - Transfers: `addTransferWithTransaction()`, `getTransfersByType()`, `deleteTransfer()`
  - Operations: `addOperation()`, `getLastOperationForService()`, `getCurrentBalancesForService()`
  - Accounting: `addAccountingEntry()`, `getChartOfAccounts()`, `getJournalEntries()`, `seedCammeleonChart()`
- **`src/lib/database.ts`** (566 lines): Dexie schema, migrations, `executeFinancialTransaction()`:
  - `TransferType = 'zelle' | 'moncash' | 'natcash' | 'cam_transfert' | 'western_union' | 'moneygram' | 'autre'`
  - Tables: `products`, `sales`, `transfers`, `operations`, `accounts`, `accounting_entries`, `tax_configs`, `settings`, etc.
  - Current Dexie version: `.version(10)` — bump and add migration code when schema changes

---

## Forms & State Management

### No react-hook-form or Zod
- Use **controlled** `useState` for each field (e.g., `[amountGourdes, setAmountGourdes] = useState('')`)
- Validate in `handleSubmit()` before calling storage; show errors via `toast()` or inline state
- Currency inputs: use `parseDecimalInput(value: string): number` utility, always round to 2 decimals
- Examples: [TransferForm.tsx](src/components/TransferForm.tsx), [SalesForm.tsx](src/components/SalesForm.tsx)

### Balance Calculations (Dual Cash/Digital Ledger)
- Every `FinancialOperation` record includes `cash_before`, `cash_after`, `digital_before`, `digital_after`
- **NEVER** recompute balances manually; use storage helpers:
  - `getCurrentBalancesForService(service: TransferType, customName?: string)` → `{cash_balance, digital_balance}`
  - `getLastOperationForService(service: TransferType)` → last operation for audit trail
  - `getTypeBalance(service)` → consolidated balance across all operations
- Transfer rules: deposits increase cash, decrease digital (commission captured); withdrawals inverse
- Use `FinanceContext` (in `src/context/FinanceContext.tsx`) for reactive balance updates in forms

### Dates & Currency
- Dates stored as ISO strings (`YYYY-MM-DD`); format with `format(date, 'yyyy-MM-dd')` from `date-fns`
- Currency: dual GDES/USD; `settings.exchange_rate` and `settings.currency_symbol` from `getSettings()`
- Always persist amounts with 2 decimal precision

---

## Project-Specific Conventions

### File Organization
- **`src/pages/`**: Route-level components (Dashboard, Transfers, Accounting, Reports, etc.)
  - Fetch data in `useEffect`; render via sub-components
  - Examples: Dashboard.tsx, Transfers.tsx, Accounting.tsx, SaisieComptable.tsx (Caméléon journal entry page)
- **`src/components/`**: Reusable form/UI components
  - TransferForm.tsx, SalesForm.tsx, OperationForm.tsx—import storage helpers directly
  - Layout: AppLayout.tsx, AppHeader.tsx (consistent shell)
- **`src/components/ui/`**: Local shadcn primitives (Button, Input, Dialog, Toast, Sonner)
  - Do NOT install `@shadcn/ui` from npm—copy components locally if needed
- **`src/lib/pdf.ts`**: PDF generation for receipts, reports, exports
- **`src/utils/`**: Helper functions (transferAccountManager, transactionValidator, reportGenerators, etc.)
- **`src/context/`**: React Context—FinanceContext for balance state & validation

### Import Conventions
- Always use path alias `@/` (e.g., `@/lib/storage`, `@/components/ui/button`)
- Configured in `vite.config.ts`: `"@": path.resolve(__dirname, "./src")`
- Avoid relative imports; maintain consistency across codebase

### To Add a New Transfer Service
1. Extend `TransferType` union in `src/lib/database.ts` (line 39)
2. Add storage helpers in `src/lib/storage.ts`:
   - `addNewService()`, `getNewServiceByXXX()`, `updateFeeLogicForNewService()`
3. Update `TransferForm.tsx` and `OperationForm.tsx` to include new service in UI
4. Update balance rules if commission/fee structure differs

### ErrorBoundary & Error Handling
- Top-level `ErrorBoundary` in `src/App.tsx` catches unexpected errors
- Components use `try/catch` in async handlers; toast errors to user
- Console logs for debugging; never silently fail on storage operations

---

## Developer Workflows & Commands

| Task | Command |
|------|---------|
| Install dependencies | `npm i` (or `bun install`) |
| Dev server | `npm run dev` (port 8080, host `::`) |
| Production build | `npm run build` |
| Preview built app | `npm run preview` |
| Lint | `npm run lint` (ESLint) |
| Test | `npm run test` (Vitest) |

### Schema Changes & Migrations
1. Modify schema in `src/lib/database.ts` (add table, rename column, etc.)
2. Bump `.version()` (e.g., from 10 to 11)
3. Add migration handler in `db.version(11).upgrade(tx => { ... })`
4. Test locally by opening DevTools → Application → IndexedDB → ScarWriteDB; clear DB if needed

### PWA & Offline Behavior
- Service worker auto-updates via `vite-plugin-pwa` (`registerType: 'autoUpdate'`)
- PWA assets in `vite.config.ts`: `scarwrite.png`, `pwa-192x192.png`, `pwa-512x512.png`
- Keep asset names consistent; service worker re-checks on load
- Manifest config: theme/background color, display mode, icons

---

## Debugging Tips

### IndexedDB Inspection
```
Chrome DevTools → Application → IndexedDB → ScarWriteDB
→ Inspect tables: operations, transfers, sales, accounts, accounting_entries, etc.
```

### Balance Issues
- Inspect `operations` table; check `cash_after`/`digital_after` for each row
- Use `getLastOperationForService()` to trace operation history
- Verify `getCurrentBalancesForService()` against manual sum of operations

### Component Debugging
- Add console logs in `handleSubmit()` before/after storage calls
- Use React DevTools Profiler to check re-renders
- Check `FinanceContext` state via React DevTools Context inspector

---

## Do's & Don'ts

| ✅ Do | ❌ Don't |
|------|---------|
| Call storage helpers from components | Write `db.table.put()` directly in components |
| Use `@/` path imports consistently | Use relative imports like `../../../lib/storage` |
| Validate in `handleSubmit()` before persist | Ship unvalidated/untested schema changes |
| Use `getTaxConfigs()` + storage helpers for tax | Hardcode tax logic in UI components |
| Bump Dexie `.version()` on schema changes | Modify schema without migration |
| Use local shadcn in `src/components/ui/` | Install `@shadcn/ui` from npm |
| Test offline mode (DevTools → Network offline) | Assume internet always available |
| Follow controlled form pattern (`useState`) | Introduce react-hook-form/Zod without approval |
| Use `FinanceContext` for reactive balance state | Pass balances via component props everywhere |

---

## Quick Examples: Where to Make Changes

### Add a New Page
```tsx
// 1. Create src/pages/MyNewPage.tsx
export default function MyNewPage() {
  const [data, setData] = useState([]);
  useEffect(() => {
    (async () => setData(await getMyData()))();
  }, []);
  return <div>{/* render data */}</div>;
}

// 2. Register route in src/App.tsx
<Route path="/my-new-page" element={<MyNewPage />} />
```

### Add a Storage Helper
```tsx
// src/lib/storage.ts
export async function getMyData(): Promise<MyType[]> {
  return await db.my_table.toArray();
}
```

### Modify Balance Logic
Edit `getCurrentBalancesForService()` in `src/lib/storage.ts`; test via DevTools → IndexedDB.

---

If anything is unclear, specify the target task (feature, bugfix, refactor) and I will provide exact file edits with examples.

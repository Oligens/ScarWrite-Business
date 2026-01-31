import * as React from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getAllTransferAccounts, updateServiceBalances } from '@/utils/transferAccountManager';
import { getOperationById, deleteOperation, saveExpressTransaction } from '@/lib/storage';
import { generateOperationReceipt, downloadPDF } from '@/lib/pdf';
import { useLocation } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { ServiceBalanceDisplay } from '@/components/ServiceBalanceDisplay';

const OP_TYPES = [
  { key: 'transfer', label: 'Nouveau Transfert' },
  { key: 'deposit', label: 'Nouveau Dépôt' },
  { key: 'withdrawal', label: 'Nouveau Retrait' }
] as const;

export default function GuichetExpress() {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const editIdParam = params.get('edit');
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [step, setStep] = React.useState<number>(1);
  const [opType, setOpType] = React.useState<typeof OP_TYPES[number]['key']>('transfer');
  const [accounts, setAccounts] = React.useState<any[]>([]);
  const [selected, setSelected] = React.useState<any | null>(null);
  const [amount, setAmount] = React.useState('');
  const [fees, setFees] = React.useState('');
  const [commission, setCommission] = React.useState('');
  const [customName, setCustomName] = React.useState('');
  const [senderName, setSenderName] = React.useState('');
  const [receiverName, setReceiverName] = React.useState('');
  const { toast } = useToast();
  const navigate = useNavigate();

  React.useEffect(() => {
    const load = async () => {
      const all = await getAllTransferAccounts();
      setAccounts(all);
    };
    load();

    const handler = () => getAllTransferAccounts().then(setAccounts).catch(console.error);
    window.addEventListener('transfer-accounts-updated', handler);

    // Load legacy app_settings transfer_accounts mirror (if present) to avoid initial zero balances
    try {
      const raw = localStorage.getItem('app_settings');
      if (raw) {
        const app = JSON.parse(raw || '{}');
        if (Array.isArray(app.transfer_accounts) && app.transfer_accounts.length > 0) {
          // Merge with DB accounts: prefer DB values but fill missing from app_settings
          (async () => {
            const dbAccs = await getAllTransferAccounts();
            const merged = dbAccs.map(a => {
              const mirror = (app.transfer_accounts || []).find((t: any) => t.service_id === a.service_id || t.service_name === a.service_name);
              if (mirror) return { ...a, balance_cash: mirror.balance_cash ?? a.balance_cash, balance_digital: mirror.balance_digital ?? a.balance_digital };
              return a;
            });
            setAccounts(merged);
          })();
        }
      }
    } catch (e) { /* ignore */ }

    return () => window.removeEventListener('transfer-accounts-updated', handler);
  }, []);

  // If opened in edit mode with ?edit=<operationId>
  React.useEffect(() => {
    const tryLoadEdit = async () => {
      if (!editIdParam) return;
      try {
        const op = await getOperationById(editIdParam);
        if (!op) return;
        setEditingId(op.id);
        setOpType(op.operation_type || 'transfer');
        // find account by service_name
        const accs = await getAllTransferAccounts();
        const found = accs.find(a => a.service_id === op.service_name || a.service_name === op.service_name || a.id === op.service_name);
        if (found) setSelected(found);
        setAmount(String(((op as any).amount_gourdes || (op as any).amount_gdes || (op as any).amount || 0)));
        setFees(String(((op as any).fees || 0)));
        setCommission(String(((op as any).commission || 0)));
        setSenderName(((op as any).sender_name || (op as any).sender || ''));
        setReceiverName(((op as any).receiver_name || (op as any).receiver || ''));
        if (op.custom_service_name) setCustomName(op.custom_service_name);
      } catch (err) {
        console.error('Could not load edit operation', err);
      }
    };
    tryLoadEdit();
  }, [editIdParam]);

  const parsedAmount = parseFloat(amount.replace(/,/g, '')) || 0;
  const parsedFees = parseFloat(fees.replace(/,/g, '')) || 0;
  const parsedCommission = parseFloat(commission.replace(/,/g, '')) || 0;

  // Compute preview synchronously (no hooks) to avoid typing issues with React namespace
  const preview = (() => {
    if (!selected) return null;
    const cash = selected.balance_cash || 0;
    const digital = selected.balance_digital || 0;
    if (opType === 'withdrawal') {
      return {
        cashAfter: Math.round((cash - parsedAmount) * 100) / 100,
        digitalAfter: Math.round((digital + parsedAmount + parsedFees + parsedCommission) * 100) / 100
      }
    }
    return {
      cashAfter: Math.round((cash + parsedAmount + parsedFees) * 100) / 100,
      digitalAfter: Math.round((digital - parsedAmount - parsedCommission) * 100) / 100
    }
  })();

  const isInsufficient = (() => {
    if (!selected) return false;
    if (opType === 'withdrawal') {
      return (selected.balance_cash || 0) < parsedAmount;
    }
    return (selected.balance_digital || 0) < (parsedAmount + parsedCommission);
  })();

  const handleSave = async () => {
    if (!selected) return;
    if (isInsufficient) {
      toast({ title: 'Erreur', description: 'Solde insuffisant', variant: 'destructive' });
      return;
    }

    try {
      // If editing existing operation, remove it first to perform inverse mirror
      if (editingId) {
        try {
          await deleteOperation(editingId);
        } catch (delErr) {
          console.warn('Could not delete original operation before edit:', delErr);
        }
      }
      // Use the centralized save helper so we persist transfer+operation and history
      const saved = await saveExpressTransaction({
        type: opType,
        service: selected.service_id || selected.id || selected.service_name,
        sender: senderName || undefined,
        receiver: receiverName || undefined,
        amount: parsedAmount,
        fees: parsedFees,
        commission: parsedCommission,
        custom_service_name: customName || undefined,
      });

      if (saved) {
        // download receipt when possible
        try {
          if (saved.operationId) {
            const op = await getOperationById(saved.operationId);
            if (op) {
              const doc = generateOperationReceipt(op);
              downloadPDF(doc, `recu-operation-${op.operation_number || op.id}.pdf`);
            }
          }
        } catch (pdfErr) {
          console.warn('Could not generate receipt PDF:', pdfErr);
        }

        toast({ title: 'Succès', description: 'Transaction enregistrée et soldes mis à jour', variant: 'default' });
        navigate('/archives');
      } else {
        toast({ title: 'Erreur', description: 'Impossible de mettre à jour le service', variant: 'destructive' });
      }
    } catch (err) {
      console.error(err);
      toast({ title: 'Erreur', description: 'Une erreur est survenue', variant: 'destructive' });
    }
  };

  return (
    <div className="min-h-screen p-6 bg-[#0a192f] text-white">
      <div className="max-w-5xl mx-auto bg-[#112240] border-2 border-[#D4AF37] rounded-3xl p-8 shadow-2xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <Button className="bg-[#D4AF37] text-[#0a192f] px-4 py-2 font-semibold" onClick={() => navigate(-1)}>Retour</Button>
          </div>
          <h1 className="text-[#D4AF37] text-center text-2xl font-bold tracking-widest">Guichet Express</h1>
          <div style={{ width: 96 }} />
        </div>

        {/* Step 1: Op Type */}
        <div className="flex justify-center gap-4 mb-6">
          {OP_TYPES.map(o => (
            <Button
              key={o.key}
              className={`px-6 py-3 ${opType === o.key ? 'bg-[#D4AF37] text-[#0a192f]' : 'bg-transparent border border-[#D4AF37] text-white'}`}
              onClick={() => setOpType(o.key)}
            >
              {o.label}
            </Button>
          ))}
        </div>

        {/* Step 2: Select Service */}
        <div className="mb-6">
          <div className="bg-[#0f2744] p-4 rounded-md">
            <div className="grid grid-cols-3 gap-3">
              {accounts.map(acc => (
                <button
                  key={acc.id}
                  onClick={() => setSelected(acc)}
                  className={`text-left p-3 rounded border ${selected?.id === acc.id ? 'border-[#D4AF37] bg-[#12304f]' : 'border-transparent hover:bg-[#12304f]/50'}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="font-semibold">{acc.service_name}</div>
                    <div className="text-xs text-white/70">{acc.currency}</div>
                  </div>
                  {/* Hide balances here for privacy / design conformity */}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Step 3: Form */}
        {selected && (
          <div className="bg-[#0b2136] p-6 rounded-md">
            <div className="flex items-center justify-between mb-4">
              <div className="text-lg font-bold text-[#D4AF37]">{OP_TYPES.find(o => o.key === opType)?.label} - {selected.service_name.toUpperCase()}</div>
              <div className="text-sm text-white/70">Devise: {selected.currency}</div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="space-y-1">
                <Label className="text-white/80">Expéditeur (nom)</Label>
                <Input value={senderName} onChange={(e) => setSenderName(e.target.value)} placeholder="Nom de l'expéditeur" />
              </div>
              <div className="space-y-1">
                <Label className="text-white/80">Bénéficiaire (nom)</Label>
                <Input value={receiverName} onChange={(e) => setReceiverName(e.target.value)} placeholder="Nom du bénéficiaire" />
              </div>
              <div className="space-y-1">
                <Label className="text-white/80">Montant</Label>
                <Input value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" />
              </div>
              <div className="space-y-1">
                <Label className="text-white/80">Frais</Label>
                <Input value={fees} onChange={(e) => setFees(e.target.value)} placeholder="0" />
              </div>
              <div className="space-y-1">
                <Label className="text-white/80">Commission</Label>
                <Input value={commission} onChange={(e) => setCommission(e.target.value)} placeholder="0" />
              </div>
              {selected.service_id === 'autre' && (
                <div className="space-y-1">
                  <Label className="text-white/80">Nom du service</Label>
                  <Input value={customName} onChange={(e) => setCustomName(e.target.value)} placeholder="Ex: Sendwave" />
                </div>
              )}
            </div>

            {/* Preview balances */}
            <div className="mb-4">
              <ServiceBalanceDisplay transferType={selected.service_id} customTypeName={selected.service_name} balances={{ cash: selected.balance_cash, digital: selected.balance_digital }} previewBalances={{ cash: preview?.cashAfter ?? 0, digital: preview?.digitalAfter ?? 0 }} isInsufficientBalance={isInsufficient} senderName={senderName} receiverName={receiverName} />
            </div>

            <div className="flex justify-center gap-4">
              <Button className="bg-[#D4AF37] text-[#0a192f] px-8 py-3 font-bold" onClick={handleSave} disabled={isInsufficient}>Enregistrer</Button>
              <Button className="bg-transparent border border-white/20 text-white px-8 py-3" onClick={() => setSelected(null)}>Changer de service</Button>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}

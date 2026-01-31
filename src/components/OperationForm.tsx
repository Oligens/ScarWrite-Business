import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, Save, ArrowLeft, ArrowRightLeft, PiggyBank, Wallet, Printer, DollarSign, Banknote, Smartphone } from "lucide-react";
import { generateClientReceipt } from "@/lib/pdf";
import { cn } from "@/lib/utils";
import { getTransferTypeName } from "@/components/TransferTypeSelector";
import { 
  TransferType, 
  OperationType,
  parseDecimalInput,
  addOperation,
  updateOperation,
  getSettings,
  getCurrentBalancesForService
} from "@/lib/storage";
import { getAllTransferAccounts } from '@/utils/transferAccountManager';
import { getOperationById } from "@/lib/storage";
import { FinancialOperation } from "@/lib/database";
import { getLastOperationForService } from "@/lib/database";
import { ReceiptGenerator } from "./ReceiptGenerator";
import { useToast } from "@/hooks/use-toast";
import { Checkbox } from "@/components/ui/checkbox";
import { ServiceBalanceDisplay } from "./ServiceBalanceDisplay";

interface OperationFormProps {
  operationType: OperationType;
  transferType: TransferType;
  customTypeName?: string;
  onBack: () => void;
  onSuccess: () => void;
  editingOperation?: FinancialOperation;
}

const operationLabels: Record<OperationType, { title: string; icon: React.ReactNode; description: string }> = {
  transfer: { title: "Transfert", icon: <ArrowRightLeft className="h-5 w-5" />, description: "Numérique ↓ | Cash ↑" },
  deposit: { title: "Dépôt", icon: <PiggyBank className="h-5 w-5" />, description: "Cash ↓ | Numérique ↑" },
  withdrawal: { title: "Retrait", icon: <Wallet className="h-5 w-5" />, description: "Numérique ↓ | Cash ↑" },
};

export function OperationForm({ operationType, transferType, customTypeName, onBack, onSuccess, editingOperation }: OperationFormProps) {
  const { toast } = useToast();
  const settings = getSettings();
  const [currentBalances, setCurrentBalances] = useState({ cash: 0, digital: 0 });
  const [isLoadingBalances, setIsLoadingBalances] = useState(true);
  
  const [date, setDate] = useState<Date>(editingOperation ? new Date(editingOperation.operation_date) : new Date());
  const [amountGdes, setAmountGdes] = useState(editingOperation ? editingOperation.amount_gdes.toString() : '');
  const [amountUsd, setAmountUsd] = useState(editingOperation?.amount_usd?.toString() || '');
  const [exchangeRate, setExchangeRate] = useState(editingOperation?.exchange_rate?.toString() || '');
  const [fees, setFees] = useState(editingOperation?.fees?.toString() || '');
  const [commission, setCommission] = useState(editingOperation?.commission?.toString() || '');
  const [senderName, setSenderName] = useState(editingOperation?.sender_name || '');
  const [senderPhone, setSenderPhone] = useState(editingOperation?.sender_phone || '');
  const [receiverName, setReceiverName] = useState(editingOperation?.receiver_name || '');
  const [receiverPhone, setReceiverPhone] = useState(editingOperation?.receiver_phone || '');
  const [note, setNote] = useState(editingOperation?.notes || '');
  const [operationNumber, setOperationNumber] = useState(editingOperation?.operation_number || '');

  const [reportOptions, setReportOptions] = useState({
    totalOperations: true, totalCash: true, totalDigital: true, totalFees: true, totalCommissions: true,
    showCashAfter: true, showDigitalAfter: true, showBalanceCash: true, showBalanceDigital: true,
  });

  const [showCashBalance, setShowCashBalance] = useState(true);
  const [showDigitalBalance, setShowDigitalBalance] = useState(true);

  // New: payment source state
  const [selectedSource, setSelectedSource] = useState<'caisse' | 'banque' | 'mobile'>('caisse');
  const [transferServices, setTransferServices] = useState<any[]>([]);
  const [selectedMobileServiceId, setSelectedMobileServiceId] = useState<string | null>(customTypeName || null);

  useEffect(() => {
    const loadBalances = async () => {
      try {
        const balances = await getCurrentBalancesForService(transferType, customTypeName);
        console.log(`[OperationForm] Loaded balances for ${transferType}/${customTypeName}:`, balances);
        setCurrentBalances(balances);
      } catch (error) { console.error(error); }
      finally { setIsLoadingBalances(false); }
    };
    loadBalances();
    // load transfer services for mobile selection
    (async () => {
      try {
        const svcs = await getAllTransferAccounts();
        setTransferServices(svcs || []);
        if (svcs && svcs.length && !selectedMobileServiceId) setSelectedMobileServiceId(svcs[0].service_id || svcs[0].id);
      } catch (e) { console.warn(e); }
    })();
  }, [transferType, customTypeName]);

  const config = operationLabels[operationType];
  const typeName = getTransferTypeName(transferType, customTypeName);
  const isEditMode = !!editingOperation;
  const [lastOperation, setLastOperation] = useState<FinancialOperation | null>(editingOperation || null);
  const [savedOperation, setSavedOperation] = useState<FinancialOperation | null>(null);

  const parsedAmountGdes = parseDecimalInput(amountGdes) || 0;
  const parsedFees = parseDecimalInput(fees) || 0;
  const parsedCommission = parseDecimalInput(commission) || 0;

  const calculatePreviewBalances = () => {
    const cashBefore = currentBalances.cash;
    const digitalBefore = currentBalances.digital;
    let cashAfter = cashBefore;
    let digitalAfter = digitalBefore;

    if (operationType === 'withdrawal') {
      cashAfter = cashBefore - parsedAmountGdes;
      digitalAfter = digitalBefore + parsedAmountGdes + parsedFees + parsedCommission;
    } else {
      cashAfter = cashBefore + parsedAmountGdes + parsedFees + parsedCommission;
      digitalAfter = digitalBefore - parsedAmountGdes;
    }
    return { cashAfter, digitalAfter };
  };

  const { cashAfter: previewCash, digitalAfter: previewDigital } = calculatePreviewBalances();

  // Validate balance
  // New: determine insufficiency based on selected source
  let isInsufficientBalance = false;
  if (selectedSource === 'caisse') {
    const s = getSettings();
    isInsufficientBalance = Number(s.current_cash || 0) < parsedAmountGdes;
  } else if (selectedSource === 'banque') {
    const s = getSettings();
    isInsufficientBalance = Number(s.current_bank || 0) < parsedAmountGdes;
  } else {
    // mobile -> use currentBalances.digital
    isInsufficientBalance = currentBalances.digital < parsedAmountGdes;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = {
        // include payment source info for storage layer
        payment_source: selectedSource,
        payment_service_id: selectedSource === 'mobile' ? selectedMobileServiceId : undefined,
        operation_type: operationType,
        service_name: transferType,
        custom_service_name: customTypeName,
        operation_date: date.toISOString().slice(0, 10),
        sender_name: senderName,
        receiver_name: receiverName,
        amount_gdes: parsedAmountGdes,
        fees: parsedFees,
        commission: parsedCommission,
        notes: note
      };
      console.log(`[OperationForm] Submitting operation:`, data);
      let createdOp: FinancialOperation | undefined;
      if (isEditMode && editingOperation) {
        // Preserve payment_source if editing
        await updateOperation(editingOperation.id, data as any);
        // fetch updated op
        createdOp = await getOperationById(editingOperation.id) as FinancialOperation;
      } else {
        createdOp = await addOperation(data as any);
      }
      console.log(`[OperationForm] Operation submitted successfully`, createdOp);
      // Keep form open and show receipt button — call onSuccess when user finishes
      if (createdOp) {
        setSavedOperation(createdOp);
        setLastOperation(createdOp);
        toast({ title: "Opération enregistrée", description: `N° ${createdOp.operation_number}` });
      } else {
        toast({ title: "Opération enregistrée" });
      }
    } catch (err) { 
      console.error(`[OperationForm] Error submitting:`, err);
      toast({ title: "Erreur", variant: "destructive" }); 
    }
  };

  // Cast pour corriger l'erreur 2786
  const PopoverComp = Popover as any;

  return (
    <form onSubmit={handleSubmit} className="p-4 space-y-6">
      <div className="flex items-center justify-between">
        <Button type="button" onClick={onBack} className="bg-amber-400 text-black font-bold hover:bg-amber-500 rounded-lg px-3 py-2"><ArrowLeft /> Retour</Button>
        <h2 className="text-xl font-bold">{config.title} - {typeName}</h2>
        <div className="flex items-center gap-2">
          {savedOperation ? (
            <ReceiptGenerator
              data={{
                operationNumber: `#OP-${savedOperation.operation_number}`,
                operationDate: savedOperation.operation_date,
                operationType: operationType === 'withdrawal' ? 'retrait' : (operationType === 'deposit' ? 'depot' : 'transfert'),
                serviceType: getTransferTypeName(transferType, customTypeName),
                principalAmount: savedOperation.amount_gdes,
                fees: savedOperation.fees || 0,
                senderName: savedOperation.sender_name || savedOperation.sender_phone,
                receiverName: savedOperation.receiver_name || savedOperation.receiver_phone,
                account: undefined,
              }}
            />
          ) : null}
          <Button type="submit" className="bg-blue-600"><Save className="mr-2" /> Enregistrer</Button>
          <Button type="button" variant="outline" onClick={() => onSuccess()}>
            Terminer
          </Button>
        </div>
      </div>

      {/* Payment source pills (Luxury style) */}
      <div className="space-y-3">
        <div className="flex items-center gap-4">
          <button type="button" onClick={() => setSelectedSource('caisse')} className={`${selectedSource === 'caisse' ? 'border-2 border-[#D4AF37] shadow-[0_0_12px_rgba(212,175,55,0.18)]' : 'border'} rounded-full px-4 py-2 bg-transparent`}>
            <span className="mr-2">💵</span> Caisse
          </button>
          <button type="button" onClick={() => setSelectedSource('banque')} className={`${selectedSource === 'banque' ? 'border-2 border-[#D4AF37] shadow-[0_0_12px_rgba(212,175,55,0.18)]' : 'border'} rounded-full px-4 py-2 bg-transparent`}>
            <span className="mr-2">🏦</span> Banque
          </button>
          <button type="button" onClick={() => setSelectedSource('mobile')} className={`${selectedSource === 'mobile' ? 'border-2 border-[#D4AF37] shadow-[0_0_12px_rgba(212,175,55,0.18)]' : 'border'} rounded-full px-4 py-2 bg-transparent`}>
            <span className="mr-2">📱</span> Mobile Money
          </button>

          {selectedSource === 'mobile' && (
            <select value={selectedMobileServiceId || ''} onChange={(e) => setSelectedMobileServiceId(e.target.value || null)} className="ml-4 bg-transparent border rounded px-3 py-2 text-white">
              {transferServices.map((s) => (
                <option key={s.id || s.service_id} value={s.service_id || s.id}>{s.service_name || s.display_name || s.service_id || s.id}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label className="font-semibold text-black">Date</Label>
          <PopoverComp>
            <PopoverTrigger asChild>
              <Button variant="outline" className="w-full text-left font-normal">
                <CalendarIcon className="mr-2 h-4 w-4" />
                {date.toLocaleDateString()}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={date} onSelect={(d) => d && setDate(d)} /></PopoverContent>
          </PopoverComp>
        </div>
        <div className="space-y-2">
          <Label className="font-semibold text-black">N° Rapport</Label>
          <Input value={operationNumber} disabled className="border-slate-400 text-black" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Input placeholder="Expéditeur" value={senderName} onChange={(e) => setSenderName(e.target.value)} className="border-slate-400 text-black" />
        <Input placeholder="Bénéficiaire" value={receiverName} onChange={(e) => setReceiverName(e.target.value)} className="border-slate-400 text-black" />
      </div>

      {/* Montant moved up and prioritized */}
      <div className="grid grid-cols-3 gap-4">
        <div><Label className="font-semibold text-black">Montant</Label><Input value={amountGdes} onChange={(e) => setAmountGdes(e.target.value)} className="border-slate-400 text-black" /></div>
        <div><Label className="font-semibold text-black">Frais</Label><Input value={fees} onChange={(e) => setFees(e.target.value)} className="border-slate-400 text-black" /></div>
        <div><Label className="font-semibold text-black">Commission</Label><Input value={commission} onChange={(e) => setCommission(e.target.value)} className="border-slate-400 text-black" /></div>
      </div>

      {/* compact preview badges */}
      <div className="flex gap-4">
        <div className="px-4 py-2 rounded-lg border border-white/10 bg-[#061020]">
          <div className="text-xs text-muted-foreground">Cash (Après)</div>
          <div className="font-semibold text-white">{previewCash.toLocaleString()} G</div>
        </div>
        <div className="px-4 py-2 rounded-lg border border-white/10 bg-[#061020]">
          <div className="text-xs text-muted-foreground">Numérique (Après)</div>
          <div className="font-semibold text-white">{previewDigital.toLocaleString()} G</div>
        </div>
      </div>

      {/* Submit Button with validation */}
      <div className="flex gap-2">
        <Button 
          type="submit" 
          disabled={isInsufficientBalance}
          className={`flex-1 ${isInsufficientBalance ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-600'}`}
        >
          <Save className="mr-2" /> Enregistrer
        </Button>
        <Button type="button" variant="outline" onClick={() => onSuccess()}>
          Terminer
        </Button>
      </div>
    </form>
  );
}
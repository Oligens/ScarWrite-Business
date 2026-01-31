import * as React from 'react';
import { Download, Edit, FileText } from '@/lib/lucide-react';
import { Button } from '@/components/ui/button';
import { getOperations, getOperationById } from '@/lib/storage';
import { generateOperationReceipt, downloadPDF } from '@/lib/pdf';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';

export default function ArchivesRecus() {
  const [operations, setOperations] = React.useState<any[]>([]);
  const { toast } = useToast();
  const navigate = useNavigate();

  React.useEffect(() => {
    const load = async () => {
      try {
        const ops = await getOperations();
        // sort desc
        ops.sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        setOperations(ops);
      } catch (err) {
        console.error('load archives failed', err);
      }
    };
    load();

    const handler = () => load();
    try { window.addEventListener('ledger-updated', handler); } catch {}
    return () => { try { window.removeEventListener('ledger-updated', handler); } catch {} };
  }, []);

  const handleDownload = async (op: any) => {
    try {
      const doc = generateOperationReceipt(op);
      downloadPDF(doc, `recu-operation-${op.operation_number || op.id}.pdf`);
      toast({ title: 'Reçu téléchargé' });
    } catch (err) {
      console.error(err);
      toast({ title: 'Erreur', description: 'Impossible de générer le reçu', variant: 'destructive' });
    }
  };

  const handleEdit = (op: any) => {
    navigate(`/guichet-express?edit=${op.id}`);
  };

  return (
    <div className="min-h-screen bg-[#0a192f] p-10 text-white">
      <div className="max-w-5xl mx-auto">
        <header className="mb-8 flex items-center justify-between">
          <div>
            <Button className="bg-[#D4AF37] text-[#0a192f] px-4 py-2 font-semibold" onClick={() => navigate(-1)}>Retour</Button>
          </div>
          <div className="text-center">
            <h1 className="text-4xl font-serif italic text-[#D4AF37]">ScarWrite</h1>
            <h2 className="text-2xl font-bold text-[#D4AF37]">Archives & Réçus</h2>
          </div>
          <div style={{ width: 96 }} />
        </header>

        <div className="space-y-6">
          {operations.map((op) => (
            <div key={op.id} className="group relative bg-[#112240] border-2 border-[#D4AF37] rounded-2xl p-6 flex items-center justify-between">
              <div>
                <div className="text-sm font-bold tracking-widest uppercase">N° Opération: <span className="font-normal">{op.operation_number ? `#OP-${op.operation_number}` : op.id}</span></div>
                <div className="mt-2 text-sm">Date: {new Date(op.operation_date || op.created_at).toLocaleString('fr-FR')}</div>
                <div className="mt-1 text-sm">Type: <span className="text-white font-semibold">{op.operation_type}</span></div>
                <div className="mt-1 text-sm">Service: <span className="text-white font-semibold">{op.service_name}{op.custom_service_name ? ` - ${op.custom_service_name}` : ''}</span></div>
                <div className="mt-1 text-sm">Expéditeur: {op.sender_name || op.sender_phone || '-'}</div>
                <div className="mt-1 text-sm">Recepteur: {op.receiver_name || op.receiver_phone || '-'}</div>
              </div>

              <div className="flex flex-col items-center gap-3">
                <Button className="w-14 h-14 rounded-full border-2 border-[#D4AF37] text-[#D4AF37] bg-transparent hover:bg-[#D4AF37] hover:text-[#0a192f]" onClick={() => handleDownload(op)}>
                  <Download className="h-6 w-6" />
                </Button>
                <Button className="w-14 h-14 rounded-full border-2 border-[#D4AF37] text-[#D4AF37] bg-transparent hover:bg-[#D4AF37] hover:text-[#0a192f]" onClick={() => handleEdit(op)}>
                  <Edit className="h-6 w-6" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

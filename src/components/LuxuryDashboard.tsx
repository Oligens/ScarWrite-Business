import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, Receipt, Package, Users, 
  Calendar, BookOpen, HelpCircle, Settings, Edit, 
  BarChart3, Wallet, Smartphone, Lock, Check 
} from '@/lib/lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { getSettings, saveSettings } from '@/lib/storage';
import AnimatedAmount from '@/components/AnimatedAmount';
import type { AppSettings, TransferAccount } from '@/types/settings';
import { useToast } from '@/hooks/use-toast';

// Helper pour Tailwind
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function LuxuryDashboard() {
  const [activeTab, setActiveTab] = useState('Saisi Comptable');
  const { toast } = useToast();

  // Local states for the luxury form
  const [montant, setMontant] = useState('');
  const [selectedSource, setSelectedSource] = useState<'Caisse' | 'Banque' | 'Mobile Money'>('Caisse');
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [successAnimation, setSuccessAnimation] = useState(false);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [isLocked, setIsLocked] = useState(false);

  const menuItems = [
    { name: 'Dashboard', icon: LayoutDashboard },
    { name: 'Transactions', icon: Receipt },
    { name: 'Produits', icon: Package },
    { name: 'Clients', icon: Users },
    { name: 'Fournisseurs', icon: Package },
    { name: 'Calendrier', icon: Calendar },
    { name: 'Comptabilité', icon: BookOpen },
    { name: 'Fiscalité', icon: HelpCircle },
    { name: 'Saisi Comptable', icon: Edit },
    { name: 'Rapport', icon: BarChart3 },
    { name: 'Paramètres', icon: Settings },
  ];

  // Handler to validate and sync settings (typed)
  const handleUpdateSettings = (newSettings: AppSettings) => {
    setSettings(newSettings);
    try { localStorage.setItem('app_settings', JSON.stringify(newSettings)); } catch (e) { /* ignore */ }
  };

  useEffect(() => {
    try {
      const raw = localStorage.getItem('app_settings');
      if (raw) {
        setSettings(JSON.parse(raw) as AppSettings);
      } else {
        const s = getSettings();
        if (s) setSettings(s as any);
      }
    } catch (e) {
      const s = getSettings();
      if (s) setSettings(s as any);
    }
  }, []);

  const handleLuxuryValidate = async () => {
    if (!settings) return;
    try {
      const montantSaisi = parseFloat(montant.replace(/,/g, '.')) || 0;
      const updated = { ...settings } as AppSettings;

      if (selectedSource === 'Caisse') {
        const current = Number(updated.caisse_5311 || updated.current_cash || 0);
        const next = Math.round((current - montantSaisi) * 100) / 100;
        updated.caisse_5311 = String(next);
        updated.current_cash = next;
      } else if (selectedSource === 'Banque') {
        const current = Number(updated.banque_5120 || updated.current_bank || 0);
        const next = Math.round((current - montantSaisi) * 100) / 100;
        updated.banque_5120 = String(next);
        updated.current_bank = next;
      } else if (selectedSource === 'Mobile Money') {
        updated.transfer_accounts = (updated.transfer_accounts || []).map((svc: TransferAccount) => {
          if (svc.service_id === selectedServiceId) {
            const newDigital = Math.round(((Number(svc.balance_digital || 0) - montantSaisi) || 0) * 100) / 100;
            return { ...svc, balance_digital: newDigital };
          }
          return svc;
        });
      }

      // Persist locally and in DB
      handleUpdateSettings(updated);
      await saveSettings(updated as any);

      setSuccessAnimation(true);
      try { toast({ title: 'Succès', description: "Écriture validée et Paramètres synchronisés !" }); } catch (e) {}
      setTimeout(() => { setMontant(''); setSuccessAnimation(false); }, 1200);
    } catch (err) {
      console.error('handleLuxuryValidate error', err);
      try { toast({ title: 'Erreur', description: 'Impossible de synchroniser les paramètres', variant: 'destructive' }); } catch (e) {}
    }
  };

  return (
    <div className="flex h-screen bg-[#0F1115] text-white font-sans selection:bg-gold/30">
      
      {/* SIDEBAR LUXURY */}
      <aside className="w-64 bg-[#161920] border-r border-white/5 flex flex-col">
        <div className="p-8">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-[#D4AF37] to-[#B8860B] rounded-lg shadow-[0_0_15px_rgba(212,175,55,0.3)]" />
            <h1 className="text-xl font-black tracking-tighter italic">ScarWrite</h1>
          </div>
        </div>

        <nav className="flex-1 px-4 space-y-1 overflow-y-auto custom-scrollbar">
          {menuItems.map((item) => (
            <button
              key={item.name}
              onClick={() => setActiveTab(item.name)}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-300",
                activeTab === item.name 
                  ? "bg-[#D4AF37]/10 text-[#D4AF37] shadow-[inset_0_0_10px_rgba(212,175,55,0.05)]" 
                  : "text-gray-500 hover:text-gray-300 hover:bg-white/5"
              )}
            >
              <item.icon width={18} height={18} className={activeTab === item.name ? "text-[#D4AF37]" : ""} />
              {item.name}
            </button>
          ))}
        </nav>
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 flex flex-col overflow-hidden">
        
        {/* HEADER */}
        <header className="h-20 border-b border-white/5 flex items-center justify-between px-10 bg-[#161920]/50 backdrop-blur-xl">
          <div>
            <h2 className="text-xs uppercase tracking-[4px] text-gray-500 font-bold">Executive Summary</h2>
            <p className="text-[10px] text-gray-600 font-mono">FRIDAY, JANUARY 30, 2026</p>
          </div>
          <div className="flex items-center gap-6">
             <div className="h-8 w-[1px] bg-white/10" />
             <div className="flex gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">System Online</span>
             </div>
          </div>
        </header>

        {/* DASHBOARD GRID */}
        <div className="flex-1 p-10 overflow-y-auto">
          <div className="grid grid-cols-12 gap-6 h-full min-h-[600px]">
            
            {/* SAISIE INTELLIGENTE */}
            <section className="col-span-4 bg-[#1C1F26] rounded-[32px] border border-white/5 p-8 flex flex-col shadow-2xl">
              <h3 className="text-[10px] uppercase tracking-[3px] text-[#D4AF37] font-black mb-10">Saisie Intelligente</h3>
              
              <div className="space-y-8 flex-1">
                <div>
                  <label className="text-[10px] uppercase text-gray-500 font-bold mb-2 block">Montant (GDES)</label>
                  <input 
                    type="text" 
                    placeholder="499.00" 
                    value={montant}
                    onChange={(e) => setMontant(e.target.value)}
                    className="w-full bg-transparent border-b border-white/10 py-4 text-4xl font-light focus:outline-none focus:border-[#D4AF37] transition-all placeholder:text-white/5"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase text-gray-500 font-bold mb-2 block">Libellé</label>
                  <input 
                    type="text" 
                    placeholder="Achat Laptop ASUS ZenBook" 
                    className="w-full bg-[#161920] border border-white/5 rounded-2xl p-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#D4AF37]/50"
                  />
                </div>

                <div className="space-y-3">
                   <label className="text-[10px] uppercase text-gray-500 font-bold block">Payment Source</label>
                   <div className="grid grid-cols-3 gap-2">
                      {['Caisse', 'Banque', 'Mobile Money'].map((s) => (
                        <button key={s} onClick={() => setSelectedSource(s as any)} className={`py-3 rounded-xl border border-white/5 text-[10px] font-bold uppercase transition-all ${selectedSource === s ? 'bg-[#D4AF37] text-black' : 'hover:bg-white/5'}`}>
                          {s}
                        </button>
                      ))}
                   </div>
                </div>
              </div>
            </section>

            {/* SMART MAPPING (CENTER) */}
            <section className="col-span-4 bg-[#1C1F26] rounded-[32px] border border-white/5 p-8 flex flex-col items-center justify-center relative overflow-hidden shadow-2xl">
              <div className="absolute inset-0 bg-gradient-to-b from-[#D4AF37]/5 to-transparent pointer-events-none" />
              <h3 className="text-[10px] uppercase tracking-[3px] text-[#D4AF37] font-black mb-10 z-10">Smart Mapping</h3>
              
              <div className="relative z-10 w-full flex justify-center">
                {/* Visual Representation of Hexagons/Nodes */}
                <div className="grid grid-cols-4 gap-4 opacity-20">
                   {[...Array(16)].map((_, i) => (
                     <div key={i} className="w-12 h-12 border border-[#D4AF37] rotate-45 flex-shrink-0" />
                   ))}
                </div>
                {/* Central Active Node */}
                <div className="absolute inset-0 flex items-center justify-center">
                   <div className="w-32 h-32 bg-black border-2 border-[#D4AF37] rounded-3xl rotate-45 shadow-[0_0_50px_rgba(212,175,55,0.2)] flex items-center justify-center">
                      <div className="-rotate-45 flex flex-col items-center">
                        <Smartphone className="text-[#D4AF37] mb-1" width={24} height={24} />
                        <span className="text-[10px] font-bold text-white uppercase">Orange</span>
                        <span className="text-[8px] text-[#D4AF37] font-mono tracking-tighter">MAMEY</span>
                      </div>
                   </div>
                </div>
              </div>
            </section>

            {/* DISPONIBILITÉS (RIGHT) */}
            <section className="col-span-4 bg-[#1C1F26] rounded-[32px] border border-white/5 p-8 flex flex-col shadow-2xl">
              <h3 className="text-[10px] uppercase tracking-[3px] text-[#D4AF37] font-black mb-10">Disponibilités Initiales (Actif)</h3>

              <div className="space-y-6">
                <AnimatedAmount label="Caisse Espèces (5311)" value={settings?.current_cash || 0} isLocked={isLocked} />

                <AnimatedAmount label="Solde Banque (5120)" value={settings?.current_bank || 0} isLocked={isLocked} isGold={true} />

                {/* Section Mobile Money Typée */}
                <div className="pt-6 space-y-3">
                   {(settings?.transfer_accounts || []).map((svc: TransferAccount) => (
                     <div key={svc.service_id} className="flex items-center justify-between px-4 py-2 bg-white/5 rounded-lg">
                        <span className="text-[10px] text-gray-400 font-bold uppercase">{svc.service_name}</span>
                        <span className={cn("font-mono text-[10px]", isLocked ? "blur-sm" : "")}>{svc.balance_digital.toLocaleString()} G</span>
                     </div>
                   ))}
                </div>
              </div>
            </section>
          </div>

          {/* ACTION BUTTONS */}
          <div className="mt-10 flex justify-center gap-6">
             <button onClick={() => handleLuxuryValidate()} className="flex items-center gap-3 px-12 py-5 rounded-2xl bg-gradient-to-r from-[#D4AF37] to-[#B8860B] text-black font-black uppercase tracking-[2px] text-sm shadow-[0_20px_40px_rgba(212,175,55,0.2)] hover:scale-105 active:scale-95 transition-all cursor-pointer">
               <Check width={20} height={20} />
               Valider l'écriture
             </button>
             <button className="flex items-center gap-3 px-8 py-5 rounded-2xl bg-white/5 border border-white/10 text-gray-400 font-bold uppercase tracking-[2px] text-xs hover:bg-white/10 transition-all">
                <Lock width={16} height={16} />
                Mode Coffre-Fort
             </button>
          </div>
        </div>
      </main>
    </div>
  );
}

// LuxuryDashboard component file (AnimatedAmount is provided by src/components/AnimatedAmount.tsx)

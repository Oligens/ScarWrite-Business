import React from 'react';

interface AnimatedAmountProps {
  value: number;
  label: string;
  isLocked: boolean;
  isGold?: boolean;
}

const AnimatedAmount: React.FC<AnimatedAmountProps> = ({ value, label, isLocked, isGold }) => {
  return (
    <div className="bg-[#161920] p-6 rounded-[24px] border border-white/5 hover:border-[#D4AF37]/30 transition-all group">
      <p className="text-[9px] uppercase font-bold text-gray-500 mb-2">{label}</p>
      <p className={`text-2xl font-light font-mono tracking-tighter transition-all duration-500 ${isGold ? 'text-[#D4AF37]' : 'text-white'} ${isLocked ? 'blur-lg select-none' : 'blur-0'}`}>
        {new Intl.NumberFormat('en-US', { minimumFractionDigits: 2 }).format(value)}
        <span className="text-xs ml-1 text-gray-600">GDES</span>
      </p>
    </div>
  );
};

export default AnimatedAmount;

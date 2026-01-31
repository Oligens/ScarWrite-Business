import { describe, it, expect } from 'vitest';
import { scanAgainstIR4 } from '@/utils/ir4Matcher';

describe('ir4Matcher.scanAgainstIR4', () => {
  it('matches a vehicle purchase and returns suggested action', () => {
    const result = scanAgainstIR4('Achat véhicule utilitaire pour la société', 15000);
    expect(result).not.toBeNull();
    expect(result?.success).toBe(true);
    expect(result?.scenario?.id).toBe('IR4-VEHICULE');
    expect(result?.suggestedAction?.debit).toBe('2184');
  });

  it('returns null when no scenario matches', () => {
    const result = scanAgainstIR4('Petite dépense inconnue', 12);
    expect(result).toBeNull();
  });
});

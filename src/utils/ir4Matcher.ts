import SCENARIOS_PCG_2026 from './scenarios_ir4';

export type IR4Match = {
  success: boolean;
  message: string;
  suggestedAction: any | null;
  confidence: string;
  scenario: any;
} | null;

export function scanAgainstIR4(libelleText: string, montantValue: number): IR4Match {
  const texte = (libelleText || '').toLowerCase();
  const match = SCENARIOS_PCG_2026.find((s: any) => s.pattern.some((p: string) => texte.includes(p)));
  if (match) {
    const suggestedAction = match.action || null;
    const confidence = 'Expert (Source: PCG 2026 IR4)';
    return {
      success: true,
      message: match.recommendation,
      suggestedAction,
      confidence,
      scenario: match,
    };
  }
  return null;
}

export default scanAgainstIR4;

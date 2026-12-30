import { Atom, BookOpen, Dna, FlaskConical, Sigma, type LucideIcon } from 'lucide-react';

const SUBJECT_ICON: Record<string, LucideIcon> = {
  COMBINED_MATHS: Sigma,
  PHYSICS: Atom,
  CHEMISTRY: FlaskConical,
  BIOLOGY: Dna,
};

/** The icon of a subject, for small tiles. Covers use the drawings in subject-thumbnail. */
export function subjectVisual(code: string): { icon: LucideIcon; className: string } {
  return { icon: SUBJECT_ICON[code] ?? BookOpen, className: 'bg-stage' };
}

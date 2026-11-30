import { CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import type { ClassificationTier } from '../types';

interface Props {
  classification: ClassificationTier;
  large?: boolean;
}

export function ClassificationBadge({ classification, large = false }: Props) {
  const variant =
    classification === 'Likely Real'
      ? 'real'
      : classification === 'Likely Fake'
      ? 'fake'
      : 'suspicious';

  const Icon =
    classification === 'Likely Real'
      ? CheckCircle2
      : classification === 'Likely Fake'
      ? XCircle
      : AlertTriangle;

  return (
    <span
      className={`vp-badge ${variant}`}
      style={large ? { fontSize: '0.95rem', padding: '5px 14px' } : undefined}
    >
      <Icon size={large ? 16 : 13} aria-hidden="true" />
      <span>{classification}</span>
    </span>
  );
}

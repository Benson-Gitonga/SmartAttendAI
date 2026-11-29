import { useEffect } from 'react';
import { useClassRisk } from '../hooks/useClassRisk';

/**
 * Works out how many students in the teacher's class are on the At-risk
 * list (the same assessment the At-risk page shows) and reports the number,
 * for the red count in the menu. Renders nothing; remount it (change its key)
 * to count again after a register is saved or the class changes.
 */
export default function AtRiskCounter({ classGroupId, onCount }) {
  const { loading, flagged } = useClassRisk(classGroupId);
  useEffect(() => {
    if (!loading) onCount(flagged.length);
  }, [loading, flagged, onCount]);
  return null;
}

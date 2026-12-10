import { useRef } from 'react';
import { useBlocker } from 'react-router-dom';

export function useFormNavigationGuard(dirty: boolean, saving: { current: boolean }, enabled = true) {
  const leaving = useRef(false);
  const blocker = useBlocker(() => enabled && !leaving.current && (dirty || saving.current));

  return {
    blocked: blocker.state === 'blocked',
    keepEditing: () => blocker.reset?.(),
    discardAndLeave: () => blocker.proceed?.(),
    allowNavigation: (leave: () => void) => {
      leaving.current = true;
      leave();
    },
  };
}

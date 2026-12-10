import { useCallback, useEffect, useState } from 'react';
import { hoyLima, milisegundosHastaMedianocheLima } from '../utils/fechas';

export function useDiaLima(active = true) {
  const [dia, setDia] = useState(hoyLima);
  const actualizar = useCallback((now = new Date()) => setDia(hoyLima(now)), []);

  useEffect(() => {
    if (!active) return;
    let timer: number;
    function revisarDia() {
      const now = new Date();
      actualizar(now);
      window.clearTimeout(timer);
      timer = window.setTimeout(revisarDia, milisegundosHastaMedianocheLima(now));
    }
    revisarDia();
    window.addEventListener('focus', revisarDia);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('focus', revisarDia);
    };
  }, [active, actualizar]);

  return [dia, actualizar] as const;
}

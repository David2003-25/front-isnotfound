import type { InputHTMLAttributes } from 'react';
import { pegarDigitos, soloDigitos } from '../../utils/identificadores';

export function identificadorInput(max: number, onValue: (value: string) => void, min: number | null = max):
  Pick<InputHTMLAttributes<HTMLInputElement>, 'type' | 'inputMode' | 'maxLength' | 'pattern' | 'onChange' | 'onPaste'> {
  return {
    type: 'text',
    inputMode: 'numeric',
    maxLength: max,
    pattern: min === null ? undefined : min === max ? `[0-9]{${max}}` : `[0-9]{${min},${max}}`,
    onChange: event => onValue(soloDigitos(event.currentTarget.value, max)),
    onPaste: event => {
      event.preventDefault();
      const input = event.currentTarget;
      const { valor, caret } = pegarDigitos(input.value, event.clipboardData.getData('text'),
        input.selectionStart ?? input.value.length, input.selectionEnd ?? input.value.length, max);
      onValue(valor);
      requestAnimationFrame(() => {
        if (input.isConnected && input.value === valor) input.setSelectionRange(caret, caret);
      });
    },
  };
}

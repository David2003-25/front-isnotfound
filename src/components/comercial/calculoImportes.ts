export function decimal(value: string, scale: number): bigint | null {
  if (!/^\d+(\.\d+)?$/.test(value)) return null;

  const [integer, fraction = ''] = value.split('.');
  if (fraction.length > scale || integer.length > 15) return null;

  return BigInt(integer) * 10n ** BigInt(scale) + BigInt(fraction.padEnd(scale, '0') || '0');
}

const round = (value: bigint, divisor: bigint) => (value + divisor / 2n) / divisor;

// Redondea los importes por línea, igual que CalculoImportesService.
export function calculateTotals(
  items: { cantidad: string; precioUnitario: string; descuento: string }[],
  tax: string,
  charges: string,
) {
  let subtotal = 0n;
  let descuentos = 0n;
  let igv = 0n;

  for (const item of items) {
    const quantity = decimal(item.cantidad, 3);
    const price = decimal(item.precioUnitario, 4);
    const discount = decimal(item.descuento, 2);
    if (quantity === null || quantity <= 0n || price === null || discount === null) return null;

    const bruto = round(quantity * price, 100000n);
    if (discount > bruto) return null;

    subtotal += bruto;
    descuentos += discount;
    igv += tax === '0.18' ? round((bruto - discount) * 18n, 100n) : 0n;
  }

  const otrosCargos = decimal(charges, 2);
  if (otrosCargos === null) return null;

  return { subtotal, descuentos, igv, otrosCargos, total: subtotal - descuentos + igv + otrosCargos };
}

export const money = (amount: bigint) =>
  `${amount / 100n}.${(amount % 100n).toString().padStart(2, '0')}`;

export async function esPdfDocumento(blob: unknown): Promise<boolean> {
  return blob instanceof Blob && blob.type === 'application/pdf' && await blob.slice(0, 5).text() === '%PDF-';
}

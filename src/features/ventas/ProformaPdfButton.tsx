import { Button } from '../../components/ui/Button';
import type { DocumentoResumen } from '../../types/ventas';
import { useDocumentPdf } from './useDocumentPdf';

export function ProformaPdfButton({ doc, label = 'Descargar proforma', fullWidth = false }: {
  doc: Pick<DocumentoResumen, 'id' | 'numeroCompleto'>;
  label?: string;
  fullWidth?: boolean;
}) {
  const { activeId, download } = useDocumentPdf();
  return <Button type="button" size="sm" variant="outline" className={fullWidth ? 'w-full' : undefined}
    disabled={activeId !== null} onClick={() => void download(doc, 'proforma')}>
    {activeId === doc.id ? 'Descargando PDF…' : label}
  </Button>;
}

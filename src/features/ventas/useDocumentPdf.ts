import { useRef, useState } from 'react';
import { useToast } from '../../hooks/useToast';
import { ventasService } from '../../services/ventasService';
import type { DocumentoResumen } from '../../types/ventas';

export function useDocumentPdf() {
  const downloading = useRef(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const toast = useToast();

  async function download(doc: Pick<DocumentoResumen, 'id' | 'numeroCompleto'>, kind: 'gre' | 'comprobante' | 'proforma') {
    if (downloading.current || !doc.id) return;
    downloading.current = true;
    setActiveId(doc.id);
    try {
      await ventasService.pdf(`/api/${kind}/${encodeURIComponent(doc.id)}/pdf`, doc.numeroCompleto);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo descargar el PDF.');
    } finally {
      downloading.current = false;
      setActiveId(null);
    }
  }

  return { activeId, download };
}

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { DiscardChangesDialog } from '../../components/forms/DiscardChangesDialog';
import { Breadcrumbs } from '../../components/layout/Breadcrumbs';
import { PageContainer } from '../../components/layout/PageContainer';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useFormNavigationGuard } from '../../hooks/useFormNavigationGuard';
import { useToast } from '../../hooks/useToast';

export function MovimientoPage({ children, dirty, count, summary, effect, action, success, returnTo, breadcrumbParent, canSubmit, prepare }: {
  children: ReactNode;
  dirty: boolean;
  count: number;
  summary: string;
  effect: string;
  action: string;
  success: string;
  returnTo: string;
  breadcrumbParent?: { path: string; label: string };
  canSubmit: boolean;
  prepare: () => () => Promise<unknown>;
}) {
  const navigate = useNavigate();
  const { state } = useLocation();
  const toast = useToast();
  const saving = useRef(false);
  const errorRegion = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [submission, setSubmission] = useState<{ save: () => Promise<unknown> } | null>(null);
  const navigation = useFormNavigationGuard(dirty, saving);

  useEffect(() => {
    if (error) errorRegion.current?.focus();
  }, [error]);

  useEffect(() => {
    if (busy && navigation.blocked) navigation.keepEditing();
  }, [busy, navigation]);

  function leave() {
    navigation.allowNavigation(() => {
      if (state?.returnToPrevious === true) void navigate(-1);
      else void navigate(returnTo, { replace: true });
    });
  }

  function requestClose() {
    if (saving.current) return;
    if (dirty) setConfirmDiscard(true);
    else leave();
  }

  function continueToConfirmation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving.current || submission || confirmDiscard || navigation.blocked || !canSubmit) return;
    setError('');
    try {
      setSubmission({ save: prepare() });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Revisa los datos del formulario.');
    }
  }

  async function submit() {
    if (saving.current || !submission || navigation.blocked) return;
    saving.current = true;
    setBusy(true);
    try {
      await submission.save();
      toast.success(success);
      leave();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo completar el registro.');
      setSubmission(null);
      saving.current = false;
      setBusy(false);
    }
  }

  const formHeader = breadcrumbParent ? <Breadcrumbs parentRoute={breadcrumbParent}/> : null;
  return <>
    <PageContainer header={formHeader} showBreadcrumbs={!breadcrumbParent}>
      <form onSubmit={continueToConfirmation} onChange={() => { if (error) setError(''); }} className="@container min-w-0" aria-label={action} aria-busy={busy}>
        <div className="grid min-w-0 items-start gap-3 @min-[760px]:grid-cols-[minmax(0,1fr)_280px]">
          <fieldset disabled={busy} className="min-w-0 space-y-3">
            {error && <div ref={errorRegion} tabIndex={-1}><Alert type="error" message={error}/></div>}
            {children}
          </fieldset>
          <aside className="min-w-0 space-y-3 rounded-xl border border-slate-200 bg-white p-4 @min-[760px]:sticky @min-[760px]:top-0">
            <h2 className="text-sm font-semibold">{summary}</h2>
            <dl className="flex justify-between gap-3 border-y border-slate-200 py-2.5 text-[13px]">
              <dt className="text-slate-600">Productos</dt><dd className="font-semibold tabular-nums">{count}</dd>
            </dl>
            <p className="text-xs leading-relaxed text-slate-600">{effect}</p>
            <div className="grid gap-2">
              <Button size="sm" type="submit" disabled={!canSubmit || busy}>Continuar</Button>
              <Button size="sm" type="button" variant="outline" disabled={busy} onClick={requestClose}>Cancelar</Button>
            </div>
          </aside>
        </div>
      </form>
    </PageContainer>
    <ConfirmDialog isOpen={!!submission} title={action} message={`${count} ${count === 1 ? 'producto' : 'productos'}. ${effect}`}
      confirmText={action} cancelText="Volver" isLoading={busy}
      onClose={() => { if (!saving.current) setSubmission(null); }} onConfirm={() => void submit()}/>
    <DiscardChangesDialog isOpen={confirmDiscard} onClose={() => setConfirmDiscard(false)} onDiscard={leave}/>
    <DiscardChangesDialog isOpen={navigation.blocked && !busy && !confirmDiscard}
      onClose={navigation.keepEditing} onDiscard={navigation.discardAndLeave}/>
  </>;
}

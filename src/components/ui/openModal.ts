const openDialogs: HTMLDialogElement[] = [];
let overflowBeforeModal = '';
let opener: HTMLElement | null = null;

function handleEscape(event: KeyboardEvent) {
  if (event.key !== 'Escape' || event.defaultPrevented) return;

  event.preventDefault();
  if (!event.repeat && !event.isComposing) {
    openDialogs.at(-1)?.dispatchEvent(new Event('cancel', { cancelable: true }));
  }
}

export function openModal(dialog: HTMLDialogElement) {
  const { body, activeElement } = dialog.ownerDocument;
  const previousFocus = activeElement instanceof HTMLElement ? activeElement : null;
  // Keep native focus and stacking while the app decides when a modal closes.
  dialog.setAttribute('closedby', 'none');
  dialog.showModal();
  if (openDialogs.length === 0) {
    opener = previousFocus;
    overflowBeforeModal = body.style.overflow;
    body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleEscape);
  }
  openDialogs.push(dialog);

  return () => {
    const wasTop = openDialogs.at(-1) === dialog;
    openDialogs.splice(openDialogs.indexOf(dialog), 1);
    if (dialog.open) dialog.close();
    const parent = openDialogs.at(-1);
    if (!parent) {
      window.removeEventListener('keydown', handleEscape);
      body.style.overflow = overflowBeforeModal;
      if (opener?.isConnected) opener.focus({ preventScroll: true });
      opener = null;
    } else if (wasTop) {
      const target = previousFocus && parent.contains(previousFocus)
        ? previousFocus
        : parent.querySelector<HTMLElement>('button:not(:disabled)');
      target?.focus({ preventScroll: true });
    }
  };
}

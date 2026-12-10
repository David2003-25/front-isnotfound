import { useLayoutEffect, type RefObject } from 'react';

export function useAnchoredPopover(
  open: boolean, setOpen: (open: boolean) => void,
  rootRef: RefObject<HTMLElement | null>, anchorRef: RefObject<HTMLElement | null>,
  panelRef: RefObject<HTMLElement | null>, minWidth: number, maxHeight: number, matchAnchor = true, align: 'start' | 'end' = 'start',
) {
  useLayoutEffect(() => {
    const root = rootRef.current;
    const anchor = anchorRef.current;
    const panel = panelRef.current;
    if (!open || !root || !anchor || !panel) return;
    const document = anchor.ownerDocument;
    const view = document.defaultView;
    if (!view) return;

    function position() {
      if (!anchor || !panel || !view) return;
      const rect = anchor.getBoundingClientRect();
      const viewport = document.documentElement;
      if (anchor.matches(':disabled') || !rect.height || rect.bottom <= 0 || rect.top >= viewport.clientHeight) {
        setOpen(false);
        return;
      }

      const viewportWidth = viewport.clientWidth - 16;
      const width = Math.min(matchAnchor ? Math.max(rect.width, minWidth) : minWidth, viewportWidth);
      const above = rect.top - 12;
      const below = viewport.clientHeight - rect.bottom - 12;
      const opensAbove = below < Math.min(maxHeight, panel.scrollHeight + 2) && above > below;
      Object.assign(panel.style, {
        left: `${Math.max(8, Math.min(align === 'end' ? rect.right - width : rect.left, viewport.clientWidth - 8 - width))}px`,
        width: `${width}px`,
        top: opensAbove ? 'auto' : `${rect.bottom + 4}px`,
        bottom: opensAbove ? `${viewport.clientHeight - rect.top + 4}px` : 'auto',
        maxHeight: `${Math.max(0, Math.min(maxHeight, opensAbove ? above : below))}px`,
      });
    }

    function dismiss(event: PointerEvent) {
      if (root && !event.composedPath().includes(root)) setOpen(false);
    }

    // Keeping the popover inside its dialog also keeps it interactive in the top layer.
    panel.showPopover();
    position();
    document.addEventListener('pointerdown', dismiss, true);
    view.addEventListener('resize', position);
    view.addEventListener('scroll', position, true);
    const resize = new ResizeObserver(position);
    resize.observe(anchor);
    if (panel.firstElementChild) resize.observe(panel.firstElementChild);
    const disabled = new MutationObserver(position);
    disabled.observe(anchor, { attributeFilter: ['disabled'] });
    for (let parent = anchor.parentElement; parent; parent = parent.parentElement) {
      if (parent.tagName === 'FIELDSET') disabled.observe(parent, { attributeFilter: ['disabled'] });
    }
    return () => {
      panel.hidePopover();
      document.removeEventListener('pointerdown', dismiss, true);
      view.removeEventListener('resize', position);
      view.removeEventListener('scroll', position, true);
      resize.disconnect();
      disabled.disconnect();
    };
  }, [open, setOpen, rootRef, anchorRef, panelRef, minWidth, maxHeight, matchAnchor, align]);
}

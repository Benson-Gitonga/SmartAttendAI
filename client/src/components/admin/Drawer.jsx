import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useBackToClose } from '../../hooks/useBackToClose';

/**
 * A centred dialog box for adding or editing one record (a class, a student).
 * Escape, the × or a click outside closes it, unless it is saving; an
 * "are you sure?" opened from it handles its own Escape first.
 *
 * `footer` holds the main buttons (right); `footerStart` an extra action on
 * the left, such as Delete. Rendered on <body> so nothing on the page clips it.
 * (The file keeps its old name: it used to slide in from the side.)
 */
export default function Drawer({ title, subtitle, onClose, footer, footerStart, children, busy = false, size = 'md' }) {
  const box = useRef(null);
  useBackToClose(busy ? null : onClose);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy && !document.querySelector('.sa-dialog')) onClose();
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose, busy]);

  // Focus the box itself unless a field inside asked for focus.
  useEffect(() => {
    if (!box.current?.contains(document.activeElement)) box.current?.focus();
  }, []);

  return createPortal(
    <div className="sys-formdialog-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }} role="presentation">
      <div ref={box} className={`sys-formdialog sys-formdialog--${size}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}>
        <header className="sys-formdialog__head">
          <div className="sys-formdialog__titles">
            <h2 className="sys-formdialog__title">{title}</h2>
            {subtitle && <p className="sys-formdialog__sub">{subtitle}</p>}
          </div>
          <button type="button" className="sys-formdialog__close" aria-label="Close" onClick={onClose} disabled={busy}>×</button>
        </header>
        <div className="sys-formdialog__body">{children}</div>
        {(footer || footerStart) && (
          <footer className="sys-formdialog__foot">
            {footerStart && <div className="sys-formdialog__foot-start">{footerStart}</div>}
            <div className="sys-formdialog__foot-end">{footer}</div>
          </footer>
        )}
      </div>
    </div>,
    document.body,
  );
}

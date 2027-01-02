import { useRef, useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useAccessibleDialog } from './useAccessibleDialog';

function DialogHarness() {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  useAccessibleDialog(dialogRef, open, () => setOpen(false));
  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>Open dialog</button>
      <button type="button">Background action</button>
      {open ? (
        <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Test dialog" tabIndex={-1}>
          <button type="button" data-dialog-initial-focus>First action</button>
          <button type="button">Last action</button>
        </div>
      ) : null}
    </div>
  );
}

describe('useAccessibleDialog', () => {
  it('moves and traps focus, makes background inert, and restores focus on Escape', () => {
    render(<DialogHarness />);
    const opener = screen.getByRole('button', { name: 'Open dialog' });
    const background = screen.getByRole('button', { name: 'Background action' });
    opener.focus();
    fireEvent.click(opener);
    const dialog = screen.getByRole('dialog');
    const first = screen.getByRole('button', { name: 'First action' });
    const last = screen.getByRole('button', { name: 'Last action' });
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(background).toHaveAttribute('inert');

    fireEvent.keyDown(first, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(last);
    fireEvent.keyDown(last, { key: 'Tab' });
    expect(document.activeElement).toBe(first);
    fireEvent.keyDown(first, { key: 'Escape' });

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(background).not.toHaveAttribute('inert');
    expect(document.activeElement).toBe(opener);
  });
});

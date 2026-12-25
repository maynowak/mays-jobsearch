import type { ComponentType } from 'react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { LangProvider } from '../i18n';

// JM-HR-WORKSPACE-SETTINGS-01: Die Settings-Fläche bietet die lokale,
// nicht-persistente Wahl zwischen CAREER (Standard) und HR. Der geplante
// Komponentenname ist WorkspaceModeSection; der Modulpfad kann nach der
// parallelen Implementierung WorkspaceModeSection.tsx oder
// WorkspaceModeSettings.tsx sein. Beide werden ohne statischen Import
// aufgelöst, damit der Testvertrag am Komponentennamen hängt.
const sectionModules = import.meta.glob<Record<string, unknown>>([
  './WorkspaceModeSection.tsx',
  './WorkspaceModeSettings.tsx',
  './WorkspaceMode.tsx',
  './WorkspaceModeSelector.tsx',
]);

let WorkspaceModeSection: ComponentType<Record<string, unknown>>;

beforeAll(async () => {
  const loader =
    sectionModules['./WorkspaceModeSection.tsx'] ??
    sectionModules['./WorkspaceModeSettings.tsx'] ??
    sectionModules['./WorkspaceMode.tsx'] ??
    sectionModules['./WorkspaceModeSelector.tsx'];
  if (!loader) {
    throw new Error(
      'WorkspaceModeSection production module was not found in src/components'
    );
  }
  const module = await loader();
  const component =
    (module.default as ComponentType<Record<string, unknown>> | undefined) ??
    (module.WorkspaceModeSection as ComponentType<Record<string, unknown>> | undefined);
  if (!component) {
    throw new Error(
      'WorkspaceModeSection export was not found (default or named WorkspaceModeSection)'
    );
  }
  WorkspaceModeSection = component;
});

type ModeHandler = (mode: 'CAREER' | 'HR') => void;

interface RenderOptions {
  mode?: unknown;
  omitMode?: boolean;
}

function renderSection(options: RenderOptions = {}) {
  const handleModeChange = vi.fn<ModeHandler>();
  const props: Record<string, unknown> = {
    onChange: handleModeChange,
    onModeChange: handleModeChange,
    onWorkspaceModeChange: handleModeChange,
  };
  if (!options.omitMode) {
    const mode = 'mode' in options ? options.mode : 'CAREER';
    props.mode = mode;
    props.workspaceMode = mode;
  }
  const view = render(
    <LangProvider>
      <WorkspaceModeSection {...props} />
    </LangProvider>
  );
  return { ...view, handleModeChange, props };
}

function renderWithMode(mode: unknown, omitMode = false) {
  return renderSection(omitMode ? { omitMode: true } : { mode });
}

beforeEach(() => {
  localStorage.setItem('mj-lang', 'de');
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('JM-HR-WORKSPACE-SETTINGS-01: WorkspaceModeSection', () => {
  it('renders CAREER selected by default when no mode prop is supplied', () => {
    renderWithMode(undefined, true);

    const radios = screen.getAllByRole('radio') as HTMLInputElement[];
    expect(radios).toHaveLength(2);
    const careerRadio = screen.getByRole('radio', { name: /Karriere/i });
    const hrRadio = screen.getByRole('radio', { name: /Personalwesen \(HR\)/ });
    expect(careerRadio).toBeChecked();
    expect(hrRadio).not.toBeChecked();
  });

  it('renders explicit CAREER selected and HR unselected', () => {
    renderWithMode('CAREER');

    expect(screen.getByRole('radio', { name: /Karriere/i })).toBeChecked();
    expect(
      screen.getByRole('radio', { name: /Personalwesen \(HR\)/ })
    ).not.toBeChecked();
  });

  it('renders HR selected when mode is HR', () => {
    renderWithMode('HR');

    expect(
      screen.getByRole('radio', { name: /Personalwesen \(HR\)/ })
    ).toBeChecked();
    expect(screen.getByRole('radio', { name: /Karriere/i })).not.toBeChecked();
  });

  it('calls the change handler with HR when HR is selected', () => {
    const { handleModeChange } = renderWithMode('CAREER');

    fireEvent.click(screen.getByRole('radio', { name: /Personalwesen \(HR\)/ }));

    expect(handleModeChange).toHaveBeenCalledTimes(1);
    expect(handleModeChange).toHaveBeenCalledWith('HR');
  });

  it('calls the change handler with CAREER when CAREER is selected', () => {
    const { handleModeChange } = renderWithMode('HR');

    fireEvent.click(screen.getByRole('radio', { name: /Karriere/i }));

    expect(handleModeChange).toHaveBeenCalledTimes(1);
    expect(handleModeChange).toHaveBeenCalledWith('CAREER');
  });

  it('renders the approved German labels', () => {
    localStorage.setItem('mj-lang', 'de');
    renderWithMode('CAREER');

    expect(screen.getByRole('radio', { name: /Karriere/i })).toBeInTheDocument();
    expect(
      screen.getByRole('radio', { name: /Personalwesen \(HR\)/ })
    ).toBeInTheDocument();
    expect(document.body.textContent).toContain('Karriere');
    expect(document.body.textContent).toContain('Personalwesen (HR)');
    expect(document.body.textContent).not.toContain('Human Resources (HR)');
  });

  it('renders the approved English labels', () => {
    localStorage.setItem('mj-lang', 'en');
    renderWithMode('CAREER');

    expect(screen.getByRole('radio', { name: /Career/i })).toBeInTheDocument();
    expect(
      screen.getByRole('radio', { name: /Human Resources \(HR\)/ })
    ).toBeInTheDocument();
    expect(document.body.textContent).toContain('Career');
    expect(document.body.textContent).toContain('Human Resources (HR)');
    expect(document.body.textContent).not.toContain('Personalwesen (HR)');
  });

  it.each(['EMPLOYER', 'hr', 'Hr', 'CAREER ', ''])(
    'falls back to CAREER for invalid mode prop %j',
    (invalidMode) => {
      renderWithMode(invalidMode);

      const careerRadio = screen.getByRole('radio', { name: /Karriere/i });
      const hrRadio = screen.getByRole('radio', {
        name: /Personalwesen \(HR\)/,
      });
      expect(careerRadio).toBeChecked();
      expect(hrRadio).not.toBeChecked();
    }
  );

  it('exposes an accessible radiogroup or fieldset with legend and native radios', () => {
    const { container } = renderWithMode('CAREER');

    const group =
      screen.queryByRole('radiogroup') ?? screen.queryByRole('group');
    expect(group).not.toBeNull();
    expect(group).toHaveAccessibleName();
    expect(
      group!.getAttribute('role') === 'radiogroup' ||
        group!.tagName.toLowerCase() === 'fieldset'
    ).toBe(true);
    if (group!.tagName.toLowerCase() === 'fieldset') {
      const legend = container.querySelector('legend');
      expect(legend).not.toBeNull();
      expect(legend!.textContent?.trim().length).toBeGreaterThan(0);
    }

    const careerRadio = screen.getByRole('radio', {
      name: /Karriere/i,
    }) as HTMLInputElement;
    const hrRadio = screen.getByRole('radio', {
      name: /Personalwesen \(HR\)/,
    }) as HTMLInputElement;

    for (const radio of [careerRadio, hrRadio]) {
      expect(radio.tagName).toBe('INPUT');
      expect(radio).toHaveAttribute('type', 'radio');
      expect(radio).not.toBeDisabled();
      expect(radio.tabIndex).toBeGreaterThanOrEqual(0);
    }
    expect(careerRadio.name).toBeTruthy();
    expect(hrRadio.name).toBe(careerRadio.name);
  });

  it('does not write localStorage, sessionStorage or cookies when selecting', () => {
    localStorage.setItem('mj-lang', 'de');
    const storageSet = vi.spyOn(Storage.prototype, 'setItem');
    const storageRemove = vi.spyOn(Storage.prototype, 'removeItem');
    const storageClear = vi.spyOn(Storage.prototype, 'clear');
    const cookieSet = vi.spyOn(Document.prototype, 'cookie', 'set');

    const first = renderWithMode('CAREER');
    storageSet.mockClear();
    storageRemove.mockClear();
    storageClear.mockClear();
    cookieSet.mockClear();

    fireEvent.click(screen.getByRole('radio', { name: /Personalwesen \(HR\)/ }));
    expect(first.handleModeChange).toHaveBeenCalledWith('HR');
    expect(storageSet).not.toHaveBeenCalled();
    expect(storageRemove).not.toHaveBeenCalled();
    expect(storageClear).not.toHaveBeenCalled();
    expect(cookieSet).not.toHaveBeenCalled();

    first.unmount();

    const second = renderWithMode('HR');
    storageSet.mockClear();
    storageRemove.mockClear();
    storageClear.mockClear();
    cookieSet.mockClear();

    fireEvent.click(screen.getByRole('radio', { name: /Karriere/i }));
    expect(second.handleModeChange).toHaveBeenCalledWith('CAREER');
    expect(storageSet).not.toHaveBeenCalled();
    expect(storageRemove).not.toHaveBeenCalled();
    expect(storageClear).not.toHaveBeenCalled();
    expect(cookieSet).not.toHaveBeenCalled();
  });
});

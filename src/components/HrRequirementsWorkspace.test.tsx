import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import HrRequirementsWorkspace from './HrRequirementsWorkspace';

vi.mock('../i18n', () => ({ useLang: () => ({ t: (key: string) => key }) }));

describe('HrRequirementsWorkspace', () => {
  it('shows editable results, source traceability, and visibly confirms proposed corrections', () => {
    render(<HrRequirementsWorkspace />);
    fireEvent.change(screen.getByLabelText('hrAlpha.requirements.requiredInput'), { target: { value: 'Team player' } });
    fireEvent.change(screen.getByLabelText('hrAlpha.requirements.optionalInput'), { target: { value: 'Team player' } });
    fireEvent.click(screen.getByRole('button', { name: 'hrAlpha.requirements.analyze' }));
    expect(screen.getAllByDisplayValue('Team player')).toHaveLength(4);
    expect(screen.getAllByText(/hrAlpha.requirements.source/)).toHaveLength(2);
    fireEvent.change(screen.getAllByDisplayValue('Team player')[2], { target: { value: 'Collaborates across teams' } });
    expect(screen.getByDisplayValue('Collaborates across teams')).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: 'hrAlpha.requirements.stageCorrection' })[0]);
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'hrAlpha.requirements.cancel' }));
    expect(screen.getByDisplayValue('Collaborates across teams')).toBeTruthy();
  });

  it('does not call fetch or browser storage', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const getSpy = vi.spyOn(Storage.prototype, 'getItem');
    const setSpy = vi.spyOn(Storage.prototype, 'setItem');
    render(<HrRequirementsWorkspace />);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(getSpy).not.toHaveBeenCalled();
    expect(setSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore(); getSpy.mockRestore(); setSpy.mockRestore();
  });
});

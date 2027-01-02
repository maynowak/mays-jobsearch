import { useId } from 'react';
import { useLang } from '../i18n';
import { normalizeWorkspaceMode, type WorkspaceMode } from '../lib/workspaceMode';
import Badge from './ui/Badge';
import Card from './ui/Card';

// JM-HR-WORKSPACE-SETTINGS-01: Auswahl des Arbeitsbereichs in den
// Einstellungen. Es handelt sich ausschließlich um eine lokale UI-Präferenz
// pro Tab — kein Login, keine Rolle, keine Berechtigung, keine Speicherung
// und kein Netzwerkzugriff. CAREER bleibt der sichere Standard.

interface Props {
  /** Aktueller Modus; fehlende/ungültige Werte fallen sicher auf CAREER. */
  mode?: WorkspaceMode;
  onChange?: (mode: WorkspaceMode) => void;
}

interface WorkspaceOption {
  value: WorkspaceMode;
  labelKey: string;
  descriptionKey: string;
}

const WORKSPACE_OPTIONS: readonly WorkspaceOption[] = [
  {
    value: 'CAREER',
    labelKey: 'workspace.career.label',
    descriptionKey: 'workspace.career.description',
  },
  {
    value: 'HR',
    labelKey: 'workspace.hr.label',
    descriptionKey: 'workspace.hr.description',
  },
];

const WorkspaceModeSection = ({ mode, onChange }: Props) => {
  const { t } = useLang();
  const normalizedMode = normalizeWorkspaceMode(mode);
  const groupId = useId();
  const hintId = `${groupId}-hint`;

  return (
    <Card className="workspace-mode-section" id="workspace-mode-section">
      <div className="dashboard-v2__card-heading">
        <h2 id="workspace-mode-section-title">{t('workspace.title')}</h2>
        <Badge tone="active">
          {normalizedMode === 'HR' ? t('workspace.hr.label') : t('workspace.career.label')}
        </Badge>
      </div>
      <p className="field-hint" id={hintId}>
        {t('workspace.hint')}
      </p>
      <fieldset
        className="workspace-mode-section__fieldset"
        aria-describedby={hintId}
      >
        <legend className="workspace-mode-section__legend">{t('workspace.title')}</legend>
        <div className="workspace-mode-section__options">
          {WORKSPACE_OPTIONS.map((option) => {
            const checked = normalizedMode === option.value;
            return (
              <label
                key={option.value}
                className={`workspace-mode-option${checked ? ' workspace-mode-option--active' : ''}`}
                data-active={checked ? 'true' : 'false'}
              >
                <input
                  className="workspace-mode-option__input"
                  type="radio"
                  name={groupId}
                  value={option.value}
                  checked={checked}
                  onChange={() => onChange?.(option.value)}
                />
                <span className="workspace-mode-option__body">
                  <span className="workspace-mode-option__label">{t(option.labelKey)}</span>
                  <span className="workspace-mode-option__description">
                    {t(option.descriptionKey)}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
    </Card>
  );
};

export default WorkspaceModeSection;

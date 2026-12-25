import { useLang } from '../i18n';
import Badge from './ui/Badge';
import Button from './ui/Button';
import Card from './ui/Card';

// JM-HR-WORKSPACE-SETTINGS-01: neutraler Minimal-Shell für den optionalen
// HR-Anzeigemodus. Der Shell zeigt ausschließlich diesen Modus: keine
// Karriere-Daten, keine Karriere-Navigation, keine Benutzerinformationen,
// keine HR-Funktion, kein API-Aufruf, kein Storage. „Zurück zu Karriere"
// stellt nur die lokale UI-Präferenz wieder her.

interface Props {
  onBackToCareer?: () => void;
}

const HrWorkspaceShell = ({ onBackToCareer }: Props) => {
  const { t } = useLang();
  return (
    <div
      className="hr-workspace-shell"
      aria-labelledby="hr-workspace-shell-title"
      data-workspace-mode="HR"
    >
      <Card variant="primary" className="hr-workspace-shell__card">
        <div className="dashboard-v2__card-heading">
          <h1 id="hr-workspace-shell-title">{t('workspace.hr.label')}</h1>
          <Badge tone="active">{t('workspace.activeWorkspace')}</Badge>
        </div>
        <p className="field-hint">{t('workspace.hr.notice')}</p>
        <p className="field-hint">{t('workspace.hr.dataNote')}</p>
        <div className="hr-workspace-shell__actions">
          <Button variant="ghost" className="hr-workspace-shell__back" onClick={onBackToCareer}>
            {t('workspace.backToCareer')}
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default HrWorkspaceShell;

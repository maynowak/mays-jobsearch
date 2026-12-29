import { useEffect, useMemo, useState } from 'react';
import { useLang } from '../i18n';
import {
  HR_BACK_TO_CAREER_ITEM_ID,
  HR_DEFAULT_NAVIGATION_SECTION,
  HR_NAVIGATION_SECTIONS,
  HR_QUICK_NAVIGATION_GROUPS,
  resolveHrNavigationSection,
} from '../lib/hrNavigation';
import type { HrJobDescriptionDraft } from '../lib/hrAlphaContracts';
import type {
  HrCommunicationWorkspaceSnapshot,
  HrInterviewWorkspaceSnapshot,
  HrProcessWorkspaceSnapshot,
  HrRequirementsWorkspaceSnapshot,
} from '../lib/hrWorkspaceData';
import { buildHrWorkspaceReadModel } from '../lib/hrWorkspaceData';
import Badge from './ui/Badge';
import Card from './ui/Card';
import HrDemoOverview from './HrDemoOverview';
import HrJobDescriptionWorkspace from './HrJobDescriptionWorkspace';
import HrProcessWorkspace from './HrProcessWorkspace';
import HrRequirementsWorkspace from './HrRequirementsWorkspace';
import HrInterviewWorkspace from './HrInterviewWorkspace';
import HrCommunicationWorkspace from './HrCommunicationWorkspace';
import HrDataWorkspace from './HrDataWorkspace';
import DashboardNavigation, {
  DashboardSectionSwitcher,
  type DashboardNavigationItem,
} from './ui/DashboardNavigation';

// JM-HR-WORKSPACE-NAVIGATION-01: HR-Arbeitsbereich mit eigener, unabhängiger
// Navigation (Desktop-Sidebar + mobiler Bereichswechsel). Der aktive Bereich
// ist reiner lokaler In-Memory-State dieses Shells — keine Persistenz, keine
// API, keine Rolle/Berechtigung. Es werden ausschließlich HR-Vorschau-Empty-
// States gezeigt: keine Karriere-Daten, kein Karriere-State, kein Abruf.
// „Zurück zu Karriere" ist der einzige Button mit diesem Namen und stellt
// über die bestehende onBackToCareer-Prop nur die lokale UI-Präferenz wieder her.

interface Props {
  onBackToCareer?: () => void;
}

const HrWorkspaceShell = ({ onBackToCareer }: Props) => {
  const { t } = useLang();
  const [layoutVariant, setLayoutVariant] = useState<'compact' | 'wide'>('compact');
  const [jobDescriptionDraft, setJobDescriptionDraft] = useState<HrJobDescriptionDraft>({
    title: '',
    originalDescription: '',
    responsibilities: '',
    requiredQualifications: '',
    optionalQualifications: '',
    employmentConditions: '',
    benefits: '',
  });
  const [requirementsSnapshot, setRequirementsSnapshot] = useState<HrRequirementsWorkspaceSnapshot | undefined>();
  const [interviewSnapshot, setInterviewSnapshot] = useState<HrInterviewWorkspaceSnapshot | undefined>();
  const [processSnapshot, setProcessSnapshot] = useState<HrProcessWorkspaceSnapshot | undefined>();
  const [communicationSnapshot, setCommunicationSnapshot] = useState<HrCommunicationWorkspaceSnapshot | undefined>();
  const [selectionResetRequest, setSelectionResetRequest] = useState({ generation: 0, datasetIds: [] as string[] });
  const invalidateResetDatasets = (datasetIds: string[]) => {
    setSelectionResetRequest((current) => ({ generation: current.generation + 1, datasetIds }));
  };
  const hrWorkspaceData = useMemo(() => buildHrWorkspaceReadModel({
    jobDescription: jobDescriptionDraft,
    requirements: requirementsSnapshot,
    interview: interviewSnapshot,
    process: processSnapshot,
    communication: communicationSnapshot,
  }), [jobDescriptionDraft, requirementsSnapshot, interviewSnapshot, processSnapshot, communicationSnapshot]);
  const [activeSection, setActiveSection] = useState(
    HR_DEFAULT_NAVIGATION_SECTION.id
  );
  const [activeQuickDestination, setActiveQuickDestination] = useState<string | null>(null);
  const [pendingTargetId, setPendingTargetId] = useState<string | null>(null);
  const [newWorkPanelOpen, setNewWorkPanelOpen] = useState(false);
  const [interviewPanelOpen, setInterviewPanelOpen] = useState(false);

  const navigationItems: readonly DashboardNavigationItem[] = [
    ...HR_NAVIGATION_SECTIONS.map((section) => ({
      id: section.id,
      label: t(section.labelKey),
    })),
    { id: HR_BACK_TO_CAREER_ITEM_ID, label: t('workspace.backToCareer') },
  ];

  const activeModule = resolveHrNavigationSection(activeSection);
  const isFunctionalActiveModule = ['overview', 'recruiting', 'processManagement', 'hrIntelligence', 'communication', 'dataExchange'].includes(activeSection);

  useEffect(() => {
    if (!pendingTargetId) return;
    const target = document.getElementById(pendingTargetId);
    if (!target || target.closest('[hidden]')) {
      setPendingTargetId(null);
      return;
    }
    const focusTarget = target.matches('h1, h2, h3, [tabindex]')
      ? target
      : target.querySelector<HTMLElement>('[data-dialog-return-focus], h1, h2, h3, [tabindex]');
    const reduceMotion = typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView?.({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    focusTarget?.focus({ preventScroll: true });
    setPendingTargetId(null);
  }, [activeSection, pendingTargetId]);

  const handleSelect = (id: string) => {
    if (id === HR_BACK_TO_CAREER_ITEM_ID) {
      onBackToCareer?.();
      return;
    }
    const sectionId = resolveHrNavigationSection(id).id;
    setActiveSection(sectionId);
    setNewWorkPanelOpen(false);
    setInterviewPanelOpen(false);
    const firstDestination = HR_QUICK_NAVIGATION_GROUPS
      .flatMap((group) => group.destinations)
      .find((destination) => destination.sectionId === sectionId);
    setActiveQuickDestination(firstDestination?.id ?? null);
    setPendingTargetId(null);
  };

  const handleQuickNavigate = (destinationId: string, sectionId: string, targetId: string) => {
    setActiveQuickDestination(destinationId);
    setActiveSection(resolveHrNavigationSection(sectionId).id);
    setNewWorkPanelOpen(destinationId === 'newWork');
    setInterviewPanelOpen(destinationId === 'interview');
    setPendingTargetId(targetId);
  };

  const openInterviewPanel = () => handleQuickNavigate('interview', 'hrIntelligence', 'hr-interview-title');

  return (
    <div
      className="hr-workspace-shell"
      aria-labelledby="hr-workspace-shell-title"
      data-workspace-mode="HR"
      data-hr-layout={layoutVariant}
    >
      <Card variant="primary" className="hr-workspace-shell__card">
        <div className="dashboard-v2__card-heading">
          <h1 id="hr-workspace-shell-title">{t('workspace.hr.label')}</h1>
          <Badge tone="active">{t('workspace.activeWorkspace')}</Badge>
        </div>
        <fieldset className="hr-workspace-layout-select">
          <legend>{t('workspace.hr.layout.label')}</legend>
          <label className="hr-workspace-layout-select__option" data-active={layoutVariant === 'compact'}>
            <input
              type="radio"
              name="hr-workspace-layout"
              value="compact"
              checked={layoutVariant === 'compact'}
              onChange={() => setLayoutVariant('compact')}
            />
            <span>{t('workspace.hr.layout.compact')}</span>
          </label>
          <label className="hr-workspace-layout-select__option" data-active={layoutVariant === 'wide'}>
            <input
              type="radio"
              name="hr-workspace-layout"
              value="wide"
              checked={layoutVariant === 'wide'}
              onChange={() => setLayoutVariant('wide')}
            />
            <span>{t('workspace.hr.layout.wide')}</span>
          </label>
        </fieldset>
        <p className="field-hint">{t('workspace.hr.notice')}</p>
        <p className="field-hint">{t('workspace.hr.dataNote')}</p>
      </Card>

      {/* Responsive-Umschaltung über die bestehenden Dashboard-Klassen:
          Desktop zeigt die Sidebar, ≤767px den kompakten Bereichswechsel. */}
      <div className="dashboard-v2__layout hr-workspace-shell__layout">
        <div className="dashboard-v2__mobile-nav">
          <DashboardSectionSwitcher
            items={navigationItems}
            activeId={activeSection}
            title={t('workspace.hr.nav.title')}
            currentLabel={t('workspace.hr.nav.current')}
            activeLabel={t('workspace.hr.nav.active')}
            ariaLabel={t('workspace.hr.nav.label')}
            idPrefix="hr-dashboard-section"
            onSelect={handleSelect}
          />
        </div>

      <Card className="dashboard-v2__navigation-card hr-workspace-shell__nav-card">
          <h2>{t('workspace.hr.nav.title')}</h2>
          <DashboardNavigation
            items={navigationItems}
            activeId={activeSection}
            ariaLabel={t('workspace.hr.nav.title')}
            onSelect={handleSelect}
          />
        </Card>

        <main
          className="hr-workspace-shell__main"
          aria-labelledby="hr-workspace-module-title"
        >
          <Card className="hr-workspace-shell__module hr-workspace-shell__module--functional">
            <div className="dashboard-v2__card-heading">
              <h2 id="hr-workspace-module-title">{t(activeModule.labelKey)}</h2>
              <Badge
                tone={isFunctionalActiveModule ? 'active' : 'soon'}
                data-hr-module-placeholder-status={isFunctionalActiveModule ? undefined : 'notImplemented'}
              >
                {isFunctionalActiveModule
                  ? t('hrAlpha.module.localAlpha') : t('workspace.hr.module.previewBadge')}
              </Badge>
            </div>
            <nav className="hr-workspace-shell__quick-nav" aria-label={t('workspace.hr.nav.quickAccess')}>
              <div className="hr-workspace-shell__quick-nav-groups">
                {HR_QUICK_NAVIGATION_GROUPS.map((group) => (
                  <details
                    className="hr-workspace-shell__quick-nav-group"
                    key={group.id}
                    open={group.destinations.some((destination) => destination.id === activeQuickDestination)}
                    data-hr-quick-group={group.id}
                  >
                    <summary>{t(group.labelKey)}</summary>
                    <ul>
                      {group.destinations.map((destination) => (
                        <li key={destination.id}>
                          <button
                            type="button"
                            className={`hr-workspace-shell__quick-nav-link${destination.id === activeQuickDestination ? ' hr-workspace-shell__quick-nav-link--active' : ''}`}
                            data-hr-quick-target={destination.id}
                            aria-current={destination.id === activeQuickDestination ? 'page' : undefined}
                            onClick={() => handleQuickNavigate(destination.id, destination.sectionId, destination.targetId)}
                          >
                            {t(destination.labelKey)}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </details>
                ))}
              </div>
            </nav>
            <div data-hr-module="overview" tabIndex={-1} hidden={activeSection !== 'overview'} inert={activeSection !== 'overview'}>
              <HrDemoOverview onNavigate={setActiveSection} />
            </div>
            <div data-hr-module="recruiting" tabIndex={-1} hidden={activeSection !== 'recruiting'} inert={activeSection !== 'recruiting'}>
              <HrJobDescriptionWorkspace
                draft={jobDescriptionDraft}
                onDraftChange={setJobDescriptionDraft}
                workIntelligenceOpen={newWorkPanelOpen}
                onWorkIntelligenceToggle={setNewWorkPanelOpen}
              />
            </div>
            <div data-hr-module="processManagement" tabIndex={-1} hidden={activeSection !== 'processManagement'} inert={activeSection !== 'processManagement'}>
              <HrProcessWorkspace onSnapshotChange={setProcessSnapshot} onDatasetsReset={invalidateResetDatasets} />
            </div>
            <div data-hr-module="hrIntelligence" tabIndex={-1} hidden={activeSection !== 'hrIntelligence'} inert={activeSection !== 'hrIntelligence'}>
              <HrRequirementsWorkspace
                draft={jobDescriptionDraft}
                onDraftChange={setJobDescriptionDraft}
                onOpenInterview={openInterviewPanel}
                onSnapshotChange={setRequirementsSnapshot}
              />
              <details
                className="hr-ux-disclosure hr-workspace-shell__panel-disclosure"
                open={interviewPanelOpen}
                data-hr-panel-disclosure="interview"
                onToggle={(event) => setInterviewPanelOpen(event.currentTarget.open)}
              >
                <summary>{t('hrAlpha.interview.title')}</summary>
                <HrInterviewWorkspace
                  draft={jobDescriptionDraft}
                  onDraftChange={setJobDescriptionDraft}
                  onSnapshotChange={setInterviewSnapshot}
                  onDatasetsReset={invalidateResetDatasets}
                />
              </details>
            </div>
            <div data-hr-module="communication" tabIndex={-1} hidden={activeSection !== 'communication'} inert={activeSection !== 'communication'}>
              <HrCommunicationWorkspace onSnapshotChange={setCommunicationSnapshot} onDatasetsReset={invalidateResetDatasets} />
            </div>
            <div data-hr-module="dataExchange" tabIndex={-1} hidden={activeSection !== 'dataExchange'} inert={activeSection !== 'dataExchange'}>
              <HrDataWorkspace
                datasets={hrWorkspaceData.datasets}
                relationships={hrWorkspaceData.relationships}
                onNavigate={handleSelect}
                selectionResetRequest={selectionResetRequest}
              />
            </div>
            {!isFunctionalActiveModule ? (
              <section
                className="hr-workspace-shell__placeholder"
                role="status"
                aria-label={t('workspace.hr.module.previewBadge')}
                data-hr-module-placeholder={activeSection}
                data-hr-module-placeholder-status="notImplemented"
              >
                <p data-hr-module-placeholder-label>{t('workspace.hr.module.previewBadge')}</p>
                <p className="field-hint">{t(activeModule.descriptionKey)}</p>
                <p className="field-hint">{t('workspace.hr.module.previewNote')}</p>
                <p className="field-hint">{t('workspace.hr.module.noData')}</p>
                {activeModule.id === 'settings' ? (
                  <p className="field-hint" data-hr-settings-alternative>
                    {t('workspace.hr.module.settingsReturn')}
                  </p>
                ) : null}
              </section>
            ) : null}
          </Card>
        </main>
      </div>
      <a className="hr-workspace-shell__back-to-top" href="#hr-workspace-shell-title" data-hr-back-to-top>
        {t('hrUx.nav.backToTop')}
      </a>
    </div>
  );
};

export default HrWorkspaceShell;

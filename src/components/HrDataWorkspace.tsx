import { useEffect, useMemo, useRef, useState } from 'react';
import { useLang } from '../i18n';
import {
  HR_MOCEF_CATEGORIES,
  HrMocefContractError,
  type HrMocefCategory,
  type HrMocefDataset,
  type HrMocefExchangeV1,
  type HrMocefRelationship,
} from '../lib/mocef/hr/types';
import { buildHrMocefExchange } from '../lib/mocef/hr/exportBuilder';
import type { HrMocefBuildMetadata, HrMocefExportSelection } from '../lib/mocef/hr/exportSelection';
import { collectHrMocefReferenceWarnings } from '../lib/mocef/hr/exportReferenceWarnings';
import type { HrMocefApplyContext, HrMocefApplyPlan } from '../lib/mocef/hr/importApplyPlan';
import { serializeHrMocefJson, serializeHrMocefMarkdown } from '../lib/mocef/hr/serializer';
import { useAccessibleDialog } from '../lib/useAccessibleDialog';
import HrMocefImportSection from './HrMocefImportSection';

interface Props {
  datasets: HrMocefDataset[];
  relationships: HrMocefRelationship[];
  onNavigate: (sectionId: string) => void;
  selectionResetRequest: { generation: number; datasetIds: string[] };
  active?: boolean;
  applyContext?: HrMocefApplyContext;
  onApplyImport?: (plan: HrMocefApplyPlan) => boolean;
}

type ExportFormat = 'json' | 'markdown';
type DownloadStatus = { kind: 'success' | 'error'; key: string };

const CATEGORY_LABEL_KEYS: Record<HrMocefCategory, string> = {
  'HR-JOB': 'workspace.hr.nav.recruiting',
  'HR-REQ': 'workspace.hr.nav.hrIntelligence',
  'HR-NW': 'hrAlpha.work.title',
  'HR-INT': 'hrAlpha.interview.title',
  'HR-PROC': 'workspace.hr.nav.processManagement',
  'HR-DEAD': 'hrAlpha.deadline.heading',
  'HR-COM': 'workspace.hr.nav.communication',
  'HR-APP': 'hrAlpha.approval.heading',
  'HR-REP': 'hr03.dashboard.heading',
};

const FIELD_LABELS: Record<string, { de: string; en: string }> = {
  title: { de: 'Titel', en: 'Title' },
  originalDescription: { de: 'Originalbeschreibung', en: 'Original description' },
  responsibilities: { de: 'Verantwortlichkeiten', en: 'Responsibilities' },
  requiredQualifications: { de: 'Erforderliche Qualifikationen', en: 'Required qualifications' },
  optionalQualifications: { de: 'Optionale Qualifikationen', en: 'Optional qualifications' },
  employmentConditions: { de: 'Arbeitsbedingungen', en: 'Employment conditions' },
  benefits: { de: 'Leistungen', en: 'Benefits' },
  analysisState: { de: 'Analysestatus', en: 'Analysis status' },
  requirements: { de: 'Anforderungen', en: 'Requirements' },
  issues: { de: 'Prüfhinweise', en: 'Review items' },
  reviewedIssueIds: { de: 'Geprüfte Hinweise', en: 'Reviewed items' },
  reviewedSafetyRequirementIds: { de: 'Geprüfte Sicherheitsanforderungen', en: 'Reviewed safety requirements' },
  findings: { de: 'Erkenntnisse', en: 'Findings' },
  objective: { de: 'Ziel', en: 'Objective' },
  agendaItems: { de: 'Agenda', en: 'Agenda' },
  questions: { de: 'Fragen', en: 'Questions' },
  safetyWarnings: { de: 'Sicherheitshinweise', en: 'Safety warnings' },
  mode: { de: 'Modus', en: 'Mode' },
  suggestedDurationMinutes: { de: 'Vorgeschlagene Dauer', en: 'Suggested duration' },
  source: { de: 'Quelle', en: 'Source' },
  name: { de: 'Name', en: 'Name' },
  steps: { de: 'Schritte', en: 'Steps' },
  asOfDate: { de: 'Stand', en: 'As of' },
  activities: { de: 'Aktivitäten', en: 'Activities' },
  templates: { de: 'Vorlagen', en: 'Templates' },
  stages: { de: 'Stufen', en: 'Stages' },
  missingResponsibilities: { de: 'Fehlende Verantwortlichkeiten', en: 'Missing responsibilities' },
  potentialBottlenecks: { de: 'Mögliche Engpässe', en: 'Potential bottlenecks' },
  metrics: { de: 'Kennzahlen', en: 'Metrics' },
  notes: { de: 'Notizen', en: 'Notes' },
};

const CATEGORY_EMPTY_LINKS: Record<HrMocefCategory, string> = {
  'HR-JOB': 'recruiting',
  'HR-REQ': 'hrIntelligence',
  'HR-NW': 'recruiting',
  'HR-INT': 'hrIntelligence',
  'HR-PROC': 'processManagement',
  'HR-DEAD': 'processManagement',
  'HR-COM': 'communication',
  'HR-APP': 'processManagement',
  'HR-REP': 'processManagement',
};

const EXPORT_ERROR_KEYS: Record<string, string> = {
  hr_mocef_selection_empty: 'workspace.hr.dataWorkspace.export.error.emptySelection',
  hr_mocef_selection_fields_empty: 'workspace.hr.dataWorkspace.export.error.fieldsEmpty',
  hr_mocef_selection_dataset_unknown: 'workspace.hr.dataWorkspace.export.error.datasetUnknown',
  hr_mocef_selection_field_unknown: 'workspace.hr.dataWorkspace.export.error.fieldUnknown',
  hr_mocef_selection_dataset_duplicate: 'workspace.hr.dataWorkspace.export.error.invalidSelection',
  hr_mocef_selection_field_duplicate: 'workspace.hr.dataWorkspace.export.error.invalidSelection',
  hr_mocef_selection_invalid: 'workspace.hr.dataWorkspace.export.error.invalidSelection',
  hr_mocef_too_large: 'workspace.hr.dataWorkspace.export.error.tooLarge',
};

const labelField = (field: string, lang: 'de' | 'en'): string =>
  FIELD_LABELS[field]?.[lang] ?? field.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./u, (value) => value.toLocaleUpperCase());

const renderValue = (value: unknown): string => {
  if (typeof value === 'string') return value;
  if (value === null) return '—';
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return JSON.stringify(value, null, 2);
};

const createBuildMetadata = (): HrMocefBuildMetadata => {
  const generatedAt = new Date().toISOString();
  return { exchangeId: `hr-mocef-${generatedAt}`, generatedAt };
};

const exportErrorKey = (error: unknown): string => {
  if (error instanceof HrMocefContractError) {
    return EXPORT_ERROR_KEYS[error.code] ?? 'workspace.hr.dataWorkspace.export.error.validation';
  }
  return 'workspace.hr.dataWorkspace.export.error.generic';
};

const makeSelection = (
  datasets: readonly HrMocefDataset[],
  selectedFields: Record<string, Set<string>>,
  includeSensitiveValues: boolean,
): HrMocefExportSelection => ({
  datasets: datasets.map((dataset) => ({
    datasetId: dataset.datasetId,
    fields: [...(selectedFields[dataset.datasetId] ?? new Set<string>())],
    ...(includeSensitiveValues ? { includeSensitiveValues: true } : {}),
  })),
});

const toFileStamp = (generatedAt: string): string =>
  generatedAt.replace(/[^0-9A-Za-z]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'export';

function triggerDownload(fileName: string, content: string, mimeType: string): void {
  if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function' || typeof document === 'undefined') {
    throw new Error('download_unavailable');
  }
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  let anchor: HTMLAnchorElement | null = null;
  try {
    anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName;
    anchor.rel = 'noopener';
    document.body.appendChild(anchor);
    anchor.click();
  } finally {
    anchor?.remove();
    const revoke = () => {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // The browser may already have released the URL.
      }
    };
    if (typeof window !== 'undefined' && typeof window.setTimeout === 'function') {
      window.setTimeout(revoke, 1000);
    } else {
      revoke();
    }
  }
}

export default function HrDataWorkspace({
  datasets,
  relationships,
  onNavigate,
  selectionResetRequest,
  active = true,
  applyContext,
  onApplyImport,
}: Props) {
  const { lang, t } = useLang();
  const [activeCategory, setActiveCategory] = useState<HrMocefCategory>('HR-JOB');
  const [selectedCategories, setSelectedCategories] = useState<Set<HrMocefCategory>>(() => new Set());
  const [selectedDatasetIds, setSelectedDatasetIds] = useState<Set<string>>(() => new Set());
  const [selectedFields, setSelectedFields] = useState<Record<string, Set<string>>>({});
  const [exportFormat, setExportFormat] = useState<ExportFormat>('json');
  const [includeSensitiveValues, setIncludeSensitiveValues] = useState(false);
  const [pendingFormat, setPendingFormat] = useState<ExportFormat | null>(null);
  const [downloadStatus, setDownloadStatus] = useState<DownloadStatus | null>(null);
  const [selectionNotice, setSelectionNotice] = useState(false);
  const lastResetGeneration = useRef(selectionResetRequest.generation);
  const previousDatasetsRef = useRef(datasets);
  const privacyDialogRef = useRef<HTMLDivElement>(null);
  useAccessibleDialog(privacyDialogRef, pendingFormat !== null, () => setPendingFormat(null));

  const datasetsByCategory = useMemo(() => {
    const result = new Map<HrMocefCategory, HrMocefDataset[]>();
    for (const category of HR_MOCEF_CATEGORIES) result.set(category, datasets.filter((dataset) => dataset.category === category));
    return result;
  }, [datasets]);

  const selectedDatasets = useMemo(
    () => datasets.filter((dataset) => selectedDatasetIds.has(dataset.datasetId)),
    [datasets, selectedDatasetIds],
  );
  const selectedDatasetCount = selectedDatasets.length;
  const selectedFieldCount = selectedDatasets.reduce(
    (total, dataset) => total + (selectedFields[dataset.datasetId]?.size ?? 0),
    0,
  );
  const selectedRelationships = relationships.filter((relationship) =>
    selectedDatasetIds.has(relationship.fromDatasetId) && selectedDatasetIds.has(relationship.toDatasetId));
  const selectedCategoryLabels = HR_MOCEF_CATEGORIES
    .filter((category) => selectedCategories.has(category))
    .map((category) => t(CATEGORY_LABEL_KEYS[category]));
  const visibleCategories = selectedCategories.size > 0
    ? HR_MOCEF_CATEGORIES.filter((category) => selectedCategories.has(category))
    : [activeCategory];
  const selectedHrComDataset = selectedDatasets.find((dataset) =>
    dataset.category === 'HR-COM' && (selectedFields[dataset.datasetId]?.has('templates') ?? false));
  const hasSelectedHrComTemplates = Boolean(selectedHrComDataset);
  const selectedEmptyCategories = selectedCategories.size > 0
    ? HR_MOCEF_CATEGORIES.filter(
      (category) => selectedCategories.has(category)
        && !selectedDatasets.some((dataset) => dataset.category === category),
    )
    : [];
  const unselectedFieldCount = selectedDatasets.reduce(
    (total, dataset) => total + Math.max(0, dataset.includedFields.length - (selectedFields[dataset.datasetId]?.size ?? 0)),
    0,
  );

  useEffect(() => {
    // Prune only when the HR read model changes, not when the user selects a
    // category that currently has no connected dataset.
    if (previousDatasetsRef.current === datasets) return;
    previousDatasetsRef.current = datasets;
    const availableIds = new Set(datasets.map((dataset) => dataset.datasetId));
    const availableCategories = new Set(datasets.map((dataset) => dataset.category));
    const datasetById = new Map(datasets.map((dataset) => [dataset.datasetId, dataset]));
    const hasStaleDataset = [...selectedDatasetIds].some((id) => !availableIds.has(id));
    const hasStaleCategory = [...selectedCategories].some((category) => !availableCategories.has(category));
    const hasStaleField = Object.entries(selectedFields).some(([id, fields]) => {
      const dataset = datasetById.get(id);
      if (!dataset) return true;
      const validFields = new Set(dataset.includedFields);
      return [...fields].some((field) => !validFields.has(field));
    });
    if (!hasStaleDataset && !hasStaleCategory && !hasStaleField) return;
    setSelectedDatasetIds((current) => new Set([...current].filter((id) => availableIds.has(id))));
    setSelectedCategories((current) => new Set([...current].filter((category) => availableCategories.has(category))));
    setSelectedFields((current) => Object.fromEntries(
      Object.entries(current)
        .filter(([id]) => availableIds.has(id))
        .map(([id, fields]) => {
          const dataset = datasetById.get(id);
          const validFields = new Set(dataset?.includedFields ?? []);
          return [id, new Set([...fields].filter((field) => validFields.has(field)))];
        }),
    ));
    setSelectionNotice(true);
  }, [datasets, selectedCategories, selectedDatasetIds, selectedFields]);

  useEffect(() => {
    if (selectionResetRequest.generation <= lastResetGeneration.current) return;
    lastResetGeneration.current = selectionResetRequest.generation;
    setIncludeSensitiveValues(false);
    setPendingFormat(null);
    setDownloadStatus(null);
    const resetDatasetIds = new Set(selectionResetRequest.datasetIds);
    if (!resetDatasetIds.size) return;
    const affectsSelection = [...resetDatasetIds].some((id) => selectedDatasetIds.has(id) || Boolean(selectedFields[id]));
    if (affectsSelection) setSelectionNotice(true);
    setSelectedDatasetIds((current) => new Set([...current].filter((id) => !resetDatasetIds.has(id))));
    setSelectedFields((current) => Object.fromEntries(
      Object.entries(current).filter(([id]) => !resetDatasetIds.has(id)),
    ));
    setSelectedCategories((current) => {
      const next = new Set(current);
      const affectedCategories = new Set(
        datasets.filter((dataset) => resetDatasetIds.has(dataset.datasetId)).map((dataset) => dataset.category),
      );
      for (const category of affectedCategories) {
        const remainingSelected = (datasetsByCategory.get(category) ?? []).some(
          (dataset) => !resetDatasetIds.has(dataset.datasetId) && selectedDatasetIds.has(dataset.datasetId),
        );
        if (!remainingSelected) next.delete(category);
      }
      return next;
    });
  }, [datasets, datasetsByCategory, selectedDatasetIds, selectedFields, selectionResetRequest]);

  useEffect(() => {
    if (active) return;
    setIncludeSensitiveValues(false);
    setPendingFormat(null);
    setDownloadStatus(null);
  }, [active]);

  // Every relevant selection/read-model change invalidates a prior privacy
  // opt-in/confirmation state; the checkbox must be chosen again explicitly.
  useEffect(() => {
    setIncludeSensitiveValues(false);
    setPendingFormat(null);
    setDownloadStatus(null);
  }, [datasets, relationships, selectedCategories, selectedDatasetIds, selectedFields]);

  const preview = useMemo(() => {
    if (selectedDatasets.length === 0) {
      return { status: 'empty' as const };
    }
    try {
      const document = buildHrMocefExchange(
        { datasets, relationships },
        makeSelection(selectedDatasets, selectedFields, includeSensitiveValues),
        createBuildMetadata(),
      );
      return {
        status: 'valid' as const,
        document,
        warnings: collectHrMocefReferenceWarnings(document),
      };
    } catch (error) {
      return {
        status: 'error' as const,
        key: exportErrorKey(error),
        code: error instanceof HrMocefContractError ? error.code : 'unknown',
      };
    }
  }, [datasets, relationships, selectedDatasets, selectedFields, includeSensitiveValues]);

  const projectedDatasetsById = useMemo(() => {
    if (preview.status !== 'valid') return new Map<string, HrMocefDataset>();
    return new Map(preview.document.datasets.map((dataset) => [dataset.datasetId, dataset]));
  }, [preview]);

  const toggleCategory = (category: HrMocefCategory) => {
    setSelectionNotice(false);
    const isSelected = selectedCategories.has(category);
    setActiveCategory(category);
    setSelectedCategories((current) => {
      const next = new Set(current);
      if (isSelected) next.delete(category);
      else next.add(category);
      return next;
    });
    if (isSelected) {
      setSelectedDatasetIds((ids) => {
        const nextIds = new Set(ids);
        for (const dataset of datasetsByCategory.get(category) ?? []) nextIds.delete(dataset.datasetId);
        return nextIds;
      });
      setSelectedFields((fields) => {
        const nextFields = { ...fields };
        for (const dataset of datasetsByCategory.get(category) ?? []) delete nextFields[dataset.datasetId];
        return nextFields;
      });
    }
  };

  const selectAllCategories = () => {
    setSelectionNotice(false);
    setSelectedCategories(new Set(HR_MOCEF_CATEGORIES));
  };

  const selectAllDatasets = () => {
    if (selectedCategories.size === 0) return;
    setSelectionNotice(false);
    setSelectedDatasetIds((current) => {
      const next = new Set(current);
      for (const dataset of datasets) {
        if (selectedCategories.has(dataset.category)) next.add(dataset.datasetId);
      }
      return next;
    });
  };

  const toggleDataset = (dataset: HrMocefDataset) => {
    setSelectionNotice(false);
    const isSelected = selectedDatasetIds.has(dataset.datasetId);
    setSelectedDatasetIds((current) => {
      const next = new Set(current);
      if (next.has(dataset.datasetId)) next.delete(dataset.datasetId);
      else next.add(dataset.datasetId);
      return next;
    });
    setSelectedCategories((current) => {
      const next = new Set(current);
      if (!isSelected) next.add(dataset.category);
      return next;
    });
    setSelectedFields((current) => {
      if (isSelected) {
        const next = { ...current };
        delete next[dataset.datasetId];
        return next;
      }
      return { ...current, [dataset.datasetId]: new Set<string>() };
    });
  };

  const toggleField = (datasetId: string, field: string) => {
    setSelectionNotice(false);
    setSelectedFields((current) => {
      const next = new Set(current[datasetId] ?? []);
      if (next.has(field)) next.delete(field);
      else next.add(field);
      return { ...current, [datasetId]: next };
    });
  };

  const clearSelection = () => {
    setSelectedCategories(new Set());
    setSelectedDatasetIds(new Set());
    setSelectedFields({});
    setSelectionNotice(false);
    setIncludeSensitiveValues(false);
    setPendingFormat(null);
    setDownloadStatus(null);
  };

  const performDownload = (format: ExportFormat) => {
    try {
      if (selectedDatasets.length === 0) {
        throw new HrMocefContractError('hr_mocef_selection_empty', 'No dataset selected', '$.selection.datasets');
      }
      const metadata = createBuildMetadata();
      const document: HrMocefExchangeV1 = buildHrMocefExchange(
        { datasets, relationships },
        makeSelection(selectedDatasets, selectedFields, includeSensitiveValues),
        metadata,
      );
      const serialized = format === 'json'
        ? serializeHrMocefJson(document)
        : serializeHrMocefMarkdown(document);
      const extension = format === 'json' ? 'json' : 'md';
      const mimeType = format === 'json' ? 'application/json;charset=utf-8' : 'text/markdown;charset=utf-8';
      const fileName = `hr-mocef-export-${toFileStamp(metadata.generatedAt)}.${extension}`;
      triggerDownload(fileName, serialized, mimeType);
      setPendingFormat(null);
      setDownloadStatus({ kind: 'success', key: 'workspace.hr.dataWorkspace.export.downloadStarted' });
    } catch (error) {
      setPendingFormat(null);
      setDownloadStatus({ kind: 'error', key: exportErrorKey(error) });
    }
  };

  const requestDownload = (format: ExportFormat) => {
    if (preview.status !== 'valid') return;
    setDownloadStatus(null);
    if (includeSensitiveValues) {
      setPendingFormat(format);
      return;
    }
    performDownload(format);
  };

  const confirmPendingDownload = () => {
    if (!pendingFormat) return;
    performDownload(pendingFormat);
  };

  return (
    <section
      className="hr-alpha-workspace hr-data-workspace"
      data-hr-data-workspace
      data-dialog-scope
      aria-labelledby="hr-data-workspace-title"
    >
      <h2 id="hr-data-workspace-title">{t('workspace.hr.dataWorkspace.title')}</h2>
      <p>{t('workspace.hr.dataWorkspace.description')}</p>
      <p className="field-hint" data-hr-data-workspace-local-only>{t('workspace.hr.dataWorkspace.localOnly')}</p>

      <div className="hr-data-workspace__topics" role="group" aria-label={t('workspace.hr.dataWorkspace.topics')}>
        {HR_MOCEF_CATEGORIES.map((category) => {
          const categoryDatasets = datasetsByCategory.get(category) ?? [];
          const available = categoryDatasets.length > 0;
          return (
            <button
              key={category}
              type="button"
              className="hr-data-workspace__topic"
              data-hr-data-category={category}
              data-hr-data-available-count={categoryDatasets.length}
              aria-pressed={selectedCategories.has(category)}
              data-active={activeCategory === category}
              data-availability={available ? 'available' : 'empty'}
              onClick={() => toggleCategory(category)}
            >
              <span className="hr-data-workspace__topic-name">{t(CATEGORY_LABEL_KEYS[category])}</span>
              <span className="hr-data-workspace__topic-status">
                {available ? t('workspace.hr.dataWorkspace.available', { count: categoryDatasets.length }) : t('workspace.hr.dataWorkspace.unavailable')}
              </span>
            </button>
          );
        })}
      </div>

      <div className="hr-data-workspace__bulk-actions" role="group" aria-label={t('workspace.hr.dataWorkspace.bulkActions')}>
        <button
          type="button"
          className="btn-ghost"
          data-hr-data-select-all-categories
          onClick={selectAllCategories}
        >
          {t('workspace.hr.dataWorkspace.selectAllCategories')}
        </button>
        <button
          type="button"
          className="btn-ghost"
          data-hr-data-select-all-datasets
          onClick={selectAllDatasets}
          disabled={selectedCategories.size === 0}
        >
          {t('workspace.hr.dataWorkspace.selectAllDatasets')}
        </button>
      </div>

      {selectionNotice ? (
        <p className="field-hint" role="status" data-hr-export-selection-notice>
          {t('workspace.hr.dataWorkspace.selectionUpdated')}
        </p>
      ) : null}

      <section className="hr-data-workspace__datasets" aria-label={t('workspace.hr.dataWorkspace.datasets')}>
        {visibleCategories.map((category) => {
          const categoryDatasets = datasetsByCategory.get(category) ?? [];
          return (
            <div className="hr-data-workspace__category-group" key={category} data-hr-data-category-group={category}>
              <h3 id={`hr-data-workspace-datasets-title-${category}`}>{t(CATEGORY_LABEL_KEYS[category])}</h3>
              {categoryDatasets.length === 0 ? (
                <div className="hr-data-workspace__empty" data-hr-data-empty-category={category}>
                  <p>{t('workspace.hr.dataWorkspace.emptyCategory')}</p>
                  <p className="field-hint">{t('workspace.hr.dataWorkspace.noSyntheticData')}</p>
                  <button
                    type="button"
                    className="btn-ghost"
                    data-hr-data-open-module={CATEGORY_EMPTY_LINKS[category]}
                    onClick={() => onNavigate(CATEGORY_EMPTY_LINKS[category])}
                  >
                    {t('workspace.hr.dataWorkspace.openModule')}
                  </button>
                </div>
              ) : (
                <ul className="hr-data-workspace__dataset-list" aria-label={t('workspace.hr.dataWorkspace.datasets')}>
                  {categoryDatasets.map((dataset) => {
                    const isSelected = selectedDatasetIds.has(dataset.datasetId);
                    const currentFields = selectedFields[dataset.datasetId] ?? new Set<string>();
                    return (
                      <li key={dataset.datasetId} className="hr-data-workspace__dataset" data-hr-dataset={dataset.datasetId}>
                        <label className="hr-data-workspace__dataset-select">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleDataset(dataset)}
                          />
                          <span>
                            <strong>{dataset.title}</strong>
                            <span className="hr-data-workspace__dataset-meta">
                              {t('workspace.hr.dataWorkspace.origin')}: {t(`workspace.hr.dataWorkspace.origin.${dataset.origin.kind}`)} · {t(`workspace.hr.dataWorkspace.sensitivity.${dataset.sensitivity}`)}
                            </span>
                          </span>
                        </label>
                        {isSelected ? (
                          <fieldset className="hr-data-workspace__fields">
                            <legend>{t('workspace.hr.dataWorkspace.selectFields')}</legend>
                            {dataset.includedFields.map((field) => (
                              <label key={field} className="hr-data-workspace__field-option">
                                <input
                                  type="checkbox"
                                  checked={currentFields.has(field)}
                                  onChange={() => toggleField(dataset.datasetId, field)}
                                />
                                <span>{labelField(field, lang)}</span>
                              </label>
                            ))}
                          </fieldset>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </section>

      <section className="hr-data-workspace__selection" aria-labelledby="hr-data-workspace-preview-title" data-hr-data-preview>
        <div className="hr-data-workspace__selection-head">
          <div>
            <h3 id="hr-data-workspace-preview-title">{t('workspace.hr.dataWorkspace.preview')}</h3>
            <p className="field-hint" data-hr-data-selection-count>
              {t('workspace.hr.dataWorkspace.selectionSummary', { datasets: selectedDatasetCount, fields: selectedFieldCount })}
            </p>
          </div>
          <button type="button" className="btn-ghost" data-hr-data-clear-selection onClick={clearSelection} disabled={!selectedDatasetCount && !selectedCategories.size}>
            {t('workspace.hr.dataWorkspace.clearSelection')}
          </button>
        </div>

        {!selectedDatasetCount ? (
          <p className="field-hint" data-hr-data-selection-empty>{t('workspace.hr.dataWorkspace.selectionEmpty')}</p>
        ) : (
          <div className="hr-data-workspace__preview-list">
            {selectedDatasets.map((dataset) => {
              const fields = selectedFields[dataset.datasetId] ?? new Set<string>();
              const projected = projectedDatasetsById.get(dataset.datasetId);
              const content = projected ? (projected.content as Record<string, unknown>) : null;
              return (
                <article key={dataset.datasetId} className="hr-data-workspace__preview-item" data-hr-data-preview-dataset={dataset.datasetId}>
                  <h4>{dataset.title}</h4>
                  <p className="field-hint">{t('workspace.hr.dataWorkspace.origin')}: {t(`workspace.hr.dataWorkspace.origin.${dataset.origin.kind}`)}</p>
                  {content ? (
                    <dl>
                      {[...fields].sort().map((field) => (
                        <div key={field}>
                          <dt>{labelField(field, lang)}</dt>
                          <dd><pre>{renderValue(content[field])}</pre></dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <p className="field-hint" data-hr-data-preview-unavailable>{t('workspace.hr.dataWorkspace.export.previewUnavailable')}</p>
                  )}
                  {dataset.missingData?.length ? (
                    <p className="field-hint">{t('workspace.hr.dataWorkspace.missingFields', { fields: dataset.missingData.map((item) => labelField(item.field, lang)).join(', ') })}</p>
                  ) : null}
                </article>
              );
            })}
            {selectedRelationships.length ? (
              <section className="hr-data-workspace__relationships" aria-label={t('workspace.hr.dataWorkspace.relationships')}>
                <h4>{t('workspace.hr.dataWorkspace.relationships')}</h4>
                <ul>
                  {selectedRelationships.map((relationship) => (
                    <li key={relationship.relationshipId}>
                      {relationship.fromDatasetId} → {relationship.toDatasetId} ({t(`workspace.hr.dataWorkspace.relationship.${relationship.kind}`)})
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>
        )}
      </section>

      <section className="hr-data-workspace__export" data-hr-export-preview aria-labelledby="hr-data-workspace-export-title">
        <h3 id="hr-data-workspace-export-title">{t('workspace.hr.dataWorkspace.export.title')}</h3>
        <p className="field-hint">{t('workspace.hr.dataWorkspace.export.hint')}</p>

        <dl className="hr-data-workspace__export-summary">
          <div>
            <dt>{t('workspace.hr.dataWorkspace.export.categories')}</dt>
            <dd data-hr-export-categories>{selectedCategoryLabels.length ? selectedCategoryLabels.join(', ') : t('workspace.hr.dataWorkspace.export.none')}</dd>
          </div>
          <div>
            <dt>{t('workspace.hr.dataWorkspace.export.datasets')}</dt>
            <dd data-hr-export-dataset-count>{selectedDatasetCount}</dd>
          </div>
          <div>
            <dt>{t('workspace.hr.dataWorkspace.export.fields')}</dt>
            <dd data-hr-export-field-count>{selectedFieldCount}</dd>
          </div>
          <div>
            <dt>{t('workspace.hr.dataWorkspace.export.format')}</dt>
            <dd data-hr-export-format-value>{exportFormat === 'json' ? t('workspace.hr.dataWorkspace.export.formatJson') : t('workspace.hr.dataWorkspace.export.formatMarkdown')}</dd>
          </div>
        </dl>

        <div className="hr-data-workspace__export-format" role="radiogroup" aria-label={t('workspace.hr.dataWorkspace.export.formatGroup')}>
          <label>
            <input
              type="radio"
              name="hr-mocef-export-format"
              value="json"
              checked={exportFormat === 'json'}
              onChange={() => setExportFormat('json')}
              data-hr-export-format="json"
            />
            <span>{t('workspace.hr.dataWorkspace.export.formatJson')}</span>
          </label>
          <label>
            <input
              type="radio"
              name="hr-mocef-export-format"
              value="markdown"
              checked={exportFormat === 'markdown'}
              onChange={() => setExportFormat('markdown')}
              data-hr-export-format="markdown"
            />
            <span>{t('workspace.hr.dataWorkspace.export.formatMarkdown')}</span>
          </label>
        </div>

        <div className="hr-data-workspace__privacy">
          <p className="field-hint" data-hr-export-privacy-default>{t('workspace.hr.dataWorkspace.export.privacyDefaultHint')}</p>
          <label className="hr-data-workspace__privacy-option">
            <input
              type="checkbox"
              checked={includeSensitiveValues}
              disabled={!hasSelectedHrComTemplates}
              onChange={(event) => {
                setDownloadStatus(null);
                setPendingFormat(null);
                setIncludeSensitiveValues(event.target.checked);
              }}
              data-hr-export-include-sensitive
            />
            <span>{t('workspace.hr.dataWorkspace.export.includeSensitiveLabel')}</span>
          </label>
          {!hasSelectedHrComTemplates ? (
            <p className="field-hint" data-hr-export-sensitive-unavailable>{t('workspace.hr.dataWorkspace.export.sensitiveUnavailable')}</p>
          ) : null}
        </div>

        {selectedDatasets.length === 0 ? (
          <p className="field-hint" data-hr-export-empty-state>{t('workspace.hr.dataWorkspace.export.selectDataset')}</p>
        ) : null}

        {preview.status === 'error' ? (
          <p className="hr-data-workspace__export-error" role="alert" data-hr-export-error={preview.code}>
            {t(preview.key)}
          </p>
        ) : null}

        {preview.status === 'valid' ? (
          <>
            <p className="field-hint" role="status" data-hr-export-validation="valid">
              {t('workspace.hr.dataWorkspace.export.validationValid')}
            </p>
            {preview.warnings.length ? (
              <div className="hr-data-workspace__export-warning" role="status" data-hr-export-reference-warnings>
                <strong>{t('workspace.hr.dataWorkspace.export.referenceWarningTitle')}</strong>
                <ul>
                  {preview.warnings.map((warning) => (
                    <li key={warning.datasetId} data-hr-export-reference-warning={warning.datasetId}>
                      <dl className="hr-data-workspace__reference-details">
                        <div>
                          <dt>{t('workspace.hr.dataWorkspace.export.referenceWarningCategory')}</dt>
                          <dd data-hr-export-reference-category>{warning.category}</dd>
                        </div>
                        <div>
                          <dt>{t('workspace.hr.dataWorkspace.export.referenceWarningDataset')}</dt>
                          <dd data-hr-export-reference-dataset>{warning.datasetId}</dd>
                        </div>
                        <div>
                          <dt>{t('workspace.hr.dataWorkspace.export.referenceWarningField')}</dt>
                          <dd data-hr-export-reference-field>{warning.field}</dd>
                        </div>
                        <div>
                          <dt>{t('workspace.hr.dataWorkspace.export.referenceWarningMissing')}</dt>
                          <dd data-hr-export-reference-missing>{warning.missingDatasetIds.join(', ')}</dd>
                        </div>
                      </dl>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <div className="hr-data-workspace__export-excluded" data-hr-export-excluded>
              <strong>{t('workspace.hr.dataWorkspace.export.excludedTitle')}</strong>
              <ul>
                {selectedEmptyCategories.length ? (
                  <li>{t('workspace.hr.dataWorkspace.export.excludedCategories', {
                    categories: selectedEmptyCategories.map((category) => t(CATEGORY_LABEL_KEYS[category])).join(', '),
                  })}</li>
                ) : null}
                {hasSelectedHrComTemplates && !includeSensitiveValues ? (
                  <li data-hr-export-excluded-sensitive>{t('workspace.hr.dataWorkspace.export.excludedSensitive')}</li>
                ) : null}
                {unselectedFieldCount > 0 ? (
                  <li>{t('workspace.hr.dataWorkspace.export.excludedFields', { count: unselectedFieldCount })}</li>
                ) : null}
                <li>{t('workspace.hr.dataWorkspace.export.excludedContexts')}</li>
              </ul>
            </div>
          </>
        ) : null}

        {downloadStatus ? (
          <p
            className={downloadStatus.kind === 'error' ? 'hr-data-workspace__export-error' : 'field-hint'}
            role={downloadStatus.kind === 'error' ? 'alert' : 'status'}
            data-hr-export-download-status={downloadStatus.kind}
          >
            {t(downloadStatus.key)}
          </p>
        ) : null}

        <div className="hr-data-workspace__export-actions">
          <button
            type="button"
            className="letter-btn"
            data-hr-export-download
            data-dialog-return-focus
            onClick={() => requestDownload(exportFormat)}
            disabled={preview.status !== 'valid'}
          >
            {exportFormat === 'json'
              ? t('workspace.hr.dataWorkspace.export.downloadJson')
              : t('workspace.hr.dataWorkspace.export.downloadMarkdown')}
          </button>
        </div>

        {pendingFormat ? (
          <div className="hr-data-workspace__export-dialog-backdrop">
            <div
              ref={privacyDialogRef}
              className="hr-data-workspace__export-dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby="hr-mocef-privacy-dialog-title"
              aria-describedby="hr-mocef-privacy-dialog-body"
              tabIndex={-1}
              data-hr-export-privacy-dialog
            >
              <h3 id="hr-mocef-privacy-dialog-title">{t('workspace.hr.dataWorkspace.export.dialogTitle')}</h3>
              <p id="hr-mocef-privacy-dialog-body">{t('workspace.hr.dataWorkspace.export.dialogBody')}</p>
              <div className="hr-data-workspace__export-dialog-actions">
                <button
                  type="button"
                  className="btn-ghost"
                  data-dialog-initial-focus
                  data-hr-export-dialog-cancel
                  onClick={() => setPendingFormat(null)}
                >
                  {t('workspace.hr.dataWorkspace.export.dialogCancel')}
                </button>
                <button
                  type="button"
                  className="letter-btn"
                  data-hr-export-dialog-confirm
                  onClick={confirmPendingDownload}
                >
                  {t('workspace.hr.dataWorkspace.export.dialogConfirm')}
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </section>
      <HrMocefImportSection
        active={active}
        resetGeneration={selectionResetRequest.generation}
        applyContext={applyContext}
        onApplyImport={onApplyImport}
      />
    </section>
  );
}

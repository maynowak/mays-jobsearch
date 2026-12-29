import { useEffect, useMemo, useRef, useState } from 'react';
import { useLang } from '../i18n';
import { HR_MOCEF_CATEGORIES, type HrMocefCategory, type HrMocefDataset, type HrMocefRelationship } from '../lib/mocef/hr/types';

interface Props {
  datasets: HrMocefDataset[];
  relationships: HrMocefRelationship[];
  onNavigate: (sectionId: string) => void;
  selectionResetRequest: { generation: number; datasetIds: string[] };
}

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

const labelField = (field: string, lang: 'de' | 'en'): string =>
  FIELD_LABELS[field]?.[lang] ?? field.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./u, (value) => value.toLocaleUpperCase());

const renderValue = (value: unknown): string => {
  if (typeof value === 'string') return value;
  if (value === null) return '—';
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return JSON.stringify(value, null, 2);
};

export default function HrDataWorkspace({ datasets, relationships, onNavigate, selectionResetRequest }: Props) {
  const { lang, t } = useLang();
  const [activeCategory, setActiveCategory] = useState<HrMocefCategory>('HR-JOB');
  const [selectedCategories, setSelectedCategories] = useState<Set<HrMocefCategory>>(() => new Set());
  const [selectedDatasetIds, setSelectedDatasetIds] = useState<Set<string>>(() => new Set());
  const [selectedFields, setSelectedFields] = useState<Record<string, Set<string>>>({});
  const lastResetGeneration = useRef(selectionResetRequest.generation);

  const datasetsByCategory = useMemo(() => {
    const result = new Map<HrMocefCategory, HrMocefDataset[]>();
    for (const category of HR_MOCEF_CATEGORIES) result.set(category, datasets.filter((dataset) => dataset.category === category));
    return result;
  }, [datasets]);

  const activeDatasets = datasetsByCategory.get(activeCategory) ?? [];
  const selectedDatasets = datasets.filter((dataset) => selectedDatasetIds.has(dataset.datasetId));
  const selectedDatasetCount = selectedDatasets.length;
  const selectedFieldCount = selectedDatasets.reduce((total, dataset) => total + (selectedFields[dataset.datasetId]?.size ?? 0), 0);
  const selectedRelationships = relationships.filter((relationship) =>
    selectedDatasetIds.has(relationship.fromDatasetId) && selectedDatasetIds.has(relationship.toDatasetId));

  useEffect(() => {
    const availableIds = new Set(datasets.map((dataset) => dataset.datasetId));
    const availableCategories = new Set(datasets.map((dataset) => dataset.category));
    setSelectedDatasetIds((current) => new Set([...current].filter((id) => availableIds.has(id))));
    setSelectedCategories((current) => new Set([...current].filter((category) => availableCategories.has(category))));
    setSelectedFields((current) => Object.fromEntries(
      Object.entries(current)
        .filter(([id]) => availableIds.has(id))
        .map(([id, fields]) => {
          const dataset = datasets.find((item) => item.datasetId === id);
          const validFields = new Set(dataset?.includedFields ?? []);
          return [id, new Set([...fields].filter((field) => validFields.has(field)))];
        }),
    ));
  }, [datasets]);

  useEffect(() => {
    if (selectionResetRequest.generation <= lastResetGeneration.current) return;
    lastResetGeneration.current = selectionResetRequest.generation;
    const resetDatasetIds = new Set(selectionResetRequest.datasetIds);
    if (!resetDatasetIds.size) return;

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
  }, [datasets, datasetsByCategory, selectedDatasetIds, selectionResetRequest]);

  const toggleCategory = (category: HrMocefCategory) => {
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

  const toggleDataset = (dataset: HrMocefDataset) => {
    const isSelected = selectedDatasetIds.has(dataset.datasetId);
    setSelectedDatasetIds((current) => {
      const next = new Set(current);
      if (next.has(dataset.datasetId)) next.delete(dataset.datasetId);
      else next.add(dataset.datasetId);
      return next;
    });
    setSelectedCategories((current) => {
      const next = new Set(current);
      if (isSelected && !(datasetsByCategory.get(dataset.category) ?? []).some((item) => item.datasetId !== dataset.datasetId && selectedDatasetIds.has(item.datasetId))) {
        next.delete(dataset.category);
      } else {
        next.add(dataset.category);
      }
      return next;
    });
    setSelectedFields((current) => {
      if (isSelected) {
        const next = { ...current };
        delete next[dataset.datasetId];
        return next;
      }
      return { ...current, [dataset.datasetId]: new Set(dataset.includedFields) };
    });
  };

  const toggleField = (datasetId: string, field: string) => {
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
  };

  return (
    <section className="hr-alpha-workspace hr-data-workspace" data-hr-data-workspace aria-labelledby="hr-data-workspace-title">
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

      <section className="hr-data-workspace__datasets" aria-labelledby="hr-data-workspace-datasets-title">
        <h3 id="hr-data-workspace-datasets-title">{t(CATEGORY_LABEL_KEYS[activeCategory])}</h3>
        {activeDatasets.length === 0 ? (
          <div className="hr-data-workspace__empty" data-hr-data-empty-category={activeCategory}>
            <p>{t('workspace.hr.dataWorkspace.emptyCategory')}</p>
            <p className="field-hint">{t('workspace.hr.dataWorkspace.noSyntheticData')}</p>
            <button
              type="button"
              className="btn-ghost"
              data-hr-data-open-module={CATEGORY_EMPTY_LINKS[activeCategory]}
              onClick={() => onNavigate(CATEGORY_EMPTY_LINKS[activeCategory])}
            >
              {t('workspace.hr.dataWorkspace.openModule')}
            </button>
          </div>
        ) : (
          <ul className="hr-data-workspace__dataset-list" aria-label={t('workspace.hr.dataWorkspace.datasets')}>
            {activeDatasets.map((dataset) => {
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
      </section>

      <section className="hr-data-workspace__selection" aria-labelledby="hr-data-workspace-preview-title" data-hr-data-preview>
        <div className="hr-data-workspace__selection-head">
          <div>
            <h3 id="hr-data-workspace-preview-title">{t('workspace.hr.dataWorkspace.preview')}</h3>
            <p className="field-hint" data-hr-data-selection-count>
              {t('workspace.hr.dataWorkspace.selectionSummary', { datasets: selectedDatasetCount, fields: selectedFieldCount })}
            </p>
          </div>
          <button type="button" className="btn-ghost" onClick={clearSelection} disabled={!selectedDatasetCount && !selectedCategories.size}>
            {t('workspace.hr.dataWorkspace.clearSelection')}
          </button>
        </div>

        {!selectedDatasetCount ? (
          <p className="field-hint" data-hr-data-selection-empty>{t('workspace.hr.dataWorkspace.selectionEmpty')}</p>
        ) : (
          <div className="hr-data-workspace__preview-list">
            {selectedDatasets.map((dataset) => {
              const fields = selectedFields[dataset.datasetId] ?? new Set<string>();
              const content = dataset.content as Record<string, unknown>;
              return (
                <article key={dataset.datasetId} className="hr-data-workspace__preview-item" data-hr-data-preview-dataset={dataset.datasetId}>
                  <h4>{dataset.title}</h4>
                  <p className="field-hint">{t('workspace.hr.dataWorkspace.origin')}: {t(`workspace.hr.dataWorkspace.origin.${dataset.origin.kind}`)}</p>
                  <dl>
                    {[...fields].map((field) => (
                      <div key={field}>
                        <dt>{labelField(field, lang)}</dt>
                        <dd><pre>{renderValue(content[field])}</pre></dd>
                      </div>
                    ))}
                  </dl>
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
        <p className="field-hint" data-hr-data-workspace-no-export>{t('workspace.hr.dataWorkspace.noExportYet')}</p>
      </section>
    </section>
  );
}

import { useLang } from "../i18n";
import HelpDialogFrame from "./HelpDialogFrame";
import type { RefObject } from "react";

/**
 * CONTEXTUAL-USER-HELP-01: user help documents integrated from the provided
 * HTML templates.
 *  - "general":  "Ihr Weg zur Bewerbung" (main navigation help entry)
 *  - "workflow": "Von der Stelle zur Bewerbung" (entry above the search results)
 *
 * The content mirrors only features that exist in this integration HEAD.
 * Draft notes from the templates are intentionally kept and marked as drafts.
 */

export type UserHelpVariant = "general" | "workflow";

interface Props {
  variant: UserHelpVariant;
  onClose: () => void;
  returnFocusRef?: RefObject<HTMLElement | null>;
}

const GENERAL_STEPS = [
  { title: "help.general.step1.title", body: "help.general.step1.body", tag: null },
  { title: "help.general.step2.title", body: "help.general.step2.body", tag: null },
  { title: "help.general.step3.title", body: "help.general.step3.body", tag: "help.general.step3.tag" },
  { title: "help.general.step4.title", body: "help.general.step4.body", tag: null },
  { title: "help.general.step5.title", body: "help.general.step5.body", tag: "help.general.step5.tag" },
  { title: "help.general.step6.title", body: "help.general.step6.body", tag: null },
] as const;

const GENERAL_FAQS = [1, 2, 3, 4, 5, 6] as const;

const WORKFLOW_FAQS = [1, 2, 3, 4, 5] as const;

const WORKFLOW_HOW = [
  { title: "help.workflow.how1Title", body: "help.workflow.how1Body" },
  { title: "help.workflow.how2Title", body: "help.workflow.how2Body" },
  { title: "help.workflow.how3Title", body: "help.workflow.how3Body" },
] as const;

const WORKFLOW_SAVE_STEPS = [
  { title: "help.workflow.save1", sub: "help.workflow.save1Sub" },
  { title: "help.workflow.save2", sub: "help.workflow.save2Sub" },
  { title: "help.workflow.save3", sub: "help.workflow.save3Sub" },
] as const;

function DownArrow() {
  return (
    <div className="user-help-flow__arrow" aria-hidden="true">
      ↓
    </div>
  );
}

function GeneralHelpContent() {
  const { t } = useLang();
  return (
    <div className="user-help-dialog__body">
      <header className="user-help-header">
        <p className="user-help-brand">{t("help.general.brand")}</p>
        <p className="user-help-lede">{t("help.general.intro")}</p>
      </header>

      <aside className="user-help-note" role="note" aria-label={t("help.draft.aria")}>
        <strong>{t("help.general.draftStrong")}</strong> {t("help.general.draftNote")}
      </aside>

      <h3 className="user-help-section-title">{t("help.general.stepsTitle")}</h3>
      <ol className="user-help-steps">
        {GENERAL_STEPS.map((step) => (
          <li key={step.title} className="user-help-step">
            <h4>{t(step.title)}</h4>
            <p>{t(step.body)}</p>
            {step.tag ? <span className="user-help-tag">{t(step.tag)}</span> : null}
          </li>
        ))}
      </ol>

      <section className="user-help-panel" aria-labelledby="documents">
        <h3 id="documents" className="user-help-section-title user-help-section-title--in-panel">
          {t("help.general.documentsTitle")}
        </h3>
        <p>{t("help.general.documentsBody")}</p>
        <div className="user-help-doc" role="group" aria-label={t("help.general.docAria")}>
          <p className="user-help-doc__hint">{t("help.general.docHint")}</p>
          <div className="user-help-doc__row">
            <strong>{t("help.general.docLetter")}</strong>
            <span className="user-help-doc__badge">{t("help.general.docDownloadLetter")}</span>
          </div>
          <h4 className="user-help-doc__title">{t("help.general.docSavedCvs")}</h4>
          <div className="user-help-doc__row">
            <span>Lebenslauf_DE.pdf</span>
            <span className="user-help-doc__badge">{t("help.general.docDownloadCv")}</span>
          </div>
          <div className="user-help-doc__row">
            <span>Lebenslauf_EN.pdf</span>
            <span className="user-help-doc__badge">{t("help.general.docDownloadCv")}</span>
          </div>
          <p className="user-help-doc__example-note">{t("help.general.docExampleNote")}</p>
        </div>
        <p className="user-help-important">
          <strong>{t("help.general.docImportantStrong")}</strong> {t("help.general.docImportant")}
        </p>
      </section>

      <h3 className="user-help-section-title">{t("help.general.faqTitle")}</h3>
      <div className="user-help-faq">
        {GENERAL_FAQS.map((index) => (
          <details key={index}>
            <summary>{t(`help.general.faq${index}.q`)}</summary>
            <p>{t(`help.general.faq${index}.a`)}</p>
          </details>
        ))}
      </div>

      <p className="user-help-footer">{t("help.general.footer")}</p>
    </div>
  );
}

function WorkflowHelpContent() {
  const { t } = useLang();
  return (
    <div className="user-help-dialog__body">
      <header className="user-help-header">
        <p className="user-help-brand">{t("help.workflow.brand")}</p>
        <p className="user-help-lede">{t("help.workflow.intro")}</p>
      </header>

      <aside className="user-help-note user-help-note--draft" role="note" aria-label={t("help.draft.aria")}>
        <strong>{t("help.workflow.draftStrong")}</strong> {t("help.workflow.draftNote")}
      </aside>

      <section className="user-help-panel" aria-labelledby="flow">
        <h3 id="flow" className="user-help-section-title user-help-section-title--in-panel">
          {t("help.workflow.flowHeading")}
        </h3>
        <p className="user-help-muted">{t("help.workflow.flowIntro")}</p>

        <div className="user-help-flow" role="group" aria-label={t("help.workflow.flowAria")}>
          <div className="user-help-flow__root">
            {t("help.workflow.root")}
            <span>{t("help.workflow.rootSub")}</span>
          </div>
          <DownArrow />

          <div className="user-help-flow__lanes" role="group" aria-label={t("help.workflow.forkAria")}>
            <section className="user-help-flow__lane">
              <span className="user-help-flow__badge" aria-hidden="true">1</span>
              <h4>{t("help.workflow.lane1Title")}</h4>
              <p>{t("help.workflow.lane1Body")}</p>
              <DownArrow />
              <div className="user-help-flow__node">
                {t("help.workflow.lane1Node1")}
                <small>{t("help.workflow.lane1Node1Sub")}</small>
              </div>
              <DownArrow />
              <div className="user-help-flow__node">
                {t("help.workflow.lane1Node2")}
                <small>{t("help.workflow.lane1Node2Sub")}</small>
              </div>
            </section>

            <section className="user-help-flow__lane">
              <span className="user-help-flow__badge" aria-hidden="true">2</span>
              <h4>{t("help.workflow.lane2Title")}</h4>
              <p>{t("help.workflow.lane2Body")}</p>
              <DownArrow />
              <div className="user-help-flow__node">
                {t("help.workflow.lane2Node1")}
                <small>{t("help.workflow.lane2Node1Sub")}</small>
              </div>
              <DownArrow />
              <div className="user-help-flow__split">
                <div className="user-help-flow__node">{t("help.workflow.lane2NodeLetter")}</div>
                <div className="user-help-flow__node">
                  {t("help.workflow.lane2NodeCv")}
                  <small>{t("help.workflow.lane2NodeCvSub")}</small>
                </div>
              </div>
              <DownArrow />
              <div className="user-help-flow__node">
                {t("help.workflow.lane2NodeAdopt")}
                <small>{t("help.workflow.lane2NodeAdoptSub")}</small>
              </div>
            </section>

            <section className="user-help-flow__lane">
              <span className="user-help-flow__badge" aria-hidden="true">3</span>
              <h4>{t("help.workflow.lane3Title")}</h4>
              <p>{t("help.workflow.lane3Body")}</p>
              <DownArrow />
              <div className="user-help-flow__node">
                {t("help.workflow.lane3Node1")}
                <small>{t("help.workflow.lane3Node1Sub")}</small>
              </div>
              <DownArrow />
              <div className="user-help-flow__node">
                {t("help.workflow.lane3Node2")}
                <small>{t("help.workflow.lane3Node2Sub")}</small>
              </div>
            </section>
          </div>

          <DownArrow />
          <p className="user-help-flow__lead">{t("help.workflow.saveLead")}</p>
          <div className="user-help-flow__join">
            {t("help.workflow.join")}
            <span>{t("help.workflow.joinSub")}</span>
          </div>
          <DownArrow />
          <div className="user-help-flow__savepath">
            {WORKFLOW_SAVE_STEPS.map((step) => (
              <div key={step.title} className="user-help-flow__node">
                {t(step.title)}
                <small>{t(step.sub)}</small>
              </div>
            ))}
          </div>
          <DownArrow />
          <div className="user-help-flow__end">
            {t("help.workflow.end")}
            <small>{t("help.workflow.endSub")}</small>
          </div>
        </div>

        <p className="user-help-important">
          <strong>{t("help.workflow.importantStrong")}</strong> {t("help.workflow.important")}
        </p>
      </section>

      <h3 className="user-help-section-title">{t("help.workflow.howHeading")}</h3>
      <div className="user-help-how">
        {WORKFLOW_HOW.map((item) => (
          <article key={item.title}>
            <h4>{t(item.title)}</h4>
            <p>{t(item.body)}</p>
          </article>
        ))}
      </div>

      <h3 className="user-help-section-title">{t("help.workflow.faqTitle")}</h3>
      <div className="user-help-faq">
        {WORKFLOW_FAQS.map((index) => (
          <details key={index}>
            <summary>{t(`help.workflow.faq${index}.q`)}</summary>
            <p>{t(`help.workflow.faq${index}.a`)}</p>
          </details>
        ))}
      </div>

      <p className="user-help-footer">{t("help.workflow.footer")}</p>
    </div>
  );
}

export default function UserHelpDialog({ variant, onClose, returnFocusRef }: Props) {
  const { t } = useLang();
  const titleKey = variant === "general" ? "help.general.title" : "help.workflow.title";
  const introKey = variant === "general" ? "help.general.intro" : "help.workflow.intro";
  const titleId = `user-help-${variant}-title`;
  const introId = `user-help-${variant}-intro`;

  return (
    <HelpDialogFrame
      title={t(titleKey)}
      intro={t(introKey)}
      titleId={titleId}
      introId={introId}
      closeLabel={t("help.close")}
      onClose={onClose}
      backdropClassName="user-help-backdrop"
      dialogClassName="user-help-dialog"
      closeButtonClassName="user-help-dialog__close"
      returnFocusRef={returnFocusRef}
    >
      {variant === "general" ? <GeneralHelpContent /> : <WorkflowHelpContent />}
    </HelpDialogFrame>
  );
}

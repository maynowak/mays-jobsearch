import { HttpError } from "./_lib/filter.mjs";
import {
  formulateCVText,
  validateRecommendationSafety,
} from "./_lib/ats.mjs";
import { analyzeAts } from "./_lib/analysis/service.mjs";
import cvParseHandler from "./_lib/analysis/handlers/cvParse.mjs";
import atsRequirementsHandler from "./_lib/analysis/handlers/atsRequirements.mjs";
import atsAnalyzeHandler from "./_lib/analysis/handlers/atsAnalyze.mjs";
import analysisMatchHandler from "./_lib/analysis/handlers/match.mjs";
import { getConfig } from "./_lib/config.mjs";
import { getOpenRouterModel, getEdenaiModel } from "./_lib/model.mjs";

const MAX_ATS_BODY_BYTES = 64 * 1024;
const MAX_AI_FORMULATIONS = 5;

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    let settled = false;
    const fail = (error) => {
      if (settled) return;
      settled = true;
      data = "";
      reject(error);
      // Stop consuming/parsing the rest of an oversized request. The caller
      // already has the 413 response; no provider or JSON work follows.
      req.pause?.();
    };
    req.on("data", (chunk) => {
      if (settled) return;
      data += chunk;
      if (Buffer.byteLength(data, "utf8") > MAX_ATS_BODY_BYTES) {
        fail(new HttpError(413, "The request body is too large.", "payload_too_large"));
      }
    });
    req.on("end", () => {
      if (settled) return;
      settled = true;
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch {
        reject(new HttpError(400, "The request body wasn't valid JSON.", "bad_request"));
      }
    });
    req.on("error", () => fail(new HttpError(400, "Couldn't read the request.", "bad_request")));
  });
}

function validateRequest(body) {
  if (!body || typeof body !== "object") {
    return { valid: false, error: "Request body must be an object", code: "bad_request" };
  }
  
  if (!body.job || typeof body.job !== "object") {
    return { valid: false, error: "Job must be an object", code: "bad_request" };
  }
  
  return { valid: true };
}

function unquote(skill) {
  return String(skill ?? "").trim().replace(/^"(.*)"$/s, "$1").trim();
}

function parseSkills(skills) {
  if (typeof skills === "string") {
    return skills.split(",").map(s => unquote(s)).filter(s => s);
  }
  if (Array.isArray(skills)) {
    return skills.map(s => unquote(s)).filter(s => s);
  }
  return [];
}

function getProviderInfo() {
  const cfg = getConfig();
  const openRouterEnabled = cfg.openRouterEnabled;
  const edenaiEnabled = cfg.edenaiEnabled;
  
  if (openRouterEnabled) {
    return {
      provider: "OpenRouter",
      privacyStatus: "VERIFIED",
      privacyPolicy: "https://openrouter.ai/privacy (Last Updated: August 31, 2026)",
    };
  }
  
  if (edenaiEnabled) {
    return {
      provider: "EdenAI",
      privacyStatus: "UNKNOWN",
      privacyPolicy: "Privacy policy to be investigated",
    };
  }
  
  return {
    provider: "unavailable",
    privacyStatus: "NO_PROVIDER_CONFIGURED",
    privacyPolicy: "No AI provider available"
  };
}

function getModelInfo(provider) {
  if (provider === "OpenRouter") {
    return { model: getOpenRouterModel() };
  }
  
  if (provider === "EdenAI") {
    return { model: getEdenaiModel() };
  }
  
  return { model: null };
}

async function legacyAtsHandler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") {
    return res.status(405).json({ error: "This endpoint accepts POST requests only.", code: "method" });
  }

  try {
    const body = req.body || (await readBody(req));
    if (Buffer.byteLength(JSON.stringify(body), "utf8") > MAX_ATS_BODY_BYTES) {
      return res.status(413).json({ error: "The request body is too large.", code: "payload_too_large" });
    }
    
    // Validate request
    const validation = validateRequest(body);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error, code: validation.code });
    }
    
    const { job, profile } = body;
    const aiOptions = body.ai || {};
    const aiEnabled = aiOptions.enabled === true;
    const consentGiven = aiOptions.consent === true;
    // BROWSER-BUG-22: optionales Modell für die KI-Formulierung.
    // Ohne Angabe bleibt das bisherige Server-Default-Verhalten unverändert.
    const requestedModel =
      typeof aiOptions.model === "string" && aiOptions.model.trim()
        ? aiOptions.model.trim()
        : undefined;
    const outputLanguage =
      aiOptions.language === "de" || aiOptions.language === "en"
        ? aiOptions.language
        : undefined;

    // Parse skills properly
    const cvSkills = parseSkills(profile?.skills);
    
    // Step 1: Deterministic ATS Analysis (always executed) through the shared
    // core service. The legacy response below remains unchanged for the UI.
    const { analysis, recommendations } = analyzeAts(job, profile || {});
    
    const response = {
      analysis: {
        score: analysis.scores.overall,
        keywordCoverage: { overall: analysis.scores.keywordMatch },
        requirementCoverage: analysis.scores.requirementMatch,
        profileEvidenceCoverage: analysis.scores.profileEvidence,
        roleMatch: analysis.scores.roleMatch,
        analysisStatus: analysis.analysisStatus,
        basis: analysis.basis,
        metadata: analysis.metadata,
        criticalGaps: analysis.criticalGaps,
        requirements: analysis.requirements.map(r => ({
          id: r.id,
          text: r.text,
          category: r.category,
          importance: r.importance,
          source: r.source,
        })),
        matches: analysis.matches.map(m => ({
          requirementId: m.requirementId,
          status: m.status,
          confidence: m.confidence,
        })),
      },
      recommendations: recommendations.map(r => ({
        requirementId: r.requirementId,
        changeType: r.changeType,
        priority: r.priority,
        proposedChange: r.proposedChange,
        rationale: r.rationale,
        evidence: r.relatedCVEvidence,
      })),
      ai: {
        requested: aiEnabled,
        executed: false,
        consentRequired: true,
        consentGiven,
        provider: null,
        model: null,
        externalProcessing: false,
        dataMinimized: false,
        privacyStatus: null,
        dataCategories: [],
        privacyPolicy: null,
        formulations: [],
      },
    };
    
    // Step 2: AI Processing (only if enabled and consent given)
    if (aiEnabled && consentGiven) {
      const providerInfo = getProviderInfo();
      const modelInfo = getModelInfo(providerInfo.provider);
      
      response.ai = {
        requested: true,
        executed: false,
        consentRequired: true,
        consentGiven,
        provider: providerInfo.provider,
        model: requestedModel ?? modelInfo.model,
        externalProcessing: providerInfo.provider !== "unavailable",
        dataMinimized: true,
        language: outputLanguage ?? null,
        privacyStatus: providerInfo.privacyStatus,
        dataCategories: providerInfo.provider !== "unavailable" 
          ? ["job requirement", "matched keyword", "change type"] 
          : [],
        privacyPolicy: providerInfo.privacyPolicy,
        formulations: [],
      };
      
      // Validate safety and get formulations
      const formulations = await Promise.allSettled(
        recommendations.slice(0, MAX_AI_FORMULATIONS).map(async (rec) => {
          // Check safety first
          const safety = validateRecommendationSafety(rec, cvSkills);
          
          if (!safety.safe) {
            return {
              recommendationId: rec.requirementId,
              changeType: rec.changeType,
              safetyStatus: "DO_NOT_GENERATE",
              safetyReason: safety.reason,
            };
          }
          
          // Generate formulation (BUG-22: ausgewähltes Modell durchreichen)
          return await formulateCVText(rec, cvSkills, {
            ...(requestedModel ? { model: requestedModel } : {}),
            ...(outputLanguage ? { language: outputLanguage } : {}),
          });
        })
      );
      
      // Separate fulfilled and rejected
      const successfulFormulations = [];
      
      for (let i = 0; i < formulations.length; i++) {
        const form = formulations[i];
        if (form.status === "fulfilled") {
          successfulFormulations.push(form.value);
        }
      }
      
      response.ai.formulations = successfulFormulations;
      response.ai.executed = successfulFormulations.length > 0;
    } else if (aiEnabled && !consentGiven) {
      // AI requested but no consent - provide provider info for UI notice
      const providerInfo = getProviderInfo();
      
      response.ai = {
        requested: true,
        executed: false,
        consentRequired: true,
        consentGiven: false,
        provider: providerInfo.provider,
        model: providerInfo.provider !== "unavailable" ? "default" : null,
        externalProcessing: providerInfo.provider !== "unavailable",
        dataMinimized: true,
        language: outputLanguage ?? null,
        privacyStatus: providerInfo.privacyStatus,
        dataCategories: providerInfo.provider !== "unavailable" 
          ? ["job requirement", "matched keyword", "change type"] 
          : [],
        privacyPolicy: providerInfo.privacyPolicy,
        formulations: [],
      };
    }
    
    return res.status(200).json(response);
    
  } catch (err) {
    if (err instanceof HttpError) {
      return res.status(err.status).json({ error: err.message, code: err.code });
    }
    console.error("[/api/ats-analysis] unexpected:", err);
    return res.status(500).json({
      error: "Something went wrong on our end. Please try again in a moment.",
      code: "internal",
    });
  }
}

const ANALYSIS_ROUTES = {
  "cv-parse": cvParseHandler,
  "ats-requirements": atsRequirementsHandler,
  "ats-analyze": atsAnalyzeHandler,
  match: analysisMatchHandler,
};

function analysisRoute(req) {
  const queryValue = req?.query?.__analysis;
  const routed = Array.isArray(queryValue) ? queryValue[0] : queryValue;
  if (routed && ANALYSIS_ROUTES[routed]) return routed;

  // Defensive fallback for local integrations that call the rewritten URL
  // directly without the Vercel query rewrite.
  try {
    const path = new URL(req?.url ?? "/", "http://localhost").pathname;
    if (path === "/api/analysis/v1/cv/parse") return "cv-parse";
    if (path === "/api/analysis/v1/ats/requirements") return "ats-requirements";
    if (path === "/api/analysis/v1/ats/analyze") return "ats-analyze";
    if (path === "/api/analysis/v1/match") return "match";
  } catch {
    // Keep the legacy route for malformed local URLs.
  }
  return null;
}

export default async function handler(req, res) {
  const route = analysisRoute(req);
  if (route) return ANALYSIS_ROUTES[route](req, res);
  return legacyAtsHandler(req, res);
}

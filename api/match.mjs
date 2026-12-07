import { HttpError } from "./_lib/filter.mjs";
import { matchJobs } from "./_lib/analysis/service.mjs";
import { enrichArbeitsagenturDetails } from "./_lib/detailEnrich.mjs";
import { SESSION_COOKIE, clearSessionCookieHeader, readCookie } from "./_lib/identity.mjs";
import { deriveIpScope, resolveTrustedClientIp } from "./_lib/ip.mjs";

const MAX_MATCH_BODY_BYTES = 1024 * 1024;
const MAX_MATCH_JOBS = 250;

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
      if (Buffer.byteLength(data, "utf8") > MAX_MATCH_BODY_BYTES) {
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

async function enrichMatchedBAJobs(matches, identity) {
  const slugs = [...new Set(
    matches
      .map((m) => m.job)
      .filter((job) => job && (job.source || []).includes("arbeitsagentur") && !job.description)
      .map((job) => job.slug)
      .filter((slug) => typeof slug === "string" && slug.startsWith("aa-"))
  )];

  if (!slugs.length) return matches;

  try {
    const result = await enrichArbeitsagenturDetails(slugs, identity);
    if (result.error || !result.jobs) return matches;

    for (const m of matches) {
      const enriched = m.job ? result.jobs[m.job.slug] : null;
      if (m.job && enriched) {
        m.job.description = enriched.description;
        m.job.descriptionPlain = enriched.descriptionPlain;
        m.job.language = enriched.language;
      }
    }
  } catch {
    // Detail enrichment is best-effort; the match itself must not fail.
  }
  return matches;
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") {
    return res.status(405).json({ error: "This endpoint accepts POST requests only.", code: "method" });
  }
  if (readCookie(req, SESSION_COOKIE)) {
    res.setHeader("Set-Cookie", clearSessionCookieHeader());
  }

  try {
    const attempt = Number.parseInt(req.headers["x-mj-attempt"] ?? "", 10) || 0;
    const body = req.body || (await readBody(req));
    if (Buffer.byteLength(JSON.stringify(body), "utf8") > MAX_MATCH_BODY_BYTES) {
      return res.status(413).json({ error: "The request body is too large.", code: "payload_too_large" });
    }
    const targetRoles = Array.isArray(body.targetRoles)
      ? body.targetRoles.map((role) => String(role ?? "").trim()).filter(Boolean)
      : [];
    const profile = {
      skills: String(body.skills || "").trim(),
      targetRole: String(body.targetRole || targetRoles[0] || "").trim(),
      city: String(body.city || "").trim(),
    };

    if (!Array.isArray(body.jobs) || body.jobs.length === 0) {
      return res.status(400).json({
        error: "This endpoint requires the job list. Run a search first to get jobs.",
        code: "bad_request",
      });
    }
    if (body.jobs.length > MAX_MATCH_JOBS) {
      return res.status(400).json({
        error: "Too many jobs were sent for one matching request.",
        code: "too_many_jobs",
      });
    }
    const jobs = body.jobs;

    const result = await matchJobs(profile, jobs, { model: body.model, attempt, language: body.language });

    // Model A exception: Arbeitsagentur detail enrichment remains available,
    // cookie-free. TheirStack/JobsPipe stay blocked in the source policy.
    const trustedIp = resolveTrustedClientIp(req);
    const ipScope = trustedIp.status === "trusted-ip" ? deriveIpScope(trustedIp.group) : null;
    await enrichMatchedBAJobs(result.matches, { ipScope });

    return res.status(200).json({
      matches: result.matches,
      meta: result.meta,
    });
  } catch (err) {
    if (err instanceof HttpError) {
      return res.status(err.status).json({ error: err.message, code: err.code });
    }
    console.error("[/api/match] unexpected:", err);
    return res.status(500).json({
      error: "Something went wrong on our end. Please try again in a moment.",
      code: "internal",
    });
  }
}
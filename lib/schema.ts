import { z } from 'zod';

/**
 * The organization profile a nonprofit staffer fills in once. It is persisted
 * in the browser via localStorage and reused across grant drafts.
 */
export const OrgProfileSchema = z.object({
  orgName: z.string().default(''),
  mission: z.string().default(''),
  annualBudget: z.string().default(''),
  focusAreas: z.string().default(''),
  location: z.string().default(''),
});

export type OrgProfile = z.infer<typeof OrgProfileSchema>;

export const EMPTY_ORG_PROFILE: OrgProfile = {
  orgName: '',
  mission: '',
  annualBudget: '',
  focusAreas: '',
  location: '',
};

/** Key used in browser localStorage. */
export const ORG_PROFILE_STORAGE_KEY = 'grant-assistant:org-profile';

/**
 * Serialize an org profile into the string shape stored in localStorage.
 * Unknown/missing fields are normalized through the schema so the stored
 * value always has a stable, predictable shape.
 */
export function serializeOrgProfile(profile: OrgProfile): string {
  const normalized = OrgProfileSchema.parse(profile);
  return JSON.stringify(normalized);
}

/**
 * Parse a localStorage string back into an org profile. Returns a fully
 * populated profile even if the stored value is missing fields or malformed,
 * so callers never have to null-check individual fields.
 */
export function deserializeOrgProfile(raw: string | null | undefined): OrgProfile {
  if (!raw) return { ...EMPTY_ORG_PROFILE };
  try {
    const parsed = JSON.parse(raw);
    const result = OrgProfileSchema.safeParse(parsed);
    if (result.success) return result.data;
    return { ...EMPTY_ORG_PROFILE };
  } catch {
    return { ...EMPTY_ORG_PROFILE };
  }
}

/**
 * The structured JSON we ask Claude to return. Validated with Zod so a
 * malformed model response can be detected and handled gracefully.
 */
export const EligibilityFlagSchema = z.object({
  concern: z.string(),
  reason: z.string(),
});

export const ChecklistItemSchema = z.object({
  item: z.string(),
  note: z.string().default(''),
});

export const GrantResponseSchema = z.object({
  narrative: z.string(),
  eligibilityFlags: z.array(EligibilityFlagSchema),
  requiredAttachments: z.array(ChecklistItemSchema),
});

export type EligibilityFlag = z.infer<typeof EligibilityFlagSchema>;
export type ChecklistItem = z.infer<typeof ChecklistItemSchema>;
export type GrantResponse = z.infer<typeof GrantResponseSchema>;

/**
 * Attempt to parse and validate a raw model text response as our structured
 * shape. Handles models that wrap JSON in prose or ```json fences. Returns
 * null on any failure so the caller can fall back gracefully.
 */
export function parseGrantResponse(rawText: string): GrantResponse | null {
  const jsonText = extractJson(rawText);
  if (!jsonText) return null;
  try {
    const parsed = JSON.parse(jsonText);
    const result = GrantResponseSchema.safeParse(parsed);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

/**
 * Pull the most likely JSON object out of a text blob. Strips markdown code
 * fences and, failing that, grabs the outermost { ... } span.
 */
export function extractJson(text: string): string | null {
  if (!text) return null;
  const trimmed = text.trim();

  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) return fenceMatch[1].trim();

  const first = trimmed.indexOf('{');
  const last = trimmed.lastIndexOf('}');
  if (first !== -1 && last !== -1 && last > first) {
    return trimmed.slice(first, last + 1);
  }
  return null;
}

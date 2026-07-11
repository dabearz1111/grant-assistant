import { describe, it, expect } from 'vitest';
import {
  serializeOrgProfile,
  deserializeOrgProfile,
  parseGrantResponse,
  GrantResponseSchema,
  EMPTY_ORG_PROFILE,
  type OrgProfile,
} from './schema';

describe('org profile serialize/deserialize', () => {
  const profile: OrgProfile = {
    orgName: 'Riverside Youth Collective',
    mission: 'STEM mentorship for underserved middle-schoolers',
    annualBudget: '$220,000',
    focusAreas: 'education, youth development',
    location: 'Eastside district, Springfield',
  };

  it('round-trips a full profile through the localStorage shape', () => {
    const raw = serializeOrgProfile(profile);
    expect(typeof raw).toBe('string');
    const back = deserializeOrgProfile(raw);
    expect(back).toEqual(profile);
  });

  it('returns an empty profile for null/undefined input', () => {
    expect(deserializeOrgProfile(null)).toEqual(EMPTY_ORG_PROFILE);
    expect(deserializeOrgProfile(undefined)).toEqual(EMPTY_ORG_PROFILE);
  });

  it('falls back to an empty profile on malformed JSON', () => {
    expect(deserializeOrgProfile('{not valid json')).toEqual(EMPTY_ORG_PROFILE);
  });

  it('fills in missing fields from a partial stored value', () => {
    const partial = JSON.stringify({ orgName: 'Just A Name' });
    const back = deserializeOrgProfile(partial);
    expect(back.orgName).toBe('Just A Name');
    expect(back.mission).toBe('');
    expect(back.location).toBe('');
  });
});

describe('GrantResponse Zod validation', () => {
  const valid = {
    narrative: 'A tailored draft narrative.',
    eligibilityFlags: [{ concern: 'Geography', reason: 'May be out of area.' }],
    requiredAttachments: [{ item: '501(c)(3) letter', note: 'proof of status' }],
  };

  it('accepts a well-formed response', () => {
    const result = GrantResponseSchema.safeParse(valid);
    expect(result.success).toBe(true);
  });

  it('defaults an omitted checklist note to empty string', () => {
    const result = GrantResponseSchema.safeParse({
      ...valid,
      requiredAttachments: [{ item: 'Budget' }],
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.requiredAttachments[0].note).toBe('');
    }
  });

  it('rejects a response missing the narrative', () => {
    const { narrative, ...rest } = valid;
    const result = GrantResponseSchema.safeParse(rest);
    expect(result.success).toBe(false);
  });

  it('rejects an eligibility flag with the wrong shape', () => {
    const result = GrantResponseSchema.safeParse({
      ...valid,
      eligibilityFlags: [{ concern: 'Missing reason' }],
    });
    expect(result.success).toBe(false);
  });
});

describe('parseGrantResponse', () => {
  const valid = {
    narrative: 'Draft.',
    eligibilityFlags: [],
    requiredAttachments: [],
  };

  it('parses raw JSON', () => {
    expect(parseGrantResponse(JSON.stringify(valid))).toEqual(valid);
  });

  it('parses JSON wrapped in a markdown code fence', () => {
    const fenced = '```json\n' + JSON.stringify(valid) + '\n```';
    expect(parseGrantResponse(fenced)).toEqual(valid);
  });

  it('parses JSON with surrounding prose', () => {
    const wrapped = 'Here is your result:\n' + JSON.stringify(valid) + '\nHope that helps!';
    expect(parseGrantResponse(wrapped)).toEqual(valid);
  });

  it('returns null on unparseable text', () => {
    expect(parseGrantResponse('no json here at all')).toBeNull();
  });
});

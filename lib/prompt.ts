import type { OrgProfile, GrantResponse } from './schema';

/**
 * Build the prompt sent to Claude. It embeds the org profile and RFP text and
 * asks for a strict JSON object matching our Zod schema.
 */
export function buildPrompt(profile: OrgProfile, rfpText: string): string {
  return `You are a grant-writing assistant for a small nonprofit. Using the ORG PROFILE and the GRANT RFP below, produce a JSON object.

The JSON object MUST have exactly these keys:
- "narrative": a string. A tailored FIRST-DRAFT grant narrative (roughly 3-5 paragraphs) that draws specifically on the org profile and responds to the RFP. Write it as usable prose the staffer can edit.
- "eligibilityFlags": an array of objects, each { "concern": string, "reason": string }. List places the org may NOT fit the RFP (geography, budget size, focus area, org type, deadlines, anything you cannot verify). Each reason should be one short sentence. If you cannot confirm eligibility from the profile, flag it rather than assuming it fits. Return an empty array only if there are genuinely no concerns.
- "requiredAttachments": an array of objects, each { "item": string, "note": string }. Parse the RFP for required attachments/documents (e.g. 501(c)(3) determination letter, project budget, board list, financial statements). "note" is a short clarification or empty string.

Rules:
- Respond with ONLY the JSON object. No markdown, no code fences, no commentary before or after.
- Be honest. This is a first draft, not a submission. Flag anything uncertain.

ORG PROFILE:
Name: ${profile.orgName || '(not provided)'}
Mission: ${profile.mission || '(not provided)'}
Annual budget: ${profile.annualBudget || '(not provided)'}
Focus areas: ${profile.focusAreas || '(not provided)'}
Location: ${profile.location || '(not provided)'}

GRANT RFP:
${rfpText}`;
}

/**
 * A realistic, clearly-labeled sample response returned when no API key is
 * configured, so a reviewer can see the app work end-to-end with zero setup.
 */
export function demoResponse(): GrantResponse {
  return {
    narrative:
      "Riverside Youth Collective respectfully submits this request to the Meridian Community Foundation in support of our after-school STEM mentorship program serving low-income middle-schoolers in the Eastside district. For eight years our organization has worked at the intersection of education equity and youth development, and this proposal aligns directly with the Foundation's stated priority of expanding hands-on learning opportunities for underserved students.\n\nThe need in our community is urgent. Fewer than one in five students at the three middle schools we serve has access to structured STEM enrichment outside the classroom, and standardized proficiency scores in math trail the state average by double digits. Our program pairs each student with a trained volunteer mentor for weekly project-based sessions in coding, robotics, and applied science, culminating in a community showcase that builds confidence alongside competence.\n\nWith the Foundation's support, we will expand from 60 to 140 students over the next twelve months, add two part-time program coordinators, and deepen our partnerships with local employers who host site visits. We project that 85% of participants will report increased interest in STEM subjects and that program retention will exceed 90%, consistent with our results to date.\n\nWe are requesting $45,000 over one year. These funds will directly underwrite mentor training, program materials, and coordinator stipends. Our organization brings matching in-kind support in the form of donated facility space and an established base of returning volunteers.\n\nWe welcome the opportunity to partner with the Meridian Community Foundation and would be glad to provide any additional information the review committee requires.",
    eligibilityFlags: [
      {
        concern: 'Geographic service area',
        reason:
          "The RFP restricts funding to organizations serving the tri-county region; confirm your Eastside district falls within the funder's defined boundaries.",
      },
      {
        concern: 'Organizational budget ceiling',
        reason:
          'Some funders cap eligibility at a maximum annual operating budget; verify your budget does not exceed the stated limit.',
      },
      {
        concern: 'Focus-area alignment',
        reason:
          'The RFP emphasizes early-childhood outcomes in places, while your program serves middle-schoolers; confirm the age range is eligible.',
      },
      {
        concern: 'Matching-funds requirement',
        reason:
          'A cash (not in-kind) match may be required; verify whether your in-kind support satisfies the funder’s match rules.',
      },
    ],
    requiredAttachments: [
      { item: 'IRS 501(c)(3) determination letter', note: 'Proof of tax-exempt status.' },
      { item: 'Detailed project budget', note: 'Line-item budget for the grant period.' },
      { item: 'List of board of directors', note: 'With affiliations.' },
      { item: 'Most recent audited financial statements', note: 'Or Form 990 if audit unavailable.' },
      { item: 'Letters of support', note: 'From community partners named in the proposal.' },
    ],
  };
}

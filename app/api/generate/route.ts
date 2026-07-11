import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { OrgProfileSchema, parseGrantResponse } from '@/lib/schema';
import { buildPrompt, demoResponse } from '@/lib/prompt';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsedBody = OrgProfileSchema.safeParse(
    (body as { profile?: unknown })?.profile ?? {},
  );
  const rfpText =
    typeof (body as { rfpText?: unknown })?.rfpText === 'string'
      ? ((body as { rfpText: string }).rfpText)
      : '';

  if (!parsedBody.success) {
    return NextResponse.json({ error: 'Invalid org profile.' }, { status: 400 });
  }
  if (!rfpText.trim()) {
    return NextResponse.json({ error: 'Please paste the grant RFP text.' }, { status: 400 });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;

  // DEMO MODE: no key configured -> return a clearly-labeled sample so the app
  // works end-to-end with zero setup.
  if (!apiKey) {
    return NextResponse.json({ demo: true, result: demoResponse() });
  }

  try {
    const client = new Anthropic({ apiKey });
    const msg = await client.messages.create({
      model: 'claude-sonnet-5',
      max_tokens: 2500,
      messages: [{ role: 'user', content: buildPrompt(parsedBody.data, rfpText) }],
    });

    const text = msg.content
      .filter((b): b is Anthropic.TextBlock => b.type === 'text')
      .map((b) => b.text)
      .join('');

    const result = parseGrantResponse(text);
    if (!result) {
      return NextResponse.json(
        {
          error:
            'The model returned a response we could not parse as structured output. Please try again.',
        },
        { status: 502 },
      );
    }

    return NextResponse.json({ demo: false, result });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error calling the model.';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

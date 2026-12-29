import { createEventWebhookReceiver } from '@frontmcp/sdk';

import { isHarbor } from '@/harbor/access';
import { openHarbor } from '@/harbor/harbor';
import { letterSecretOf } from '@/harbor/page-app';

const SHOWN_HEADERS = ['content-type', 'webhook-id', 'webhook-timestamp', 'webhook-signature', 'x-mcp-subscription-id'];

/** The page's inbox. A letter with a wrong seal, a changed body or an old date gets 401, and nobody sees it. */
export async function POST(request: Request, { params }: { params: Promise<{ harbor: string }> }) {
  const { harbor: id } = await params;
  const harbor = isHarbor(id) ? openHarbor(id) : undefined;
  if (!harbor) return Response.json({ message: 'There is no inbox here.' }, { status: 404 });

  const rawBody = await request.text();
  const headers = Object.fromEntries(SHOWN_HEADERS.map((name) => [name, request.headers.get(name) ?? undefined]));
  const receiver = createEventWebhookReceiver({
    secrets: [letterSecretOf(id)],
    async onEvent({ name, data, timestamp }, { webhookId }) {
      await harbor.keepLetter({
        id: webhookId,
        event: name,
        data: data as Record<string, unknown>,
        happenedAt: Date.parse(timestamp),
        receivedAt: Date.now(),
        headers: headers as Record<string, string>,
        body: rawBody,
      });
    },
  });
  const { status, body } = await receiver.handle({ headers, rawBody });
  return Response.json(body ?? {}, { status });
}

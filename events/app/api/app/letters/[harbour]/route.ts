import { createEventWebhookReceiver } from '@frontmcp/sdk';

import { isHarbour } from '@/harbour/access';
import { openHarbour } from '@/harbour/harbour';
import { letterSecretOf } from '@/harbour/page-app';

const SHOWN_HEADERS = ['content-type', 'webhook-id', 'webhook-timestamp', 'webhook-signature', 'x-mcp-subscription-id'];

/** The page's inbox. A letter with a wrong seal, a changed body or an old date gets 401, and nobody sees it. */
export async function POST(request: Request, { params }: { params: Promise<{ harbour: string }> }) {
  const { harbour: id } = await params;
  const harbour = isHarbour(id) ? openHarbour(id) : undefined;
  if (!harbour) return Response.json({ message: 'There is no inbox here.' }, { status: 404 });

  const rawBody = await request.text();
  const headers = Object.fromEntries(SHOWN_HEADERS.map((name) => [name, request.headers.get(name) ?? undefined]));
  const receiver = createEventWebhookReceiver({
    secrets: [letterSecretOf(id)],
    async onEvent({ name, data, timestamp }, { webhookId }) {
      await harbour.keepLetter({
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

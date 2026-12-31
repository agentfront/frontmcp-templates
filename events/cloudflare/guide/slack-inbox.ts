import { createEventWebhookReceiver } from '@frontmcp/sdk';

const receiver = createEventWebhookReceiver({
  // What this app sent as delivery.secret when it subscribed
  secrets: [process.env.INBOX_SECRET!],
  async onEvent({ name, data }) {
    const text = `${name}: ${JSON.stringify(data)}`;
    const response = await fetch(process.env.SLACK_WEBHOOK_URL!, { method: 'POST', body: JSON.stringify({ text }) });
    // An error here answers 500, so the server sends the letter again later
    if (!response.ok) throw new Error(`Slack answered ${response.status}`);
  },
});

/** An address that takes letters from any MCP server, checks the seal, and writes to a Slack channel. */
export async function POST(request: Request) {
  // The seal is over the text as it came, so never parse it first
  const { status, body } = await receiver.handle({ headers: request.headers, rawBody: await request.text() });
  return Response.json(body ?? {}, { status });
}

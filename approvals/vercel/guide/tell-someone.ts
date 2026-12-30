import type { RefundRequest } from '@/desk/rules';
import { formatEuros } from '@/mcp/money';

/** Writes to a Slack channel that a refund waits. An e-mail works the same way. */
export async function tellSomeone({ id, ticketId, cents }: RefundRequest) {
  const page = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}/approvals/${id}`;
  const text = `An AI asks to refund ${formatEuros(cents)} for ${ticketId}. Yes or no? ${page}`;
  try {
    await fetch(process.env.SLACK_WEBHOOK_URL!, { method: 'POST', body: JSON.stringify({ text }) });
  } catch (error) {
    // The request waits on the desk anyway, so a lost message is no reason to fail
    console.error('nobody was told about', id, error);
  }
}

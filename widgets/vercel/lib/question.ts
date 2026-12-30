import type { TextUIPart } from 'ai';

const FROM_THE_MAP = 'Seat map: ';

/** A question, and before it what the widget told the model. An AI app does the same with its next message. */
export function withModelContext(question: string, context?: string): TextUIPart[] {
  const asked: TextUIPart = { type: 'text', text: question };
  return context ? [{ type: 'text', text: FROM_THE_MAP + context }, asked] : [asked];
}

export const isFromTheMap = ({ text }: TextUIPart) => text.startsWith(FROM_THE_MAP);
export const readFromTheMap = ({ text }: TextUIPart) => text.slice(FROM_THE_MAP.length);

import type { TextUIPart } from 'ai';

const FROM_THE_PICTURE = 'Picture: ';

/** A question, and before it what the widget told the model. An AI app does the same with its next message. */
export function withModelContext(question: string, context?: string): TextUIPart[] {
  const asked: TextUIPart = { type: 'text', text: question };
  return context ? [{ type: 'text', text: FROM_THE_PICTURE + context }, asked] : [asked];
}

export const isFromThePicture = ({ text }: TextUIPart) => text.startsWith(FROM_THE_PICTURE);
export const readFromThePicture = ({ text }: TextUIPart) => text.slice(FROM_THE_PICTURE.length);

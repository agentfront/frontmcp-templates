import { isToolUIPart, type ChatTransport, type UIMessage } from 'ai';

/** The steps of an older bread are over. Without them a long chat stays short, and costs less. */
export function withoutOldSteps(messages: UIMessage[]): UIMessage[] {
  return messages.map((message) => ({ ...message, parts: message.parts.filter((part) => !isToolUIPart(part) && part.type !== 'step-start') })).filter(({ parts }) => parts.length > 0);
}

/** Lets a chat move from the shared assistant to a visitor's own key without losing the conversation. */
export class SwitchableTransport implements ChatTransport<UIMessage> {
  constructor(private current: ChatTransport<UIMessage>) {}

  switchTo(transport: ChatTransport<UIMessage>) {
    this.current = transport;
  }

  sendMessages: ChatTransport<UIMessage>['sendMessages'] = (options) => this.current.sendMessages({ ...options, messages: withoutOldSteps(options.messages) });
  reconnectToStream = async () => null;
}

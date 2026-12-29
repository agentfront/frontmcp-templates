import type { ChatTransport, UIMessage } from 'ai';

/** Lets a chat move from the shared assistant to a visitor's own key without losing the conversation. */
export class SwitchableTransport implements ChatTransport<UIMessage> {
  constructor(private current: ChatTransport<UIMessage>) {}

  switchTo(transport: ChatTransport<UIMessage>) {
    this.current = transport;
  }

  sendMessages: ChatTransport<UIMessage>['sendMessages'] = (options) => this.current.sendMessages(options);
  reconnectToStream = async () => null;
}

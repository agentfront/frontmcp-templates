import type { ChatTransport, UIMessage } from 'ai';

/** Lets a chat start without a key, and change it later without losing the conversation. */
export class SwitchableTransport implements ChatTransport<UIMessage> {
  private current?: ChatTransport<UIMessage>;

  switchTo(transport: ChatTransport<UIMessage>) {
    this.current = transport;
  }

  sendMessages: ChatTransport<UIMessage>['sendMessages'] = async (options) => {
    if (!this.current) throw new Error('The chat needs a key first.');
    return this.current.sendMessages(options);
  };
  reconnectToStream = async () => null;
}

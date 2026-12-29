'use client';

import { Chat as Conversation, useChat } from '@ai-sdk/react';
import { DefaultChatTransport, getToolName, isTextUIPart, isToolUIPart, type UIMessage } from 'ai';
import { useEffect, useRef, useState, type FormEvent } from 'react';

import { MAX_MESSAGE_LENGTH } from '@/lib/chat-messages';
import type { Holder } from '@/lib/house-view';
import { SwitchableTransport } from '@/lib/switchable-transport';
import type { ToolCall } from '@/lib/tool-info';

import { OwnKeyForm, type OwnKey } from './own-key-form';

const QUESTIONS = ['What’s in my mailbox?', 'When is my laundry time on Friday?', 'Is there a letter for apartment 4?'];

type ToolPart = UIMessage['parts'][number] & ToolCall;

/** The calls of a message, all with the name of their tool. */
const callsOf = ({ parts }: UIMessage) => parts.filter(isToolUIPart).map((part) => ({ ...part, toolName: getToolName(part) }) as ToolPart);

/** One conversation for each person. Nobody reads what another one wrote. */
function useConversation(holder: Holder) {
  const [conversations] = useState(() => new Map<Holder, { chat: Conversation<UIMessage>; transport: SwitchableTransport }>());
  if (!conversations.has(holder)) {
    const transport = new SwitchableTransport(new DefaultChatTransport({ api: '/api/chat', headers: { 'X-Ask-As': holder } }));
    conversations.set(holder, { chat: new Conversation({ transport }), transport });
  }
  return conversations.get(holder)!;
}

interface ChatProps {
  holder: Holder;
  sharedChat: boolean;
  onCall: (call: ToolCall) => void;
}

/** A chat with the tools of one person. */
export function Chat({ holder, sharedChat, onCall }: ChatProps) {
  const { chat, transport } = useConversation(holder);
  const [ownKey, setOwnKey] = useState<OwnKey>();
  const [isEnteringKey, setIsEnteringKey] = useState(!sharedChat);
  const { messages, sendMessage, regenerate, stop, status, error } = useChat({ chat });
  const [problem, setProblem] = useState<string>();
  const log = useRef<HTMLDivElement>(null);

  const isBusy = status === 'submitted' || status === 'streaming';
  const latestCall = messages.flatMap(callsOf).at(-1);

  useEffect(() => {
    if (latestCall && latestCall.state !== 'input-streaming') onCall(latestCall);
    // Follows the assistant's newest call as it goes from asked to answered
  }, [latestCall?.toolCallId, latestCall?.state]);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [messages, error]);

  /** Sends a question as this person, on the visitor's own key when there is one. */
  async function send(ask: () => Promise<void>, key = ownKey) {
    setProblem(undefined);
    try {
      if (key) transport.switchTo(await key.connect(holder));
      await ask();
    } catch {
      setProblem('The MCP server did not answer. Try again.');
    }
  }

  function useOwnKey(key: OwnKey) {
    setOwnKey(key);
    setIsEnteringKey(false);
    if (messages.at(-1)?.role === 'user') void send(regenerate, key);
  }

  return (
    <>
      <div ref={log} role="log" aria-label="Conversation" className="max-h-[28rem] min-h-0 flex-1 overflow-y-auto lg:max-h-[calc(100dvh-24rem)]">
        {messages.length === 0 && !isEnteringKey && (
          <>
            <p className="mb-3 text-muted">The chat has the key of this person, and nobody else’s.</p>
            <ul className="grid gap-2">
              {QUESTIONS.map((question) => (
                <li key={question}>
                  <button
                    type="button"
                    className="min-h-11 w-full rounded-lg border border-line px-4 py-2 text-left hover:border-accent hover:text-accent"
                    onClick={() => void send(() => sendMessage({ text: question }))}
                  >
                    {question}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
        <ol className="grid gap-4">
          {messages.map((message) => (
            <Message key={message.id} message={message} onCall={onCall} />
          ))}
        </ol>
        {status === 'submitted' && <p className="mt-4 text-muted">Thinking…</p>}
        {(error || problem) && (
          <p role="alert" className="mt-4 text-danger">
            {problem ?? readError(error!)}
          </p>
        )}
      </div>

      {isEnteringKey ? (
        <OwnKeyForm onReady={useOwnKey} onBack={sharedChat || ownKey ? () => setIsEnteringKey(false) : undefined} />
      ) : (
        <>
          {error && (
            <button type="button" className="button-plain mt-3 self-start" onClick={() => void send(regenerate)}>
              Try again
            </button>
          )}
          <Composer isBusy={isBusy} onSend={(text) => void send(() => sendMessage({ text }))} onStop={stop} />
          <p className="mt-1 flex flex-wrap items-center gap-x-3 text-[15px] text-muted">
            {ownKey ? `On your ${ownKey.providerName} key, straight from this browser.` : 'Free to try, with limits.'}
            <button type="button" className="link min-h-11" onClick={() => setIsEnteringKey(true)}>
              {ownKey ? 'Change key' : 'Use your own key'}
            </button>
          </p>
        </>
      )}
    </>
  );
}

function Message({ message, onCall }: { message: UIMessage; onCall: (call: ToolCall) => void }) {
  const isQuestion = message.role === 'user';
  return (
    <li className={isQuestion ? 'justify-self-end rounded-[18px] rounded-br-sm bg-accent px-4 py-2 text-on-accent' : 'grid gap-2'}>
      <span className="sr-only">{isQuestion ? 'You: ' : 'Assistant: '}</span>
      {message.parts.map((part, index) => {
        if (isTextUIPart(part)) {
          return (
            <p key={index} className="break-words whitespace-pre-wrap">
              {part.text}
            </p>
          );
        }
        if (!isToolUIPart(part)) return null;
        return (
          <button
            key={part.toolCallId}
            type="button"
            className="min-h-11 justify-self-start rounded-lg bg-accent-soft px-3 font-mono text-sm font-semibold text-accent hover:underline"
            onClick={() => onCall({ ...part, toolName: getToolName(part) } as ToolPart)}
          >
            <span className="sr-only">Show the answer of </span>
            {getToolName(part)}
          </button>
        );
      })}
    </li>
  );
}

function Composer({ isBusy, onSend, onStop }: { isBusy: boolean; onSend: (text: string) => void; onStop: () => void }) {
  const [text, setText] = useState('');

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isBusy || !text.trim()) return;
    onSend(text.trim());
    setText('');
  }

  return (
    <form className="mt-4 flex gap-2" onSubmit={submit}>
      <label className="sr-only" htmlFor="question">
        Your question
      </label>
      <input
        id="question"
        className="control"
        placeholder="Ask about your home…"
        autoComplete="off"
        maxLength={MAX_MESSAGE_LENGTH}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      {isBusy ? (
        <button key="stop" type="button" className="button-plain" onClick={onStop}>
          Stop
        </button>
      ) : (
        <button key="ask" type="submit" className="button-primary">
          Ask
        </button>
      )}
    </form>
  );
}

function readError(error: Error): string {
  try {
    return (JSON.parse(error.message) as { message: string }).message;
  } catch {
    return error.message || 'The assistant could not answer.';
  }
}

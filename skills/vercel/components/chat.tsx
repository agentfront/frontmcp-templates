'use client';

import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport, getToolName, isTextUIPart, isToolUIPart, type UIMessage } from 'ai';
import { useEffect, useRef, useState, type FormEvent } from 'react';

import { MAX_MESSAGE_LENGTH } from '@/lib/chat-messages';
import { SwitchableTransport } from '@/lib/switchable-transport';
import type { ToolCall } from '@/lib/tool-info';

import { OwnKeyForm, type OwnKey } from './own-key-form';

const QUESTIONS = ['Bake a batch of croissants for me, please.', 'Bake croissants for me, please. I like them darker than usual.', 'Bake a rye bread for me, please.'];

type ToolPart = UIMessage['parts'][number] & ToolCall;

interface ChatProps {
  sharedChat: boolean;
  onCall: (call: ToolCall) => void;
}

export function Chat({ sharedChat, onCall }: ChatProps) {
  const [transport] = useState(() => new SwitchableTransport(new DefaultChatTransport({ api: '/api/chat' })));
  const [ownKey, setOwnKey] = useState<OwnKey>();
  const [isEnteringKey, setIsEnteringKey] = useState(!sharedChat);
  const { messages, sendMessage, regenerate, stop, status, error } = useChat({ transport });
  const log = useRef<HTMLDivElement>(null);

  const isBusy = status === 'submitted' || status === 'streaming';
  const latestCall = messages.flatMap((message) => message.parts.filter(isToolUIPart) as ToolPart[]).at(-1);

  useEffect(() => {
    if (latestCall && latestCall.state !== 'input-streaming') onCall(latestCall);
    // Follows the assistant's newest call as it goes from asked to answered
  }, [latestCall?.toolCallId, latestCall?.state]);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [messages, error]);

  const send = (text: string) => void sendMessage({ text });

  function useOwnKey(key: OwnKey) {
    transport.switchTo(key.transport);
    setOwnKey(key);
    setIsEnteringKey(false);
    if (messages.at(-1)?.role === 'user') void regenerate();
  }

  return (
    <>
      <div ref={log} role="log" aria-label="Conversation" className="max-h-[28rem] min-h-0 flex-1 overflow-y-auto lg:max-h-[calc(100dvh-24rem)]">
        {messages.length === 0 && !isEnteringKey && (
          <>
            <p className="mb-3 text-muted">Nobody told the assistant about the recipes. It hears of them from the server, as in any AI app. Try one:</p>
            <ul className="grid gap-2">
              {QUESTIONS.map((question) => (
                <li key={question}>
                  <button
                    type="button"
                    className="min-h-11 w-full rounded-lg border border-line px-4 py-2 text-left hover:border-accent hover:text-accent"
                    onClick={() => send(question)}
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
        {error && (
          <p role="alert" className="mt-4 text-danger">
            {readError(error)}
          </p>
        )}
      </div>

      {isEnteringKey ? (
        <OwnKeyForm onReady={useOwnKey} onBack={sharedChat || ownKey ? () => setIsEnteringKey(false) : undefined} />
      ) : (
        <>
          {error && (
            <button type="button" className="button-plain mt-3 self-start" onClick={() => regenerate()}>
              Try again
            </button>
          )}
          <Composer isBusy={isBusy} onSend={send} onStop={stop} />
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
    <li className={isQuestion ? 'justify-self-end rounded-[18px] rounded-br-sm bg-accent px-4 py-2 text-on-accent' : 'flex flex-wrap gap-1.5'}>
      <span className="sr-only">{isQuestion ? 'You: ' : 'Assistant: '}</span>
      {message.parts.map((part, index) => {
        if (isTextUIPart(part)) {
          return (
            <p key={index} className="w-full break-words whitespace-pre-wrap">
              {part.text}
            </p>
          );
        }
        if (!isToolUIPart(part)) return null;
        return (
          <button
            key={part.toolCallId}
            type="button"
            className="min-h-9 rounded-lg bg-accent-soft px-3 font-mono text-sm font-semibold text-accent hover:underline"
            onClick={() => onCall(part as ToolPart)}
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
        placeholder="Ask the bakery…"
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

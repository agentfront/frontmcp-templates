'use client';

import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport, getToolName, isTextUIPart, isToolUIPart, type UIMessage } from 'ai';
import { useEffect, useRef, useState, type FormEvent } from 'react';

import { MAX_MESSAGE_LENGTH } from '@/lib/chat-messages';
import { isFromThePicture, readFromThePicture, withModelContext } from '@/lib/question';
import { SwitchableTransport } from '@/lib/switchable-transport';
import type { ToolCall } from '@/lib/tool-info';
import type { ModelContext } from '@/lib/widget-host';
import { TELESCOPE_HEADER } from '@/observatory/telescope';

import { OwnKeyForm, type OwnKey } from './own-key-form';

const QUESTIONS = ['Take a picture of the Sombrero Galaxy.', 'How is my picture?', 'What do you see on it?'];

type ToolPart = UIMessage['parts'][number] & ToolCall;

interface ChatProps {
  sharedChat: boolean;
  /** What the newest widget told the model. It goes along with the next question. */
  context?: ModelContext;
  onCall: (call: ToolCall) => void;
}

export function Chat({ sharedChat, context, onCall }: ChatProps) {
  const [transport] = useState(() => new SwitchableTransport(new DefaultChatTransport({ api: '/api/chat', headers: { [TELESCOPE_HEADER]: 'quick' } })));
  const [ownKey, setOwnKey] = useState<OwnKey>();
  const [isEnteringKey, setIsEnteringKey] = useState(!sharedChat);
  const { messages, sendMessage, regenerate, stop, status, error } = useChat({ transport });
  const log = useRef<HTMLDivElement>(null);
  const latestNews = useRef<string>(undefined);

  const isBusy = status === 'submitted' || status === 'streaming';
  const latestCall = messages.flatMap((message) => message.parts.filter(isToolUIPart) as ToolPart[]).at(-1);

  useEffect(() => {
    if (latestCall && latestCall.state !== 'input-streaming') onCall(latestCall);
    // Follows the assistant's newest call as it goes from asked to answered
  }, [latestCall?.toolCallId, latestCall?.state]);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [messages, error]);

  function send(question: string) {
    const isNews = context && context.text !== latestNews.current;
    if (isNews) latestNews.current = context.text;
    void sendMessage({ parts: withModelContext(question, isNews ? context.text : undefined) });
  }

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
            <p className="mb-3 text-muted">The assistant starts the telescope and does not wait. Ask for the picture when you like. Try one:</p>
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
    <li className={isQuestion ? 'justify-self-end rounded-[18px] rounded-br-sm bg-accent px-4 py-2 text-on-accent' : 'grid gap-2'}>
      <span className="sr-only">{isQuestion ? 'You: ' : 'Assistant: '}</span>
      {message.parts.map((part, index) => {
        if (isTextUIPart(part) && isFromThePicture(part)) return <FromThePicture key={index} text={readFromThePicture(part)} />;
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

/** What went along with the question, because something happened on the page in the chat. */
const FromThePicture = ({ text }: { text: string }) => (
  <details className="mb-1.5 rounded-lg bg-surface px-2.5 py-1.5 text-[13px] text-ink">
    <summary className="cursor-pointer font-semibold text-ask">With news from the picture</summary>
    <code className="mt-1 block font-mono break-words">{text}</code>
  </details>
);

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
        placeholder="Ask for a picture…"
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

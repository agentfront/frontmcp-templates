'use client';

import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport, getToolName, isTextUIPart, isToolUIPart, type UIMessage } from 'ai';
import { useEffect, useRef, useState, type FormEvent } from 'react';

import { letter as drawLetter } from '@/art/bird';
import { describeForModel } from '@/lib/assistant';
import { MAX_MESSAGE_LENGTH } from '@/lib/chat-messages';
import type { Letter } from '@/lib/harbour-view';
import { useMyHarbour } from '@/lib/my-harbour';
import { letIn, noteFollowing, signInPage } from '@/lib/page-app';
import { tellArrival, timeToArrive } from '@/lib/say';
import { SwitchableTransport } from '@/lib/switchable-transport';
import type { ToolCall } from '@/lib/tool-info';
import type { ShipName } from '@/mcp/ships';

import { OwnKeyForm, type OwnKey } from './own-key-form';

const QUESTIONS = ['Tell me when the Juniper comes in.', 'Which ships are still outside?', 'What does Old Betty bring?'];

type ToolPart = UIMessage['parts'][number] & ToolCall;

/** The calls of a message, all with the name of their tool. */
const callsOf = ({ parts }: UIMessage) => parts.filter(isToolUIPart).map((part) => ({ ...part, toolName: getToolName(part) }) as ToolPart);
type ChatMessage = UIMessage<{ letter?: Letter }>;

const shared = new DefaultChatTransport({
  api: '/api/chat',
  headers: async () => ({ Authorization: `Bearer ${(await signInPage()).accessToken}` }),
});

/** The ships this chat asked about, and since when. */
function followedIn(messages: UIMessage[]): Map<ShipName, string> {
  const followed = messages.flatMap(callsOf).filter((call) => call.toolName === 'follow_ship' && call.state === 'output-available');
  return new Map(followed.map((call) => call.output as { ship: ShipName; until: string }).map(({ ship, until }) => [ship, until]));
}

export function Chat({ sharedChat, onCall }: { sharedChat: boolean; onCall: (call: ToolCall) => void }) {
  const [transport] = useState(() => new SwitchableTransport(shared));
  const [ownKey, setOwnKey] = useState<OwnKey>();
  const [isEnteringKey, setIsEnteringKey] = useState(!sharedChat);
  const { messages, sendMessage, regenerate, stop, status, error } = useChat<ChatMessage>({ transport });
  const log = useRef<HTMLDivElement>(null);
  const { view } = useMyHarbour();

  const isBusy = status === 'submitted' || status === 'streaming';
  const latestCall = messages.flatMap(callsOf).at(-1);
  const followed = followedIn(messages);
  const outside = [...followed.keys()].filter((ship) => !view?.arrivals.some((arrival) => arrival.ship === ship));

  const told = useRef(new Set<string>());
  const [startedAt] = useState(() => Date.now());
  const news = view?.letters.find(({ id, data, happenedAt }) => followed.has(data.ship as ShipName) && happenedAt > startedAt && !told.current.has(id));

  useEffect(() => {
    if (!latestCall || latestCall.state === 'input-streaming') return;
    onCall(latestCall);
    for (const [ship, until] of followedIn(messages)) noteFollowing(ship, until);
    // Follows the assistant's newest call as it goes from asked to answered
  }, [latestCall?.toolCallId, latestCall?.state]);

  // Nobody typed anything here: a letter came, so the chat speaks by itself
  useEffect(() => {
    if (!news || isBusy) return;
    told.current.add(news.id);
    void sendMessage({ text: describeForModel(news), metadata: { letter: news } });
  }, [news?.id, isBusy]);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [messages, error]);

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
            <p className="mb-3 text-muted">Ask about a ship. When it comes in later, this chat speaks by itself.</p>
            <ul className="grid gap-2">
              {QUESTIONS.map((question) => (
                <li key={question}>
                  <button
                    type="button"
                    className="min-h-11 w-full rounded-lg border border-line px-4 py-2 text-left hover:border-accent hover:text-accent"
                    onClick={() => sendMessage({ text: question })}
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

      {outside.map((ship) => (
        <ShipOutside key={ship} ship={ship} />
      ))}

      {isEnteringKey ? (
        <OwnKeyForm onReady={useOwnKey} onBack={sharedChat || ownKey ? () => setIsEnteringKey(false) : undefined} />
      ) : (
        <>
          {error && (
            <button type="button" className="button-plain mt-3 self-start" onClick={() => regenerate()}>
              Try again
            </button>
          )}
          <Composer isBusy={isBusy} onSend={(text) => sendMessage({ text })} onStop={stop} />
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

/** What the chat waits for. Letting the ship in is the visitor's part, everything after it is the server's. */
function ShipOutside({ ship }: { ship: ShipName }) {
  const [problem, setProblem] = useState<string>();
  const [isBusy, setIsBusy] = useState(false);

  async function open() {
    setIsBusy(true);
    setProblem(undefined);
    await letIn(ship).catch((error: Error) => setProblem(error.message));
    setIsBusy(false);
  }

  return (
    <div className="appear mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-ask p-3 pl-4">
      <p className="min-w-0 flex-1 basis-40 leading-snug">
        <span className="block font-semibold">The {ship} waits outside.</span>
        <span className="block text-[15px] text-muted">Let her in, and type nothing.</span>
      </p>
      <button type="button" className="button-primary px-5" disabled={isBusy} onClick={() => void open()}>
        Let the {ship} in
      </button>
      {problem && (
        <p role="alert" className="basis-full text-[15px] text-danger">
          {problem}
        </p>
      )}
    </div>
  );
}

function Message({ message, onCall }: { message: ChatMessage; onCall: (call: ToolCall) => void }) {
  if (message.metadata?.letter) return <News letter={message.metadata.letter} />;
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

/** A letter in the chat. It stands in the middle, because neither side wrote it. */
function News({ letter }: { letter: Letter }) {
  return (
    <li className="appear grid grid-cols-[52px_minmax(0,1fr)] items-center gap-3 rounded-xl border border-line-strong bg-raised px-3 py-2.5">
      <svg className="art" viewBox="-20 -14 40 30" aria-hidden="true" dangerouslySetInnerHTML={{ __html: drawLetter() }} />
      <p className="min-w-0 leading-snug">
        <span className="block text-[15px] text-muted">
          A letter from the server, after {timeToArrive(letter)}
        </span>
        <span className="font-semibold">{tellArrival(letter)}</span>
      </p>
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
        placeholder="Ask about a ship…"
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

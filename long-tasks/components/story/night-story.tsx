'use client';

import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';

import { observatoryScene, SCENE } from '@/art/observatory';
import { callTool, resultOf, type FinishedCall } from '@/lib/call-tool';
import { answerQuestion, forget, isOver, lookAgain, takePicture, type MyPicture } from '@/lib/my-picture';
import { DEPLOY } from '@/lib/site';
import { textOf, type ToolInfo } from '@/lib/tool-info';
import { TARGET_IDS, TARGETS } from '@/observatory/targets';

import { Dots } from '../dots';
import { Print } from '../print';
import { WidgetFrame } from '../widget-frame';
import { useStory, type Chat } from './use-story';

const at = (x: number, y: number) => ({ '--x': x, '--y': y }) as CSSProperties;

/** The start of the page: a chat that does not wait, and an observatory that works all night. */
export function NightStory({ pictureTool }: { pictureTool: ToolInfo }) {
  const scene = useRef<SVGSVGElement>(null);
  const print = useRef<HTMLDivElement>(null);
  const { picture, chat, openChat, closeChat } = useStory(scene);
  const drawing = useMemo(() => ({ __html: observatoryScene() }), []);

  // On a phone, the picture is below the button
  useEffect(() => {
    if (picture.started) print.current?.scrollIntoView({ block: 'nearest' });
  }, [picture.started]);

  return (
    <section className="story border-b border-line" data-has-picture={Boolean(picture.pictureId)}>
      <div className="story-words page pt-9 wide:pt-11">
        <h1 className="text-[clamp(2.9rem,6.2vw,4.25rem)] leading-[1.02] font-bold tracking-[-0.038em]">
          Ask now. <span className="block text-accent">Come back later.</span>
        </h1>
        <p className="mt-4 max-w-[30rem] text-[1.1rem] leading-relaxed text-pretty text-ink-2 wide:max-w-[24rem]">
          A good picture of a galaxy takes longer than a chat waits. So the tool answers at once, and the work goes on without you.
        </p>
      </div>

      <div className="scene-frame">
        <div className="scene-canvas">
          <svg
            ref={scene}
            className="art scene"
            data-sky="clear"
            data-chat="open"
            viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
            role="img"
            aria-label="An observatory at night. Its dome is open, and it is the MCP server. In front of it is a small camp with an AI chat and a tent. When the chat is closed, the person sleeps in the tent, and the telescope goes on."
            dangerouslySetInnerHTML={drawing}
          />
        </div>
      </div>

      <div className="story-chat page">
        <div className="card p-3">
          {chat === 'asking' && <Ask picture={picture} />}
          {chat === 'answered' && <Answered picture={picture} />}
          {chat === 'closed' && <Closed picture={picture} onOpen={openChat} />}
          {chat === 'open' && <Opened pictureId={picture.pictureId!} pictureTool={pictureTool} onClose={closeChat} />}
        </div>
      </div>

      <div className="story-more page">
        <div className="scene-canvas">
          <div ref={print} className="print-place" style={at(0.742, 0.036)}>
            <Print picture={picture} />
          </div>
          <div className="now" style={at(0.742, 0.63)}>
            <Now picture={picture} chat={chat} />
          </div>
          <div className="start flex flex-wrap gap-2.5" style={at(0.36, 0.905)}>
            <a className="button-primary max-sm:px-5" href={DEPLOY}>
              Deploy your own
            </a>
            <a className="button-plain max-sm:px-5" href="#build">
              See the code
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

const Question = ({ children }: { children: string }) => <p className="ml-auto w-fit rounded-2xl rounded-br-sm bg-accent px-3.5 py-2 text-[15px] leading-snug text-on-accent">{children}</p>;

/** One press starts it. */
function Ask({ picture: { target, isStarting, problem } }: { picture: MyPicture }) {
  const [chosen, setChosen] = useState(target);
  return (
    <>
      <div role="group" aria-label="What to look at" className="grid grid-cols-3 gap-1 rounded-full bg-raised p-1">
        {TARGET_IDS.map((id) => (
          <button key={id} type="button" aria-pressed={id === chosen} className="min-h-11 rounded-full px-1 text-[15px] font-semibold text-muted hover:text-ink aria-pressed:bg-surface aria-pressed:text-ink aria-pressed:shadow-sm" onClick={() => setChosen(id)}>
            {TARGETS[id].short}
          </button>
        ))}
      </div>
      <button type="button" className="button-primary mt-3 w-full" disabled={isStarting} onClick={() => void takePicture(chosen)}>
        {isStarting ? <Dots /> : 'Take a picture'}
      </button>
      {problem && (
        <p role="alert" className="px-1 pt-3 text-[15px] leading-snug text-danger">
          {problem}
        </p>
      )}
      <p className="px-1 pt-3 text-[15px] leading-snug text-muted">The telescope, its clouds and its pauses are made up. The work, its steps and the computing are real.</p>
    </>
  );
}

function Answered({ picture: { target, started } }: { picture: MyPicture }) {
  return (
    <div className="appear">
      <Question>{`Take a picture of the ${TARGETS[target].name}.`}</Question>
      <ToolName name="take_picture" milliseconds={started?.milliseconds} />
      <p className="px-1 text-[15px] leading-snug">{started?.summary} Close this chat, and ask me for it later.</p>
    </div>
  );
}

const ToolName = ({ name, milliseconds }: { name: string; milliseconds?: number }) => (
  <p className="my-2 flex min-h-6 items-center gap-x-3 px-1">
    <code className="font-mono text-[13px]">{name}</code>
    {milliseconds ? <span className="text-sm text-muted">{Math.max(1, Math.round(milliseconds))} ms</span> : <Dots />}
  </p>
);

function Closed({ picture: { report }, onOpen }: { picture: MyPicture; onOpen: () => void }) {
  const isReady = report?.status === 'ready';
  const news = report?.status === 'asking' ? 'The work has a question for you.' : 'Nobody waits, and the work goes on.';
  return (
    <div className="appear grid gap-3 p-1">
      <p className="leading-snug">
        <b className="block text-[1.05rem]">The chat is closed</b>
        <span className="text-[15px] text-ink-2">{isOver(report?.status) ? 'The work ended without you.' : news}</span>
      </p>
      <button type="button" className={isReady ? 'button-primary' : 'button-plain'} onClick={onOpen}>
        {isReady ? 'Ask for your picture' : 'Ask how it is going'}
      </button>
    </div>
  );
}

/** Back in the chat: the real widget, which goes on by itself. */
function Opened({ pictureId, pictureTool, onClose }: { pictureId: string; pictureTool: ToolInfo; onClose: () => void }) {
  const [shown, setShown] = useState<FinishedCall>();
  useEffect(() => {
    let isGone = false;
    void callTool(pictureTool, { pictureId }).then((finished) => !isGone && setShown(finished));
    return () => {
      isGone = true;
    };
  }, [pictureId, pictureTool]);
  const answer = resultOf(shown?.call);
  const problem = shown?.call.errorText ?? (answer?.isError ? textOf(answer) : undefined);

  return (
    <div className="appear">
      <Question>How is my picture?</Question>
      {!problem && <ToolName name="get_picture" milliseconds={shown?.milliseconds} />}
      <div className="widget-place">
        {problem ? (
          <p role="alert" className="p-2 text-danger">
            {problem}
          </p>
        ) : (
          shown && <WidgetFrame call={shown.call} />
        )}
      </div>
      <button type="button" className="link mt-1 min-h-11 px-1 text-[15px] font-semibold" onClick={onClose}>
        Close the chat
      </button>
    </div>
  );
}

const PICTURES = [
  { name: 'You ask', text: 'One press starts work for about a minute. In an AI app it takes two.' },
  { name: 'You leave, it goes on', text: 'Every exposure is mostly noise. Together they show what is there.' },
  { name: 'It asks you', text: 'Clouds came. The work waits for your answer, and uses no computing time while it waits.' },
  { name: 'You come back', text: 'It is ready. The work ended without anybody waiting for it.' },
];

function placeIn(picture: MyPicture, chat: Chat): number {
  if (chat === 'asking') return 0;
  if (picture.report?.status === 'asking') return 2;
  return isOver(picture.report?.status) ? 3 : 1;
}

/** Where the story is, and the one thing to do there. */
function Now({ picture, chat }: { picture: MyPicture; chat: Chat }) {
  const place = placeIn(picture, chat);
  const { name, text } = PICTURES[place]!;
  const { report, problem } = picture;
  return (
    <div className={`card p-4 ${place === 2 ? 'border-ask' : ''}`}>
      <p className="flex items-center gap-1.5" aria-hidden="true">
        {PICTURES.map((one, index) => (
          <span key={one.name} className={`h-1.5 rounded-full transition-all ${index === place ? 'w-6 bg-accent' : 'w-1.5 bg-line-strong'}`} />
        ))}
      </p>
      <div aria-live="polite">
        <p key={name} className="appear mt-2 text-[15px] leading-snug text-pretty">
          <b className="block text-[1.05rem]">{name}</b>
          {report?.status === 'cancelled' || report?.status === 'failed' ? report.summary : text}
        </p>
      </div>
      {problem && picture.pictureId && (
        <p role="alert" className="mt-2 text-[15px] leading-snug text-danger">
          {problem}{' '}
          <button type="button" className="link min-h-11 font-semibold" onClick={lookAgain}>
            Try again
          </button>
        </p>
      )}
      {place === 2 && <CloudQuestion exposures={report!.exposures} />}
      {place === 3 && (
        <button type="button" className="button-plain mt-3 w-full" onClick={forget}>
          Take another one
        </button>
      )}
    </div>
  );
}

function CloudQuestion({ exposures }: { exposures: number }) {
  const [isBusy, setIsBusy] = useState(false);
  const answer = async (choice: 'wait' | 'stop') => {
    setIsBusy(true);
    await answerQuestion(choice);
    setIsBusy(false);
  };
  return (
    <div className="mt-3 grid grid-cols-2 gap-2">
      <button type="button" className="button-primary px-3!" disabled={isBusy} onClick={() => void answer('wait')}>
        Wait
      </button>
      <button type="button" className="button-plain px-3! whitespace-nowrap" disabled={isBusy} onClick={() => void answer('stop')}>
        Stop with {exposures}
      </button>
    </div>
  );
}

'use client';

import { cancelPicture, isOver, takePicture, useMyPicture, type MyPicture } from '@/lib/my-picture';
import type { LogEntry, Status } from '@/observatory/log';

import { Badge } from '../badge';
import { Window } from '../window';

const FACTS = [
  { title: 'Exposure 3 fails the first time', text: 'The engine waits a second and runs it again. The two before it are not repeated.' },
  { title: 'Nobody is awake between two steps', text: 'A wait is written down like everything else. No Worker runs until it is over.' },
  { title: 'Two answers, and one counts', text: 'Two people can answer at the same moment. The first answer counts, and the other person hears which one it was.' },
];

/** Every step of the picture, as the steps wrote it down. */
export function Log() {
  const picture = useMyPicture();
  const isAtWork = Boolean(picture.pictureId) && !isOver(picture.report?.status);
  return (
    <section id="log" aria-labelledby="log-title" className="border-b border-line bg-raised">
      <div className="page py-16 sm:py-24">
        <h2 id="log-title" className="title">
          One step fails.
          <span className="block">Nothing is lost.</span>
        </h2>
        <p className="lead">The engine writes down every step that is done. After a mistake, or on a new server, the work goes on from there.</p>
        <div className="mt-12 grid lg:grid-cols-[minmax(0,27rem)_minmax(0,1fr)] lg:items-start">
          <div className="card relative z-10 p-5 sm:p-6 lg:mt-10 lg:-mr-10">
            <ul className="grid gap-5">
              {FACTS.map(({ title, text }) => (
                <li key={title}>
                  <h3 className="text-[1.05rem] font-bold">{title}</h3>
                  <p className="mt-0.5 leading-snug text-ink-2">{text}</p>
                </li>
              ))}
            </ul>
            <div className="mt-6 border-t border-line pt-5">
              <button type="button" className="button-primary w-full" disabled={picture.isStarting || isAtWork} onClick={() => void takePicture(picture.target, 'shaky')}>
                Make a step fail
              </button>
              <p className="mt-2 flex min-h-11 flex-wrap items-center gap-x-3 text-[15px] leading-snug text-muted">
                {isAtWork ? 'The telescope is busy with your picture.' : 'This takes a new picture with a shaky telescope.'}
                {isAtWork && (
                  <button type="button" className="link min-h-11 font-semibold" onClick={() => void cancelPicture()}>
                    Cancel it
                  </button>
                )}
              </p>
              {picture.problem && !picture.pictureId && (
                <p role="alert" className="text-danger">
                  {picture.problem}
                </p>
              )}
            </div>
          </div>
          <div className="glow-panel min-w-0 p-1.5 max-lg:mt-4 max-sm:-mx-3 sm:p-8 lg:py-10 lg:pr-10 lg:pl-20">
            <Window title="What the steps wrote down" isBusy={isAtWork}>
              <Entries picture={picture} />
            </Window>
          </div>
        </div>
      </div>
    </section>
  );
}

function Entries({ picture: { report, images, pictureId } }: { picture: MyPicture }) {
  if (!report || report.log.length === 0) {
    return <p className="grid min-h-[30rem] place-items-center px-6 text-center text-muted">{pictureId ? 'Reading the log…' : 'No picture yet. Take one, and every step shows up here.'}</p>;
  }
  return (
    <div tabIndex={0} role="group" aria-label="The steps of your picture" className="max-h-[34rem] min-h-[30rem] overflow-y-auto">
      <ol className="divide-y divide-line">
        {report.log.map((entry, index) => (
          <Entry key={index} entry={entry} image={entry.outcome === 'done' ? images[entry.number] : undefined} />
        ))}
      </ol>
      {isOver(report.status) && <p className="border-t border-line px-3 py-4 font-semibold">{ENDS[report.status as Ended]}</p>}
    </div>
  );
}

type Ended = Extract<Status, 'ready' | 'cancelled' | 'failed'>;
const ENDS: Record<Ended, string> = { ready: 'The picture is ready.', cancelled: 'The picture was cancelled.', failed: 'The engine gave up on the picture.' };

const OUTCOMES: Record<LogEntry['outcome'], { kind: 'good' | 'bad' | 'waiting' | 'quiet'; says: string }> = {
  running: { kind: 'quiet', says: 'Running' },
  done: { kind: 'good', says: 'Done' },
  failed: { kind: 'bad', says: 'Failed' },
  open: { kind: 'waiting', says: 'Waits for you' },
  answered: { kind: 'good', says: 'Answered' },
  unanswered: { kind: 'quiet', says: 'No answer' },
};

const clock = (milliseconds: number) => `${Math.floor(milliseconds / 60_000)}:${String(Math.floor(milliseconds / 1000) % 60).padStart(2, '0')}`;
const duration = (milliseconds: number) => (milliseconds < 1000 ? `${milliseconds} ms` : `${(milliseconds / 1000).toFixed(1)} s`);

function Entry({ entry: { what, number, attempt, outcome, at, took }, image }: { entry: LogEntry; image?: string }) {
  const { kind, says } = OUTCOMES[outcome];
  const details = [what === 'exposure' ? `attempt ${attempt}` : 'wait or stop?', took !== undefined && duration(took)].filter(Boolean).join(', ');
  return (
    <li className="appear flex min-h-15 items-center gap-3 px-1 py-2 sm:gap-4 sm:px-3">
      <span className="w-10 shrink-0 font-mono text-[13px] text-muted">{clock(at)}</span>
      <span className="size-11 shrink-0 overflow-hidden rounded-md bg-[#0b1022]" aria-hidden="true">
        {image && <img src={image} alt="" className="size-full" />}
      </span>
      <span className="mr-auto leading-snug">
        <span className="block font-semibold">{what === 'exposure' ? `Exposure ${number}` : 'Clouds came'}</span>
        <span className="block text-[15px] text-muted">{details}</span>
      </span>
      <Badge kind={kind}>{says}</Badge>
    </li>
  );
}

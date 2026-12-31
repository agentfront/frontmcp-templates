import { useCallTool, useDisplayMode, useHostContext, useMcpBridge, useUpdateModelContext } from '@frontmcp/ui/react';
import { useEffect, useRef, useState } from 'react';

import { styles } from './picture.styles';

interface Report {
  target: string;
  status: 'working' | 'asking' | 'ready' | 'cancelled' | 'failed';
  exposures: number;
  ofExposures: number;
  summary: string;
}

/** The page a chat shows for `get_picture`. `output` is the answer of the tool, and it is empty until the chat sends it. */
export default function PictureWidget({ output }: { output: (Report & { pictureId: string }) | null }) {
  return (
    <>
      <style>{styles}</style>
      {output ? <Picture pictureId={output.pictureId} first={output} /> : <p>Opening the picture…</p>}
    </>
  );
}

function Picture({ pictureId, first }: { pictureId: string; first: Report }) {
  const { report, images, problem, lookAgain } = useWatch(pictureId, first);
  const [answer, answering] = useCallTool<{ pictureId: string; answer: 'wait' | 'stop' }>('answer_question');
  const [cancel, cancelling] = useCallTool<{ pictureId: string }>('cancel_picture');
  const [tellModel] = useUpdateModelContext();
  const [refusal, setRefusal] = useState<string>();
  const { target, status, exposures, ofExposures } = report;
  const isBusy = answering.loading || cancelling.loading;

  async function send(call: ReturnType<typeof answer>) {
    const result = await call;
    const isDone = result && !result.isError;
    setRefusal(isDone ? undefined : (result?.content?.find(({ type }) => type === 'text')?.text ?? 'That did not reach the server. Please try again.'));
    lookAgain();
  }

  // The model hears it when something changed, with the next message. Nothing shows up in the chat
  useEffect(() => {
    if (status !== first.status) void tellModel({ pictureId, status, exposures, ofExposures }, false);
  }, [status]);

  return (
    <main>
      <figure style={{ backgroundImage: images.before && `url(${images.before})` }}>
        {images.now ? <img key={images.now} src={images.now} alt={`${target} after ${exposures} of ${ofExposures} exposures`} /> : <p>No light yet</p>}
        <SizeButton />
      </figure>
      <div className="progress" role="progressbar" aria-label="Exposures" aria-valuemin={0} aria-valuemax={ofExposures} aria-valuenow={exposures}>
        {Array.from({ length: ofExposures }, (_, index) => (
          <i key={index} className={index < exposures ? 'done' : ''} />
        ))}
        <span>
          {exposures} of {ofExposures}
        </span>
      </div>
      <h1>{target}</h1>
      <footer className={status === 'asking' ? 'question' : ''}>
        <p role="status">{problem ?? WORDS[status]}</p>
        {status === 'asking' && (
          <>
            <button type="button" className="main" disabled={isBusy} onClick={() => void send(answer({ pictureId, answer: 'wait' }))}>
              Wait
            </button>
            <button type="button" disabled={isBusy} onClick={() => void send(answer({ pictureId, answer: 'stop' }))}>
              Stop with {exposures}
            </button>
          </>
        )}
        {status === 'working' && !problem && (
          <button type="button" disabled={isBusy} onClick={() => void send(cancel({ pictureId }))}>
            Cancel
          </button>
        )}
        {problem && (
          <button type="button" onClick={lookAgain}>
            Try again
          </button>
        )}
        {refusal && <p role="alert">{refusal}</p>}
      </footer>
    </main>
  );
}

/** Only a new state changes these words, so a screen reader says something now and then, and not every second. */
const WORDS: Record<Report['status'], string> = {
  working: 'It gets clearer by itself. You can close this chat.',
  asking: 'Clouds came. Wait for a clear sky, or stop with what is there?',
  ready: 'Your picture is ready.',
  cancelled: 'Cancelled. This is what was there.',
  failed: 'The work failed. This is what was there.',
};

const PAUSE = 2_000;
const MOST_FAILURES = 4;

/** Asks the server every few seconds. It stops when the work is over, when nobody looks, and when the server fails again and again. */
function useWatch(pictureId: string, first: Report) {
  const [watch] = useCallTool<{ pictureId: string; have: number }, Report>('watch_picture');
  const [report, setReport] = useState(first);
  const [images, setImages] = useState<{ before?: string; now?: string }>({});
  const [round, setRound] = useState(0);
  const [failures, setFailures] = useState(0);
  const isVisible = useVisible();
  const shown = useRef(0);

  async function look() {
    const { structuredContent: news, content, isError } = (await watch({ pictureId, have: shown.current })) ?? {};
    if (!news || isError) return setFailures((count) => count + 1);
    const image = content?.find(({ type }) => type === 'image');
    if (image) {
      shown.current = news.exposures;
      setImages(({ now }) => ({ before: now, now: `data:${image.mimeType};base64,${image.data}` }));
    }
    setReport(news);
    setFailures(0);
    setRound((count) => count + 1);
  }

  useEffect(() => {
    const isOver = round > 0 && report.status !== 'working' && report.status !== 'asking';
    if (isOver || !isVisible || failures >= MOST_FAILURES) return;
    const isFirst = round === 0 && failures === 0;
    const timer = setTimeout(look, isFirst ? 0 : PAUSE * 2 ** failures);
    return () => clearTimeout(timer);
  }, [round, failures, isVisible]);

  return {
    report,
    images,
    problem: failures >= MOST_FAILURES ? 'The server does not answer. The work may still go on.' : undefined,
    lookAgain: () => void look(),
  };
}

function useVisible() {
  const [isVisible, setIsVisible] = useState(() => !document.hidden);
  useEffect(() => {
    const change = () => setIsVisible(!document.hidden);
    document.addEventListener('visibilitychange', change);
    return () => document.removeEventListener('visibilitychange', change);
  }, []);
  return isVisible;
}

/** Only for a chat that can show a widget on the whole screen. */
function SizeButton() {
  const bridge = useMcpBridge();
  const isLarge = useDisplayMode() === 'fullscreen';
  const canChange = useHostContext()?.availableDisplayModes?.includes('fullscreen');
  useEffect(() => void document.documentElement.toggleAttribute('data-large', isLarge), [isLarge]);
  if (!canChange) return null;
  return (
    <button type="button" className="size" aria-label={isLarge ? 'Smaller picture' : 'Larger picture'} onClick={() => void bridge?.requestDisplayMode(isLarge ? 'inline' : 'fullscreen')}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d={isLarge ? 'M6 1v5H1M10 15v-5h5' : 'M9 2h5v5M7 14H2V9'} />
      </svg>
    </button>
  );
}

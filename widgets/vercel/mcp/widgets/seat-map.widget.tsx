import { useCallTool, useDisplayMode, useHostContext, useMcpBridge, useUpdateModelContext } from '@frontmcp/ui/react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

import type { HeldSeats, SeatMap } from '../../theater/seat-map';
import { styles } from './seat-map.styles';

const names = new Intl.ListFormat('en-US');
const STEPS: Record<string, [row: number, seat: number]> = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0], Home: [0, -99], End: [0, 99] };
const clamp = (value: number, most: number) => Math.min(Math.max(value, 0), most);

/** The page a chat shows for `show_seats`. `output` is the answer of the tool, and it is empty until the chat sends it. */
export default function SeatMapWidget({ output }: { output: SeatMap | null }) {
  return (
    <>
      <style>{styles}</style>
      {output ? <Hall map={output} /> : <p className="note">Opening the hall…</p>}
    </>
  );
}

function Hall({ map }: { map: SeatMap }) {
  const [rows, setRows] = useState(map.rows);
  const [picked, setPicked] = useState(map.picked);
  const [hold, setHold] = useState<HeldSeats['hold']>();
  const [note, setNote] = useState('');
  const [holdSeats, holding] = useCallTool<{ showId: string; seats: string[] }, HeldSeats>('hold_seats');
  const [releaseSeats, releasing] = useCallTool<{ showId: string; code: string }, HeldSeats>('release_seats');
  const [tellModel] = useUpdateModelContext();
  const isBusy = holding.loading || releasing.loading;

  const seats = names.format(picked);
  const price = picked.reduce((total, id) => total + map.zones.find((zone) => zone.rows.includes(id[0]!))!.price, 0);

  // The model reads this with the next message. Nothing shows up in the chat
  useEffect(() => {
    const news = { show: map.title, picked, ...(price > 0 && { price: `€${price}` }), held: Boolean(hold), ...(hold && { code: hold.code, until: hold.until }) };
    void tellModel(news, false);
  }, [picked, hold]);

  function pick(id: string, isTaken: boolean) {
    if (hold) return setNote('Give your seats back first, then pick others.');
    if (isTaken) return setNote(`${id} is taken.`);
    if (picked.includes(id)) setPicked(picked.filter((other) => other !== id));
    else if (picked.length >= map.mostSeats) return setNote(`You can hold up to ${map.mostSeats} seats.`);
    else setPicked([...picked, id].sort());
    setNote('');
  }

  /** The page only asks. The server says who gets the seats, and its answer has the newest map. */
  async function ask(answer: ReturnType<typeof holdSeats>) {
    const { structuredContent: news, content, isError } = (await answer) ?? {};
    if (!news || isError) return setNote(content?.[0]?.text ?? 'The box office did not answer. Try again.');
    setRows(news.rows);
    setHold(news.hold);
    setPicked(picked.filter((id) => isFree(news.rows, id)));
    setNote(news.hold ? '' : news.summary);
  }

  return (
    <main>
      <header>
        <h1>{map.title}</h1>
        <p>{map.when}</p>
        <SizeButton />
      </header>
      <Seats map={map} rows={rows} picked={picked} onPick={pick} />
      <footer>
        {hold ? (
          <>
            <p className="ticket">
              <b>{seats}</b> €{price}
              <span>
                <code>{hold.code}</code> <TimeLeft until={hold.until} onOver={() => (setHold(undefined), setNote('Your time is over, and the seats are free again.'))} />
              </span>
            </p>
            <button type="button" disabled={isBusy} onClick={() => void ask(releaseSeats({ showId: map.showId, code: hold.code }))}>
              Give back
            </button>
          </>
        ) : (
          <>
            <p>{picked.length > 0 ? <><b>{seats}</b> €{price}</> : `Pick up to ${map.mostSeats} seats`}</p>
            <button type="button" className="main" disabled={isBusy || picked.length === 0} onClick={() => void ask(holdSeats({ showId: map.showId, seats: picked }))}>
              {holding.loading ? 'Asking…' : 'Hold'}
            </button>
          </>
        )}
      </footer>
      <p className="note" role="status">
        {note || 'Seats with a number are free.'}
      </p>
    </main>
  );
}

interface SeatsProps {
  map: SeatMap;
  rows: string[];
  picked: string[];
  onPick: (id: string, isTaken: boolean) => void;
}

/** One stop for the Tab key. Inside, the arrow keys go from seat to seat. */
function Seats({ map, rows, picked, onPick }: SeatsProps) {
  const letters = map.zones.flatMap((zone) => zone.rows);
  const grid = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(() => picked[0] ?? firstFree(rows, letters));

  function move(event: KeyboardEvent) {
    const step = STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    const row = clamp(letters.indexOf(at[0]!) + step[0], rows.length - 1);
    const seat = clamp(Number(at.slice(1)) - 1 + step[1], rows[row]!.length - 1);
    const next = `${letters[row]}${seat + 1}`;
    setAt(next);
    grid.current?.querySelector<HTMLElement>(`[data-seat="${next}"]`)?.focus();
  }

  return (
    <div ref={grid} role="grid" aria-label="Seats, the stage is in front of row A" onKeyDown={move}>
      {map.zones.map((zone) => (
        <div key={zone.name} role="rowgroup" aria-label={`${zone.name}, €${zone.price} a seat`}>
          <p className="zone" aria-hidden="true">
            {zone.name} <b>€{zone.price}</b>
          </p>
          {zone.rows.map((letter) => (
            <div key={letter} role="row">
              <span role="rowheader" aria-label={`Row ${letter}`}>
                {letter}
              </span>
              {[...rows[letters.indexOf(letter)]!].map((mark, index) => {
                const id = `${letter}${index + 1}`;
                const isTaken = mark === 'x';
                const isAtAisle = index === map.aisleAfter - 1 || index === map.aisleAfter;
                return (
                  <span key={id} role="gridcell">
                    <button
                      type="button"
                      data-seat={id}
                      tabIndex={id === at ? 0 : -1}
                      aria-label={`${id}, ${isTaken ? 'taken' : `€${zone.price}`}${isAtAisle ? ', at the aisle' : ''}`}
                      aria-pressed={picked.includes(id)}
                      aria-disabled={isTaken}
                      onClick={() => (setAt(id), onPick(id, isTaken))}
                    >
                      {isTaken ? '' : index + 1}
                    </button>
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function TimeLeft({ until, onOver }: { until: string; onOver: () => void }) {
  const [now, setNow] = useState(Date.now);
  const seconds = Math.max(0, Math.ceil((Date.parse(until) - now) / 1000));
  useEffect(() => {
    if (seconds === 0) return onOver();
    const timer = setTimeout(() => setNow(Date.now()), 1000);
    return () => clearTimeout(timer);
  }, [now]);
  return <time dateTime={until}>{`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')} left`}</time>;
}

/** Only for a chat that can show a widget on the whole screen. */
function SizeButton() {
  const bridge = useMcpBridge();
  const isLarge = useDisplayMode() === 'fullscreen';
  const canChange = useHostContext()?.availableDisplayModes?.includes('fullscreen');
  useEffect(() => void document.documentElement.toggleAttribute('data-large', isLarge), [isLarge]);
  if (!canChange) return null;
  return (
    <button type="button" className="size" aria-label={isLarge ? 'Smaller map' : 'Larger map'} onClick={() => void bridge?.requestDisplayMode(isLarge ? 'inline' : 'fullscreen')}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d={isLarge ? 'M7 2v5H2M9 14V9h5' : 'M9 2h5v5M7 14H2V9'} />
      </svg>
    </button>
  );
}

const isFree = (rows: string[], id: string) => rows[id.charCodeAt(0) - 65]?.[Number(id.slice(1)) - 1] === '.';
const firstFree = (rows: string[], letters: string[]) => {
  const row = Math.max(0, rows.findIndex((seats) => seats.includes('.')));
  return `${letters[row]}${Math.max(0, rows[row]!.indexOf('.')) + 1}`;
};

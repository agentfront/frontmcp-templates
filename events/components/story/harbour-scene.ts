import { COURSES, SPOTS } from '@/art/harbour';
import { cutter, freighter, pirateBoat } from '@/art/ship';

import { Bird, LooseLetter, type Spot } from './bird';
import { prefersStillness, Superseded, svg, tween } from './motion';
import { Vessel } from './vessel';

export type Captain = 'Aurora' | 'Marigold' | 'Pirates';

/** Where the beam points, in degrees: at the waiting ships, at the pier and at the phone. */
const BEAM = { outside: 22, pier: 66, phone: 115 };

/** Everything that moves in the harbour, and the one clock that moves it. */
export class HarbourScene {
  private readonly vessels: Record<Captain, Vessel>;
  private readonly gull: Bird;
  private readonly parrot: Bird;
  private readonly loose = new Set<LooseLetter>();
  private frame = 0;
  private last = performance.now();
  private turn = 0;

  constructor(private readonly scene: SVGSVGElement) {
    this.vessels = {
      Aurora: new Vessel(scene, freighter('teal'), COURSES.front, 'Aurora'),
      Marigold: new Vessel(scene, cutter('violet'), COURSES.back, 'Marigold'),
      Pirates: new Vessel(scene, pirateBoat, COURSES.pirates, 'Pirates', 40),
    };
    this.gull = new Bird(scene, SPOTS.nest);
    this.parrot = new Bird(scene, SPOTS.pirates, { isParrot: true });
    this.parrot.element.classList.add('hidden-bird');
    this.frame = requestAnimationFrame(this.step);
  }

  ship = (name: Captain) => this.vessels[name];

  /** What is still going on stops here, and something newer begins. */
  begin() {
    this.turn++;
    for (const letter of this.loose) letter.remove();
    this.loose.clear();
    this.scene.querySelector('.tags .verdict')?.remove();
    this.gull.drop();
    this.parrot.drop();
    if (this.gull.element.dataset.pose === 'flies') void this.gull.flyHome();
    this.hideParrot();
  }

  /** The lamp turns from the ship to the chat. */
  async flash(isForTheChat: boolean): Promise<void> {
    const beam = svg('g', 'beam-turns', '<path class="beam" d="M0 0L430 -46A60 60 0 0 1 430 46Z"/>');
    this.scene.querySelector('.beams')!.append(beam);
    const [from, to] = isForTheChat ? [BEAM.pier, BEAM.phone] : [BEAM.outside, BEAM.pier];
    this.scene.dataset.lamp = 'on';
    await tween(1_250, (share) => {
      const angle = ((from + (to - from) * share) * Math.PI) / 180;
      // Seen from above, a beam that turns away gets shorter
      const reach = Math.hypot(Math.cos(angle), Math.sin(angle) * 0.72);
      beam.setAttribute('transform', `translate(${SPOTS.lamp.join(' ')}) rotate(${(angle * 180) / Math.PI}) scale(${reach} ${0.75 + 0.25 * reach})`);
      beam.style.opacity = String(Math.min(1, share * 5, (1 - share) * 5));
    });
    beam.remove();
    delete this.scene.dataset.lamp;
  }

  /** The server writes a letter and seals it. The gull takes it over the water, and it goes into the phone. */
  async bringLetter(): Promise<void> {
    const check = this.checkOf();
    const letter = this.add(new LooseLetter(this.scene));
    await Promise.all([letter.rise(SPOTS.desk), this.gull.flyTo(above(SPOTS.desk), 36)]);
    check();
    this.release(letter);
    this.gull.take();
    await this.gull.flyTo(above(SPOTS.phone), 120);
    check();
    this.gull.drop();
    void this.gull.flyHome();
    const arriving = this.add(new LooseLetter(this.scene));
    this.judge('Seal is right', true);
    await arriving.goIn(SPOTS.phone);
    this.loose.delete(arriving);
    check();
  }

  /** The parrot of the pirates brings a letter too. `isRefused` is what the app really answered. */
  async bringForgery(answer: Promise<string>): Promise<void> {
    const check = this.checkOf();
    this.parrot.element.classList.remove('hidden-bird');
    this.parrot.take(true);
    const [verdict] = await Promise.all([answer, this.parrot.flyTo(above(SPOTS.phone), 70)]);
    check();
    this.parrot.drop();
    this.judge(verdict, false);
    const refused = this.add(new LooseLetter(this.scene, { isForged: true }));
    await Promise.all([refused.fall(SPOTS.phone, SPOTS.splash), this.parrot.flyHome()]);
    this.loose.delete(refused);
    check();
  }

  /** The server took a message or sent an answer: a ring spreads from it. */
  ring() {
    if (prefersStillness()) return;
    const ring = svg('ellipse', 'ring');
    ring.setAttribute('transform', `translate(${SPOTS.roof.join(' ')})`);
    ring.setAttribute('rx', '92');
    ring.setAttribute('ry', '46');
    ring.addEventListener('animationend', () => ring.remove());
    this.scene.querySelector('.beams')!.append(ring);
  }

  stop() {
    this.turn++;
    cancelAnimationFrame(this.frame);
    for (const layer of ['.ships', '.ships-behind', '.wakes', '.beams', '.sky', '.tags']) this.scene.querySelector(layer)?.replaceChildren();
  }

  /** What the app said about a seal, over the phone. */
  private judge(words: string, isRight: boolean) {
    this.scene.querySelector('.tags .verdict')?.remove();
    const width = words.length * 8.8 + 26;
    const tag = svg('g', `tag verdict ${isRight ? 'good' : 'bad'}`, `<g class="tag-size"><rect x="${-width / 2}" y="-28" width="${width}" height="28" rx="14"/><text y="-8.500">${words}</text></g>`);
    tag.setAttribute('transform', `translate(${SPOTS.verdict.join(' ')})`);
    this.scene.querySelector('.tags')!.append(tag);
  }

  private checkOf() {
    const turn = this.turn;
    return () => {
      if (this.turn !== turn) throw new Superseded();
    };
  }

  private add(letter: LooseLetter) {
    this.loose.add(letter);
    return letter;
  }

  private release(letter: LooseLetter) {
    letter.remove();
    this.loose.delete(letter);
  }

  private hideParrot = () => this.parrot.element.classList.add('hidden-bird');

  private readonly step = (now: number) => {
    const passed = now - this.last;
    this.last = now;
    for (const vessel of Object.values(this.vessels)) vessel.move(passed, now);
    this.gull.move(passed);
    this.parrot.move(passed);
    this.frame = requestAnimationFrame(this.step);
  };
}

/** Where a bird is while the letter under its feet is at a spot. */
const above = ([left, top]: Spot): Spot => [left, top - 21];

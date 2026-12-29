/** What a bird carries. A forged seal has another color, and no mark on it. */
export const letter = () =>
  '<g class="letter"><rect class="paper" x="-17" y="-11" width="34" height="23" rx="2.500"/><path class="fold" d="M-17 -10L0 3L17 -10"/><g class="seal"><circle r="6.500" cy="2"/><path d="M-2.800 2l2 2.200l3.800 -4.200"/></g></g>';

/** A gull, or a parrot. It looks to the left. `data-pose` says whether it flies or sits. */
export const bird = () => `
<g class="sitting"><path class="legs" d="M-2 0v6M3 0v6"/><path class="bird-body" d="M-14 -10C-16 -20 -4 -22 -1 -14C4 -8 14 -6 22 -6C14 2 -6 4 -12 -4C-14 -6 -14 -8 -14 -10Z"/><path class="wing-tip" d="M2 -9C10 -8 16 -7 22 -6C16 -1 6 0 0 -3Z"/><path class="beak" d="M-14 -14l-9 3l9 2z"/><circle class="eye" cx="-9" cy="-15" r="1.500"/></g>
<g class="flying"><path class="wing far" d="M-3 -4C2 -22 14 -32 30 -34C24 -22 14 -8 7 -2Z"/><path class="bird-body" d="M-24 -4C-22 -11 -12 -11 -8 -7C2 -9 14 -4 26 -5L30 1C16 6 -8 6 -16 1C-20 1 -23 -1 -24 -4Z"/><path class="wing near" d="M-6 -3C-6 -24 4 -38 22 -44C20 -28 12 -8 6 0Z"/><path class="beak" d="M-23 -7l-10 4l9 2z"/><circle class="eye" cx="-17" cy="-6" r="1.600"/><path class="legs" d="M2 4v6"/></g>`;

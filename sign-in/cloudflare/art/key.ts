/** A key that lies flat, 100 wide. Its bow has the color of the person. */
export const key = (extraTooth = false) =>
  `<g class="door-key"><path class="key-edge" d="M36 17H92v13h-8v-7h-6v${extraTooth ? 10 : 6}h-8v-${extraTooth ? 10 : 6}H36z" transform="translate(0 3)"/><path class="key-edge" fill-rule="evenodd" d="M22 2a21 21 0 1 0 .1 0ZM15 14.500a7.500 7.500 0 1 1 -.1 0Z"/><path class="key-bit" d="M36 14H92v13h-8v-7h-6v${extraTooth ? 10 : 6}h-8v-${extraTooth ? 10 : 6}H36z"/><path class="key-bow" fill-rule="evenodd" d="M22 -1a21 21 0 1 0 .1 0ZM15 12a7.500 7.500 0 1 1 -.1 0Z"/></g>`;

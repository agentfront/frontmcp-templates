import { artDefs, signInArt } from '@/art/harbour';
import { harbourCss } from '@/art/harbour-styles';
import { artCss } from '@/art/styles';
import { modeOf } from '@/harbour/access';

/** What FrontMCP says about a sign-in. */
interface SignIn {
  clientName: string;
  /** False when the app registered itself, so its name is whatever it says. */
  clientListed?: boolean;
  redirectUri?: string;
  pendingAuthId: string;
  callbackPath: string;
  /** Where the form may lead to, for the content security policy. */
  formTargets?: string[];
  error?: string;
}

const escape = (text: string) => text.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

/** Where the browser goes after the sign-in, in words. This is what an app can't make up. */
function describePlace(redirectUri: string | undefined): string {
  if (!redirectUri || !URL.canParse(redirectUri)) return 'an app on this computer';
  const { hostname, host } = new URL(redirectUri);
  return LOCAL_HOSTS.includes(hostname) ? 'an app on this computer' : host;
}

const PASSWORD = `
      <input type="text" name="username" value="harbour-master" autocomplete="username" hidden>
      <label for="password">Password of this harbour</label>
      <input id="password" name="password" type="password" autocomplete="current-password" required autofocus>`;

/** The page an AI app opens to be let in. It says who asks, where it goes back to, and what it gets. */
export function signInPage({ clientName, clientListed, redirectUri, pendingAuthId, callbackPath, formTargets = [], error }: SignIn): string {
  const name = escape(clientName);
  const destination = escape(describePlace(redirectUri));
  const hasPassword = modeOf() === 'password';
  const policy = `default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; form-action 'self' ${formTargets.join(' ')}; base-uri 'none'`;
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="${escape(policy)}">
  <title>Connect ${name}</title>
  <link rel="icon" href="/icon.svg">
  <style>${artCss}${harbourCss}${CSS}</style>
</head>
<body>
  <main>
    <svg class="art" viewBox="-300 -290 580 440" aria-hidden="true">${artDefs}${signInArt()}</svg>
    <div class="card">
      <h1><span>${name}</span> wants to hear when your ships come in</h1>
      <dl>
        <div><dt>It goes back to</dt><dd><strong>${destination}</strong></dd></div>
        <div><dt>It gets</dt><dd>${hasPassword ? 'the harbour of this server' : 'the harbour of this browser, and no other'}</dd></div>
        <div><dt>It can</dt><dd>look at your ships, and ask to be told about them</dd></div>
        <div><dt>It can’t</dt><dd>let a ship in</dd></div>
      </dl>
      ${clientListed ? '' : `<p class="warning">An app chooses its own name. Connect it only if you just started this yourself, and <strong>${destination}</strong> is where you started.</p>`}
      ${error ? `<p class="error" role="alert">${escape(error)}</p>` : ''}
      <form method="post" action="${escape(callbackPath)}">
      <input type="hidden" name="pending_auth_id" value="${escape(pendingAuthId)}">${hasPassword ? PASSWORD : ''}
      <button type="submit">Connect</button>
      </form>
      <p class="no"><a href="/">No, take me to the harbour</a></p>
    </div>
  </main>
</body>
</html>`;
}

const CSS = `
:root { color-scheme: light dark; --surface: light-dark(#fff, #23272f); --raised: light-dark(#f6f7f9, #2b303b); --ink: light-dark(#23272f, #f6f7f9); --muted: light-dark(#5e687e, #aab2c2); --line: light-dark(#e5e7eb, #3b4250); --control: #7d8799; --accent: light-dark(#0a7266, #3dbdab); --accent-strong: light-dark(#06584f, #74d6c8); --on-accent: light-dark(#fff, #0b1f1c); --danger: light-dark(#a3312a, #f08e84); --ask: light-dark(#6b3fb5, #c3adf5); --ask-soft: light-dark(#f0eafb, #3b3353); }
* { box-sizing: border-box; margin: 0; }
body { min-height: 100dvh; display: grid; place-items: center; padding: 24px 16px 40px; background: var(--surface); color: var(--ink); font: 17px/1.5 Inter, system-ui, sans-serif; -webkit-font-smoothing: antialiased; }
main { width: min(100%, 30rem); }
main > svg { display: block; width: min(100%, 24rem); margin: 0 auto -26px; }
.card { position: relative; padding: 26px; border: 1px solid var(--line); border-radius: 20px; background: var(--surface); box-shadow: 0 1px 2px rgb(17 32 31 / 5%), 0 12px 32px -8px rgb(17 32 31 / 16%); }
h1 { font-size: 1.6rem; line-height: 1.2; letter-spacing: -.025em; text-wrap: balance; overflow-wrap: anywhere; }
h1 span { color: var(--accent); }
dl { margin: 18px 0; border-block: 1px solid var(--line); }
dl div { display: grid; grid-template-columns: 7.6rem 1fr; gap: 12px; padding: 9px 0; }
dl div + div { border-top: 1px solid var(--line); }
dt { color: var(--muted); }
dd { overflow-wrap: anywhere; }
.warning { padding: 12px 14px; border-radius: 12px; background: var(--ask-soft); font-size: 15px; line-height: 1.45; overflow-wrap: anywhere; }
.error { margin-top: 14px; color: var(--danger); font-weight: 600; }
form { margin-top: 18px; }
label { display: block; margin-bottom: 6px; font-weight: 600; }
input[type=password] { width: 100%; min-height: 48px; margin-bottom: 14px; padding: 0 14px; border: 1px solid var(--control); border-radius: 12px; background: var(--surface); color: inherit; font: inherit; }
button { width: 100%; min-height: 48px; border: 0; border-radius: 99px; background: var(--accent); color: var(--on-accent); font: inherit; font-weight: 600; cursor: pointer; }
button:hover { background: var(--accent-strong); }
.no { margin-top: 8px; text-align: center; font-size: 15px; }
.no a { display: inline-block; padding: 10px; color: var(--accent); font-weight: 600; text-underline-offset: 3px; }
:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
@media (max-height: 820px) { main > svg { width: 17rem; } }
@media (prefers-reduced-motion: no-preference) { .bird { animation: float 2.6s ease-in-out infinite alternate; } @keyframes float { to { translate: -8px -7px; } } }`;

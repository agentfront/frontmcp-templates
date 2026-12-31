import { signInArt } from '@/art/doorstep';
import { artDefs } from '@/art/house';
import { houseCss } from '@/art/house-styles';
import { portrait } from '@/art/people';
import { artCss } from '@/art/styles';
import { demoPeople } from '@/house/demo-people';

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

const homeOf = (person: (typeof demoPeople)[number]) => ('isCaretaker' in person ? 'The caretaker' : `Apartment ${person.apartment}`);

const personButton = (person: (typeof demoPeople)[number]) => `
        <button type="submit" name="person" value="${person.id}">
          <svg class="art" viewBox="0 0 48 48" aria-hidden="true">${portrait(person.id)}</svg>
          <span><strong>${person.name}</strong> ${homeOf(person)}</span>
        </button>`;

/** DEMO: the page an AI app opens to get a key. Anybody may choose any of the three, so it holds only sample data. */
export function signInPage({ clientName, clientListed, redirectUri, pendingAuthId, callbackPath, formTargets = [], error }: SignIn): string {
  const name = escape(clientName);
  const destination = escape(describePlace(redirectUri));
  const policy = `default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; form-action 'self' ${formTargets.join(' ')}; base-uri 'none'`;
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="${escape(policy)}">
  <title>Sign in for ${name}</title>
  <link rel="icon" href="/icon.svg">
  <style>${artCss}${houseCss}${CSS}</style>
</head>
<body>
  <main>
    <svg class="art scene" viewBox="40 -16 440 336" aria-hidden="true">${artDefs}${signInArt()}</svg>
    <div class="card">
      <h1>Who are you?</h1>
      <p class="asks"><span>${name}</span> wants a key to this house. The key goes to <strong>${destination}</strong>.</p>
      ${clientListed ? '' : `<p class="warning">An app chooses its own name. Go on only if you just started this yourself, and <strong>${destination}</strong> is where you started.</p>`}
      ${error ? `<p class="error" role="alert">${escape(error)}</p>` : ''}
      <form method="post" action="${escape(callbackPath)}">
        <input type="hidden" name="pending_auth_id" value="${escape(pendingAuthId)}">${demoPeople.map(personButton).join('')}
      </form>
      <p class="demo"><strong>This is a demo.</strong> The three are made up, there is no password, and their letters are sample data.</p>
      <dl>
        <div><dt>The key can</dt><dd>read the mail and the laundry plan of the person you choose</dd></div>
        <div><dt>It can’t</dt><dd>change anything, or be used for somebody else</dd></div>
      </dl>
      <p class="no"><a href="/">No, take me to the house</a></p>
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
main > svg { display: block; width: min(100%, 25rem); margin: 0 auto -34px; }
.card { position: relative; padding: 26px; border: 1px solid var(--line); border-radius: 20px; background: var(--surface); box-shadow: 0 1px 2px rgb(17 32 31 / 5%), 0 12px 32px -8px rgb(17 32 31 / 16%); }
h1 { font-size: 1.9rem; line-height: 1.15; letter-spacing: -.03em; }
.asks { margin-top: 6px; overflow-wrap: anywhere; }
.asks span { color: var(--accent); font-weight: 600; }
dl { margin: 16px 0 0; border-block: 1px solid var(--line); }
dl div { display: grid; grid-template-columns: 7.6rem 1fr; gap: 12px; padding: 9px 0; }
dl div + div { border-top: 1px solid var(--line); }
dt { color: var(--muted); }
dd { overflow-wrap: anywhere; }
.warning { margin-top: 12px; padding: 12px 14px; border-radius: 12px; background: var(--ask-soft); font-size: 15px; line-height: 1.45; overflow-wrap: anywhere; }
.error { margin-top: 14px; color: var(--danger); font-weight: 600; }
form { display: grid; gap: 10px; margin-top: 16px; }
button { display: flex; align-items: center; gap: 14px; width: 100%; min-height: 64px; padding: 8px 16px 8px 10px; border: 1px solid var(--control); border-radius: 16px; background: var(--surface); color: inherit; font: inherit; text-align: left; cursor: pointer; }
button:hover { border-color: var(--accent); background: var(--raised); }
button svg { flex: none; width: 46px; }
button span { display: grid; line-height: 1.3; color: var(--muted); }
button strong { color: var(--ink); font-size: 18px; }
.demo { margin-top: 14px; font-size: 15px; }
.no { margin-top: 8px; text-align: center; font-size: 15px; }
.no a { display: inline-block; padding: 10px; color: var(--accent); font-weight: 600; text-underline-offset: 3px; }
:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
@media (max-height: 900px) { main > svg { width: 16rem; } }`;

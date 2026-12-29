'use client';

import { useRef, useState, type FormEvent } from 'react';

import { signIn } from '@/lib/my-harbour';

/** For a deployment with `HARBOUR_PASSWORD`. Whoever knows it is the harbour master. */
export function SignIn() {
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState<string>();
  const password = useRef<HTMLInputElement>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsBusy(true);
    setProblem(undefined);
    try {
      await signIn(password.current!.value);
    } catch (error) {
      setProblem((error as Error).message);
      setIsBusy(false);
      password.current?.select();
    }
  }

  return (
    <form className="mx-auto grid max-w-sm gap-4 px-4 py-12 sm:py-16" onSubmit={submit}>
      <p>
        <span className="block text-xl font-bold tracking-tight">Who is the harbour master?</span>
        <span className="text-ink-2">Sign in with the password of this deployment. No AI app knows it.</span>
      </p>
      <input type="text" autoComplete="username" value="harbour-master" readOnly hidden />
      <div>
        <label htmlFor="password" className="mb-1.5 block text-[15px] font-semibold">
          Password
        </label>
        <input id="password" ref={password} className="control" type="password" autoComplete="current-password" required />
      </div>
      {problem && (
        <p role="alert" className="text-danger">
          {problem}
        </p>
      )}
      <button type="submit" className="button-primary" disabled={isBusy}>
        {isBusy ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  );
}

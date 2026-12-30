'use client';

import { goToProvider } from '@/lib/my-house';

import { Portrait } from './portrait';
import { ProviderButton } from './provider-button';

/** With a real provider, the page knows nobody until they sign in. */
export const SignInFirst = ({ children }: { children: string }) => (
  <div className="card mx-auto grid max-w-md justify-items-center gap-3 p-8 text-center">
    <Portrait who="me" className="size-16" />
    <p className="text-xl font-bold tracking-tight">Who are you?</p>
    <p className="text-ink-2">{children}</p>
    <ProviderButton onPress={goToProvider} />
  </div>
);

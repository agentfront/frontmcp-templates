'use client';

import { useState, type FormEvent } from 'react';

import { answers, attacks, type Example } from '@/lib/examples';

/** A script to edit and send, with some that answer a question and some that try to break out. */
export function ScriptForm({ isBusy, onRun }: { isBusy: boolean; onRun: (script: string) => void }) {
  const [script, setScript] = useState(answers[0]!.script);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (script.trim()) onRun(script);
  }

  function runExample(example: Example) {
    setScript(example.script);
    onRun(example.script);
  }

  return (
    <form onSubmit={submit}>
      <label htmlFor="script-text" className="mb-1.5 block font-semibold">
        A script, as a model would send it
      </label>
      <textarea
        id="script-text"
        className="h-72 w-full resize-y rounded-[10px] border border-control bg-surface p-3.5 font-mono text-[13px] leading-relaxed whitespace-pre"
        spellCheck={false}
        maxLength={8_000}
        value={script}
        onChange={(event) => setScript(event.target.value)}
      />
      <button type="submit" className="button-primary mt-3 w-full" disabled={isBusy}>
        {isBusy ? 'Running…' : 'Run the script'}
      </button>
      <Examples title="Let it answer" examples={answers} onPick={runExample} />
      <Examples title="Or try to break it" examples={attacks} onPick={runExample} />
    </form>
  );
}

function Examples({ title, examples, onPick }: { title: string; examples: Example[]; onPick: (example: Example) => void }) {
  return (
    <fieldset className="mt-5">
      <legend className="mb-2 text-[15px] font-semibold">{title}</legend>
      <div className="flex flex-wrap gap-2">
        {examples.map((example) => (
          <button
            key={example.name}
            type="button"
            className="min-h-11 rounded-full border border-line-strong px-4 text-[15px] hover:border-accent hover:text-accent"
            onClick={() => onPick(example)}
          >
            {example.name}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

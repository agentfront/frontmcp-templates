'use client';

import { useRef, useState, type FormEvent } from 'react';

import { readArguments, type ToolField, type ToolInfo } from '@/lib/tool-info';

interface ToolListProps {
  tools: ToolInfo[];
  isBusy: boolean;
  /** Values that are known already, by the name of the field. */
  known: Record<string, string | undefined>;
  onCall: (tool: ToolInfo, input: Record<string, unknown>) => void;
}

export function ToolList({ tools, isBusy, known, onCall }: ToolListProps) {
  const [open, setOpen] = useState(tools[0]?.name);

  if (tools.length === 0) {
    return (
      <p>
        This server has no tools yet. Add one in <code className="font-mono text-sm">mcp/tools</code>, and list it in{' '}
        <code className="font-mono text-sm">mcp/server.ts</code>.
      </p>
    );
  }

  return (
    <>
      <ul className="border-b border-line">
        {tools.map((tool) => (
          <li key={tool.name} className="border-t border-line">
            <button
              type="button"
              aria-expanded={tool.name === open}
              className="group w-full py-3.5 text-left"
              onClick={() => setOpen(tool.name)}
            >
              <span className="block font-mono font-semibold group-hover:text-accent group-aria-expanded:text-accent">{tool.name}</span>
              <span className="mt-0.5 block text-[15px] whitespace-pre-line text-muted">{tool.description}</span>
            </button>
            {tool.name === open && <ToolForm tool={tool} isBusy={isBusy} known={known} onCall={onCall} />}
          </li>
        ))}
      </ul>
    </>
  );
}

function ToolForm({ tool, isBusy, known, onCall }: Omit<ToolListProps, 'tools'> & { tool: ToolInfo }) {
  const [problem, setProblem] = useState<string>();
  const form = useRef<HTMLFormElement>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      onCall(tool, readArguments(tool.fields, new FormData(event.currentTarget)));
      setProblem(undefined);
    } catch (error) {
      setProblem((error as Error).message);
    }
  }

  function useExample(field: ToolField, example: string) {
    const input = form.current?.elements.namedItem(field.name) as HTMLInputElement;
    input.value = example;
    form.current?.requestSubmit();
  }

  return (
    <form ref={form} className="grid gap-4 pb-5" onSubmit={submit}>
      {tool.fields.map((field) => (
        <div key={field.name}>
          <label htmlFor={`${tool.name}-${field.name}`} className="mb-1.5 block text-[15px]">
            <span className="font-semibold">{field.name}</span>
            {field.description && <span className="text-muted"> {field.description}</span>}
          </label>
          <FieldInput key={known[field.name]} id={`${tool.name}-${field.name}`} field={field} known={known[field.name]} />
          {field.examples.length > 1 && field.choices.length === 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {field.examples.map((example) => (
                <button
                  key={example}
                  type="button"
                  className="min-h-11 rounded-full border border-line px-4 font-mono text-sm hover:border-accent hover:text-accent"
                  onClick={() => useExample(field, example)}
                >
                  <span className="sr-only">Call with </span>
                  {example}
                </button>
              ))}
            </div>
          )}
        </div>
      ))}
      {problem && (
        <p role="alert" className="text-danger">
          {problem}
        </p>
      )}
      <button type="submit" className="button-primary" disabled={isBusy}>
        {isBusy ? 'Calling…' : `Call ${tool.name}`}
      </button>
    </form>
  );
}

function FieldInput({ id, field, known }: { id: string; field: ToolField; known?: string }) {
  const shared = { id, name: field.name, required: field.isRequired, className: 'control' };
  const choices = field.kind === 'yes-no' ? ['yes', 'no'] : field.choices;

  if (choices.length > 0) {
    return (
      <select {...shared} defaultValue={field.examples[0] ?? (field.isRequired ? field.choices[0] : '')}>
        <option value="">{field.isRequired ? 'Choose one' : 'Leave out'}</option>
        {choices.map((choice) => (
          <option key={choice} value={choice}>
            {field.kind === 'yes-no' ? { yes: 'Yes', no: 'No' }[choice] : choice}
          </option>
        ))}
      </select>
    );
  }
  if (field.kind === 'json') return <textarea {...shared} rows={3} spellCheck={false} placeholder="JSON" />;
  return (
    <input
      {...shared}
      type={field.kind}
      step={field.kind === 'number' ? 'any' : undefined}
      defaultValue={known ?? field.examples[0]}
      pattern={field.pattern}
      title={field.description}
      autoComplete="off"
      spellCheck={false}
    />
  );
}

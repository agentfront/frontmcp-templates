import { describe, expect, it } from 'vitest';

import { describeTool, readArguments } from '@/lib/tool-info';

const tool = describeTool({
  name: 'book',
  inputSchema: {
    type: 'object',
    required: ['city'],
    properties: {
      city: { type: 'string', examples: ['Haifa'] },
      nights: { type: 'integer' },
      room: { type: 'string', enum: ['single', 'double'] },
      breakfast: { type: 'boolean' },
      guests: { type: 'array', items: { type: 'string' } },
    },
  },
});

function fill(values: Record<string, string>): FormData {
  const form = new FormData();
  for (const [name, value] of Object.entries(values)) form.set(name, value);
  return form;
}

describe('the form of a tool', () => {
  it('has a field for every input', () => {
    expect(tool.fields.map(({ name, kind }) => [name, kind])).toEqual([
      ['city', 'text'],
      ['nights', 'number'],
      ['room', 'choice'],
      ['breakfast', 'yes-no'],
      ['guests', 'json'],
    ]);
    expect(tool.fields[0]).toMatchObject({ isRequired: true, examples: ['Haifa'] });
  });

  it('sends each value as the type the tool expects, and leaves out what is empty', () => {
    const form = fill({ city: 'Haifa', nights: '2', room: '', breakfast: 'no', guests: '["Maya"]' });
    expect(readArguments(tool.fields, form)).toEqual({ city: 'Haifa', nights: 2, breakfast: false, guests: ['Maya'] });
  });

  it('says which field is not JSON', () => {
    expect(() => readArguments(tool.fields, fill({ guests: 'Maya' }))).toThrow('"guests" must be JSON.');
  });
});

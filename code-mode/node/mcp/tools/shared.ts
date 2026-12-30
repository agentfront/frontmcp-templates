import { z } from '@frontmcp/sdk';

import { CROPS, crops, type CropName, type Field } from '../farm';

/** For every tool that only reads. A chat app may then call it without asking the person first. */
export const READ_ONLY = { readOnlyHint: true, openWorldHint: false } as const;

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;
export type Day = (typeof DAYS)[number];

export const fieldInput = { fieldId: z.string().describe('Field id, like F-1. list_fields has them') };
export const cropInput = { crop: z.enum(CROPS).describe('Name of the crop') };
export const idInput = (kind: string, example: string) => ({ id: z.string().describe(`${kind} id, like ${example}`) });

export const missing = (kind: string, id: string, tool: string) => `There is no ${kind} ${id}. Call ${tool} to see the ones there are.`;

export const describeField = ({ id, name, crop, hectares }: Field) => ({ id, name, crop, hectares });
export const describeCrop = (name: CropName) => ({ name, ...crops[name] });

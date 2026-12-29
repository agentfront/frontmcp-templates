import { Tool, ToolContext, z } from '@frontmcp/sdk';

import { crops, fields, plotsOf, silos } from '../farm';
import { fieldInput, idInput, missing, READ_ONLY } from './shared';

const silo = z.object({ id: z.string(), name: z.string(), crop: z.string(), tonnes: z.number(), capacityTonnes: z.number() });

@Tool({
  name: 'get_harvest_month',
  description: 'Get the month one field is harvested.',
  inputSchema: fieldInput,
  outputSchema: { fieldId: z.string(), month: z.string() },
  annotations: READ_ONLY,
})
class GetHarvestMonthTool extends ToolContext {
  async execute({ fieldId }: { fieldId: string }) {
    const field = fields.find(({ id }) => id === fieldId) ?? this.fail(missing('field', fieldId, 'list_fields'));
    return { fieldId, month: crops[field.crop].harvest };
  }
}

@Tool({
  name: 'get_sample_plots',
  description: 'Get what the sample plots of one field gave this season, in tonnes for each hectare. Their average is the best guess for the field.',
  inputSchema: fieldInput,
  outputSchema: { fieldId: z.string(), plots: z.array(z.object({ plot: z.number(), tonnesPerHectare: z.number() })) },
  annotations: READ_ONLY,
})
class GetSamplePlotsTool extends ToolContext {
  async execute({ fieldId }: { fieldId: string }) {
    const field = fields.find(({ id }) => id === fieldId) ?? this.fail(missing('field', fieldId, 'list_fields'));
    return { fieldId, plots: plotsOf(field) };
  }
}

@Tool({
  name: 'get_last_harvest',
  description: 'Get the harvest of one field last year, in tonnes.',
  inputSchema: fieldInput,
  outputSchema: { fieldId: z.string(), tonnes: z.number() },
  annotations: READ_ONLY,
})
class GetLastHarvestTool extends ToolContext {
  async execute({ fieldId }: { fieldId: string }) {
    const field = fields.find(({ id }) => id === fieldId) ?? this.fail(missing('field', fieldId, 'list_fields'));
    return { fieldId, tonnes: Math.round(field.hectares * crops[field.crop].tonnesPerHectare * 0.94) };
  }
}

@Tool({
  name: 'list_silos',
  description: 'List the silos, with what is in them and how much more they hold.',
  inputSchema: {},
  outputSchema: { silos: z.array(silo) },
  annotations: READ_ONLY,
})
class ListSilosTool extends ToolContext {
  async execute() {
    return { silos };
  }
}

@Tool({
  name: 'get_silo',
  description: 'Get one silo.',
  inputSchema: idInput('Silo', 'S-1'),
  outputSchema: silo.shape,
  annotations: READ_ONLY,
})
class GetSiloTool extends ToolContext {
  async execute({ id }: { id: string }) {
    return silos.find((candidate) => candidate.id === id) ?? this.fail(missing('silo', id, 'list_silos'));
  }
}

export const harvestTools = [GetHarvestMonthTool, GetSamplePlotsTool, GetLastHarvestTool, ListSilosTool, GetSiloTool];

import { Tool, ToolContext, z } from '@frontmcp/sdk';

import { fields, pumps, tank } from '../farm';
import { fieldInput, idInput, missing, READ_ONLY } from './shared';

const pump = z.object({ id: z.string(), name: z.string(), litresPerMinute: z.number(), isRunning: z.boolean() });

@Tool({
  name: 'get_water_tank',
  description: 'Read how full the water tank is, in litres and percent.',
  inputSchema: {},
  outputSchema: { litres: z.number(), capacityLitres: z.number(), percent: z.number() },
  annotations: READ_ONLY,
})
class GetWaterTankTool extends ToolContext {
  async execute() {
    return { ...tank, percent: Math.round((tank.litres / tank.capacityLitres) * 100) };
  }
}

@Tool({
  name: 'list_pumps',
  description: 'List the water pumps, and which ones are running.',
  inputSchema: {},
  outputSchema: { pumps: z.array(pump) },
  annotations: READ_ONLY,
})
class ListPumpsTool extends ToolContext {
  async execute() {
    return { pumps };
  }
}

@Tool({
  name: 'get_pump',
  description: 'Get one water pump.',
  inputSchema: idInput('Pump', 'P-1'),
  outputSchema: pump.shape,
  annotations: READ_ONLY,
})
class GetPumpTool extends ToolContext {
  async execute({ id }: { id: string }) {
    return pumps.find((candidate) => candidate.id === id) ?? this.fail(missing('pump', id, 'list_pumps'));
  }
}

@Tool({
  name: 'get_watering_log',
  description: 'List when one field was watered last, and with how many litres.',
  inputSchema: fieldInput,
  outputSchema: { fieldId: z.string(), log: z.array(z.object({ daysAgo: z.number(), litres: z.number() })) },
  annotations: READ_ONLY,
})
class GetWateringLogTool extends ToolContext {
  async execute({ fieldId }: { fieldId: string }) {
    const field = fields.find(({ id }) => id === fieldId) ?? this.fail(missing('field', fieldId, 'list_fields'));
    return { fieldId, log: [2, 6, 9].map((daysAgo) => ({ daysAgo, litres: field.hectares * 9_000 })) };
  }
}

@Tool({
  name: 'get_water_price',
  description: 'Get the price of a thousand litres of water, in euros.',
  inputSchema: {},
  outputSchema: { eurosPerThousandLitres: z.number() },
  annotations: READ_ONLY,
})
class GetWaterPriceTool extends ToolContext {
  async execute() {
    return { eurosPerThousandLitres: 0.42 };
  }
}

export const waterTools = [GetWaterTankTool, ListPumpsTool, GetPumpTool, GetWateringLogTool, GetWaterPriceTool];

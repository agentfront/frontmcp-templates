import { Tool, ToolContext, z } from '@frontmcp/sdk';

import { fields, moistureOf } from '../farm';
import { fieldInput, missing, READ_ONLY } from './shared';

@Tool({
  name: 'get_soil_moisture',
  description: 'Read the soil moisture of one field, in percent, every 15 minutes of the last day.',
  inputSchema: fieldInput,
  outputSchema: { fieldId: z.string(), readings: z.array(z.object({ time: z.string(), percent: z.number() })) },
  annotations: READ_ONLY,
})
class GetSoilMoistureTool extends ToolContext {
  async execute({ fieldId }: { fieldId: string }) {
    const field = fields.find(({ id }) => id === fieldId) ?? this.fail(missing('field', fieldId, 'list_fields'));
    return { fieldId, readings: moistureOf(field) };
  }
}

@Tool({
  name: 'get_soil_temperature',
  description: 'Read the soil temperature of one field, in degrees Celsius.',
  inputSchema: fieldInput,
  outputSchema: { fieldId: z.string(), celsius: z.number() },
  annotations: READ_ONLY,
})
class GetSoilTemperatureTool extends ToolContext {
  async execute({ fieldId }: { fieldId: string }) {
    const field = fields.find(({ id }) => id === fieldId) ?? this.fail(missing('field', fieldId, 'list_fields'));
    return { fieldId, celsius: { clay: 11, loam: 12, sand: 14 }[field.soil] };
  }
}

@Tool({
  name: 'get_soil_nutrients',
  description: 'Get the last lab result of one field: nitrogen, phosphorus and potassium, in milligrams for each kilogram.',
  inputSchema: fieldInput,
  outputSchema: { fieldId: z.string(), nitrogen: z.number(), phosphorus: z.number(), potassium: z.number() },
  annotations: READ_ONLY,
})
class GetSoilNutrientsTool extends ToolContext {
  async execute({ fieldId }: { fieldId: string }) {
    const field = fields.find(({ id }) => id === fieldId) ?? this.fail(missing('field', fieldId, 'list_fields'));
    return { fieldId, nitrogen: 20 + field.moisture, phosphorus: 12 + field.hectares, potassium: 90 + field.moisture * 2 };
  }
}

@Tool({
  name: 'get_soil_acidity',
  description: 'Get the pH of the soil of one field.',
  inputSchema: fieldInput,
  outputSchema: { fieldId: z.string(), ph: z.number() },
  annotations: READ_ONLY,
})
class GetSoilAcidityTool extends ToolContext {
  async execute({ fieldId }: { fieldId: string }) {
    const field = fields.find(({ id }) => id === fieldId) ?? this.fail(missing('field', fieldId, 'list_fields'));
    return { fieldId, ph: { clay: 7.1, loam: 6.6, sand: 5.9 }[field.soil] };
  }
}

@Tool({
  name: 'list_soil_sensors',
  description: 'List the soil sensors, with the field each one is in and how full its battery is.',
  inputSchema: {},
  outputSchema: { sensors: z.array(z.object({ id: z.string(), fieldId: z.string(), batteryPercent: z.number() })) },
  annotations: READ_ONLY,
})
class ListSoilSensorsTool extends ToolContext {
  async execute() {
    return { sensors: fields.map(({ id, hectares }, index) => ({ id: `N-${index + 1}`, fieldId: id, batteryPercent: 100 - hectares * 3 })) };
  }
}

export const soilTools = [GetSoilMoistureTool, GetSoilTemperatureTool, GetSoilNutrientsTool, GetSoilAcidityTool, ListSoilSensorsTool];

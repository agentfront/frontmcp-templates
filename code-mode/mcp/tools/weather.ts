import { Tool, ToolContext, z } from '@frontmcp/sdk';

import { nights } from '../farm';
import { READ_ONLY } from './shared';

const nightsInput = { nights: z.number().int().min(1).max(3).describe('How many nights, from tonight') };

@Tool({
  name: 'get_rain_forecast',
  description: 'Get the rain expected in the coming nights, in millimetres.',
  inputSchema: nightsInput,
  outputSchema: { nights: z.array(z.object({ night: z.string(), rainMillimetres: z.number() })) },
  annotations: READ_ONLY,
})
class GetRainForecastTool extends ToolContext {
  async execute({ nights: count }: { nights: number }) {
    return { nights: nights.slice(0, count).map(({ night, rainMillimetres }) => ({ night, rainMillimetres })) };
  }
}

@Tool({
  name: 'get_frost_risk',
  description: 'Get the lowest temperature of the coming nights, in degrees Celsius, and whether frost is likely.',
  inputSchema: nightsInput,
  outputSchema: { nights: z.array(z.object({ night: z.string(), lowest: z.number(), isFrostLikely: z.boolean() })) },
  annotations: READ_ONLY,
})
class GetFrostRiskTool extends ToolContext {
  async execute({ nights: count }: { nights: number }) {
    return { nights: nights.slice(0, count).map(({ night, lowest }) => ({ night, lowest, isFrostLikely: lowest <= 2 })) };
  }
}

@Tool({
  name: 'get_wind_forecast',
  description: 'Get the wind expected in the coming nights, in kilometres an hour.',
  inputSchema: nightsInput,
  outputSchema: { nights: z.array(z.object({ night: z.string(), kilometresPerHour: z.number() })) },
  annotations: READ_ONLY,
})
class GetWindForecastTool extends ToolContext {
  async execute({ nights: count }: { nights: number }) {
    return { nights: nights.slice(0, count).map(({ night, wind }) => ({ night, kilometresPerHour: wind })) };
  }
}

@Tool({
  name: 'get_sun_times',
  description: 'Get when the sun rises and sets today.',
  inputSchema: {},
  outputSchema: { sunrise: z.string(), sunset: z.string() },
  annotations: READ_ONLY,
})
class GetSunTimesTool extends ToolContext {
  async execute() {
    return { sunrise: '05:52', sunset: '21:18' };
  }
}

@Tool({
  name: 'get_air_now',
  description: 'Read the weather station: temperature in degrees Celsius and humidity in percent, right now.',
  inputSchema: {},
  outputSchema: { celsius: z.number(), humidityPercent: z.number() },
  annotations: READ_ONLY,
})
class GetAirNowTool extends ToolContext {
  async execute() {
    return { celsius: 19, humidityPercent: 58 };
  }
}

export const weatherTools = [GetRainForecastTool, GetFrostRiskTool, GetWindForecastTool, GetSunTimesTool, GetAirNowTool];

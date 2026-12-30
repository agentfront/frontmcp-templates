import { fieldsTools } from './fields';
import { harvestTools } from './harvest';
import { machinesTools } from './machines';
import { marketTools } from './market';
import { soilTools } from './soil';
import { StartWateringTool } from './start-watering';
import { teamTools } from './team';
import { waterTools } from './water';
import { weatherTools } from './weather';

export const tools = [
  ...fieldsTools,
  ...soilTools,
  ...weatherTools,
  ...waterTools,
  ...machinesTools,
  ...harvestTools,
  ...marketTools,
  ...teamTools,
  StartWateringTool,
];

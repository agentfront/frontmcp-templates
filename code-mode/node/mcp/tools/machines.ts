import { Tool, ToolContext, z } from '@frontmcp/sdk';

import { machines, repairs } from '../farm';
import { DAYS, idInput, missing, READ_ONLY, type Day } from './shared';

const machine = z.object({ id: z.string(), name: z.string(), kind: z.string() });
const machineInput = idInput('Machine', 'M-1');

@Tool({
  name: 'list_machines',
  description: 'List the tractors and other machines.',
  inputSchema: {},
  outputSchema: { machines: z.array(machine) },
  annotations: READ_ONLY,
})
class ListMachinesTool extends ToolContext {
  async execute() {
    return { machines: machines.map(({ id, name, kind }) => ({ id, name, kind })) };
  }
}

@Tool({
  name: 'get_fuel_level',
  description: 'Read how full the fuel tank of one machine is, in percent.',
  inputSchema: machineInput,
  outputSchema: { id: z.string(), fuelPercent: z.number() },
  annotations: READ_ONLY,
})
class GetFuelLevelTool extends ToolContext {
  async execute({ id }: { id: string }) {
    const found = machines.find((candidate) => candidate.id === id) ?? this.fail(missing('machine', id, 'list_machines'));
    return { id, fuelPercent: found.fuelPercent };
  }
}

@Tool({
  name: 'get_machine_schedule',
  description: 'List the days one machine is in use this week.',
  inputSchema: machineInput,
  outputSchema: { id: z.string(), busyOn: z.array(z.string()) },
  annotations: READ_ONLY,
})
class GetMachineScheduleTool extends ToolContext {
  async execute({ id }: { id: string }) {
    const found = machines.find((candidate) => candidate.id === id) ?? this.fail(missing('machine', id, 'list_machines'));
    return { id, busyOn: found.busyOn };
  }
}

@Tool({
  name: 'find_free_machines',
  description: 'List the machines nobody uses on one day.',
  inputSchema: { day: z.enum(DAYS).describe('Day of this week') },
  outputSchema: { machines: z.array(machine) },
  annotations: READ_ONLY,
})
class FindFreeMachinesTool extends ToolContext {
  async execute({ day }: { day: Day }) {
    const free = machines.filter(({ busyOn }) => !busyOn.includes(day));
    return { machines: free.map(({ id, name, kind }) => ({ id, name, kind })) };
  }
}

@Tool({
  name: 'list_repairs',
  description: 'List the repairs, done and still to do.',
  inputSchema: {},
  outputSchema: { repairs: z.array(z.object({ id: z.string(), machineId: z.string(), problem: z.string(), isDone: z.boolean() })) },
  annotations: READ_ONLY,
})
class ListRepairsTool extends ToolContext {
  async execute() {
    return { repairs };
  }
}

export const machinesTools = [ListMachinesTool, GetFuelLevelTool, GetMachineScheduleTool, FindFreeMachinesTool, ListRepairsTool];

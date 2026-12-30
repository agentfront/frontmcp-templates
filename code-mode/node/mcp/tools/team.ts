import { Tool, ToolContext, z } from '@frontmcp/sdk';

import { people, tasks } from '../farm';
import { DAYS, idInput, missing, READ_ONLY, type Day } from './shared';

const person = z.object({ id: z.string(), name: z.string(), role: z.string() });
const task = z.object({ id: z.string(), title: z.string(), personId: z.string(), isDone: z.boolean() });

@Tool({
  name: 'list_people',
  description: 'List who works on the farm, and what they do.',
  inputSchema: {},
  outputSchema: { people: z.array(person) },
  annotations: READ_ONLY,
})
class ListPeopleTool extends ToolContext {
  async execute() {
    return { people: people.map(({ id, name, role }) => ({ id, name, role })) };
  }
}

@Tool({
  name: 'get_work_days',
  description: 'List the days one person works this week.',
  inputSchema: idInput('Person', 'E-1'),
  outputSchema: { id: z.string(), worksOn: z.array(z.string()) },
  annotations: READ_ONLY,
})
class GetWorkDaysTool extends ToolContext {
  async execute({ id }: { id: string }) {
    const found = people.find((candidate) => candidate.id === id) ?? this.fail(missing('person', id, 'list_people'));
    return { id, worksOn: found.worksOn };
  }
}

@Tool({
  name: 'find_who_works',
  description: 'List the people who work on one day.',
  inputSchema: { day: z.enum(DAYS).describe('Day of this week') },
  outputSchema: { people: z.array(person) },
  annotations: READ_ONLY,
})
class FindWhoWorksTool extends ToolContext {
  async execute({ day }: { day: Day }) {
    const working = people.filter(({ worksOn }) => worksOn.includes(day));
    return { people: working.map(({ id, name, role }) => ({ id, name, role })) };
  }
}

@Tool({
  name: 'list_tasks',
  description: 'List the tasks on the board, done and still to do.',
  inputSchema: {},
  outputSchema: { tasks: z.array(task) },
  annotations: READ_ONLY,
})
class ListTasksTool extends ToolContext {
  async execute() {
    return { tasks };
  }
}

@Tool({
  name: 'get_task',
  description: 'Get one task.',
  inputSchema: idInput('Task', 'T-1'),
  outputSchema: task.shape,
  annotations: READ_ONLY,
})
class GetTaskTool extends ToolContext {
  async execute({ id }: { id: string }) {
    return tasks.find((candidate) => candidate.id === id) ?? this.fail(missing('task', id, 'list_tasks'));
  }
}

export const teamTools = [ListPeopleTool, GetWorkDaysTool, FindWhoWorksTool, ListTasksTool, GetTaskTool];

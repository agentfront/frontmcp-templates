import { Tool, ToolContext, z } from '@frontmcp/sdk';

import { CROPS, fields, type CropName } from '../farm';
import { cropInput, describeCrop, describeField, fieldInput, missing, READ_ONLY } from './shared';

const field = z.object({ id: z.string(), name: z.string(), crop: z.string(), hectares: z.number() });

@Tool({
  name: 'list_fields',
  description: 'List every field with its crop and its size in hectares.',
  inputSchema: {},
  outputSchema: { fields: z.array(field) },
  annotations: READ_ONLY,
})
class ListFieldsTool extends ToolContext {
  async execute() {
    return { fields: fields.map(describeField) };
  }
}

@Tool({
  name: 'get_field',
  description: 'Get one field: its crop, size and kind of soil.',
  inputSchema: fieldInput,
  outputSchema: { ...field.shape, soil: z.string() },
  annotations: READ_ONLY,
})
class GetFieldTool extends ToolContext {
  async execute({ fieldId }: { fieldId: string }) {
    const field = fields.find(({ id }) => id === fieldId) ?? this.fail(missing('field', fieldId, 'list_fields'));
    return { ...describeField(field), soil: field.soil };
  }
}

@Tool({
  name: 'find_fields_by_crop',
  description: 'List the fields that grow one crop.',
  inputSchema: cropInput,
  outputSchema: { fields: z.array(field) },
  annotations: READ_ONLY,
})
class FindFieldsByCropTool extends ToolContext {
  async execute({ crop }: { crop: CropName }) {
    return { fields: fields.filter((candidate) => candidate.crop === crop).map(describeField) };
  }
}

@Tool({
  name: 'list_crops',
  description: 'List the names of the crops the farm grows.',
  inputSchema: {},
  outputSchema: { crops: z.array(z.string()) },
  annotations: READ_ONLY,
})
class ListCropsTool extends ToolContext {
  async execute() {
    return { crops: [...CROPS] };
  }
}

@Tool({
  name: 'get_crop',
  description: 'Get one crop: the least soil moisture it needs in percent, its usual yield, price, and when it is sown and harvested.',
  inputSchema: cropInput,
  outputSchema: { name: z.string(), minMoisture: z.number(), tonnesPerHectare: z.number(), pricePerTonne: z.number(), sown: z.string(), harvest: z.string() },
  annotations: READ_ONLY,
})
class GetCropTool extends ToolContext {
  async execute({ crop }: { crop: CropName }) {
    return describeCrop(crop);
  }
}

export const fieldsTools = [ListFieldsTool, GetFieldTool, FindFieldsByCropTool, ListCropsTool, GetCropTool];

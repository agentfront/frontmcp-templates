import { Tool, ToolContext, z } from '@frontmcp/sdk';

import { buyers, contracts, crops, type CropName } from '../farm';
import { cropInput, idInput, missing, READ_ONLY } from './shared';

const buyer = z.object({ id: z.string(), name: z.string(), buys: z.string(), city: z.string() });

@Tool({
  name: 'get_market_price',
  description: 'Get the price of one crop today, in euros for each tonne.',
  inputSchema: cropInput,
  outputSchema: { crop: z.string(), eurosPerTonne: z.number() },
  annotations: READ_ONLY,
})
class GetMarketPriceTool extends ToolContext {
  async execute({ crop }: { crop: CropName }) {
    return { crop, eurosPerTonne: crops[crop].pricePerTonne };
  }
}

@Tool({
  name: 'get_price_history',
  description: 'Get the price of one crop in each of the last six months, in euros for each tonne.',
  inputSchema: cropInput,
  outputSchema: { crop: z.string(), months: z.array(z.object({ monthsAgo: z.number(), eurosPerTonne: z.number() })) },
  annotations: READ_ONLY,
})
class GetPriceHistoryTool extends ToolContext {
  async execute({ crop }: { crop: CropName }) {
    const { pricePerTonne } = crops[crop];
    const months = [6, 5, 4, 3, 2, 1].map((monthsAgo) => ({ monthsAgo, eurosPerTonne: pricePerTonne - monthsAgo * 3 }));
    return { crop, months };
  }
}

@Tool({
  name: 'list_buyers',
  description: 'List the companies that buy from the farm.',
  inputSchema: {},
  outputSchema: { buyers: z.array(buyer) },
  annotations: READ_ONLY,
})
class ListBuyersTool extends ToolContext {
  async execute() {
    return { buyers };
  }
}

@Tool({
  name: 'get_buyer',
  description: 'Get one buyer.',
  inputSchema: idInput('Buyer', 'B-1'),
  outputSchema: buyer.shape,
  annotations: READ_ONLY,
})
class GetBuyerTool extends ToolContext {
  async execute({ id }: { id: string }) {
    return buyers.find((candidate) => candidate.id === id) ?? this.fail(missing('buyer', id, 'list_buyers'));
  }
}

@Tool({
  name: 'list_contracts',
  description: 'List what the farm has promised to deliver: the buyer, crop, tonnes and month.',
  inputSchema: {},
  outputSchema: { contracts: z.array(z.object({ id: z.string(), buyerId: z.string(), crop: z.string(), tonnes: z.number(), dueIn: z.string() })) },
  annotations: READ_ONLY,
})
class ListContractsTool extends ToolContext {
  async execute() {
    return { contracts };
  }
}

export const marketTools = [GetMarketPriceTool, GetPriceHistoryTool, ListBuyersTool, GetBuyerTool, ListContractsTool];

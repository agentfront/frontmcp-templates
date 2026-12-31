interface Page<Item> {
  data: Item[];
  cursor: string | null;
  hasMore: boolean;
}

/** Reads a list of the engine page after page, to its end or until `isEnough`. */
export async function readPages<Item>(list: (cursor?: string) => Promise<Page<Item>>, isEnough: (items: Item[]) => boolean = () => false): Promise<Item[]> {
  const items: Item[] = [];
  let cursor: string | undefined;
  do {
    const page = await list(cursor);
    items.push(...page.data);
    cursor = (page.hasMore && page.cursor) || undefined;
  } while (cursor && !isEnough(items));
  return items;
}

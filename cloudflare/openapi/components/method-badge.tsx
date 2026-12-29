import type { ApiOperation } from '@/lib/api-operations';

const COLORS = { GET: 'bg-get', POST: 'bg-post', DELETE: 'bg-delete' };

export function MethodBadge({ method }: { method: ApiOperation['method'] }) {
  return (
    <span className={`inline-block w-[4.1rem] rounded-md py-0.5 text-center font-mono text-[13px] font-semibold text-on-method ${COLORS[method]}`}>
      {method}
    </span>
  );
}

import { createHandlers } from '@/api/handlers';
import { rescueService } from '@/app/api/_service';

const handlers = createHandlers(rescueService);

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return handlers.getJob(req, id);
}

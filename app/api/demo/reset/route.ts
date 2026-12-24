import { createHandlers } from '@/api/handlers';
import { rescueService } from '@/app/api/_service';

const handlers = createHandlers(rescueService);

export async function POST() {
  return handlers.resetDemo();
}

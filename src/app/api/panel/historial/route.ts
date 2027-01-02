import { errorResponse, json } from "@/lib/api";
import { listNovedades } from "@/lib/novedades";
import { requirePanel } from "@/lib/panel-auth";

export async function GET(req: Request) {
  const who = await requirePanel(req);
  if (who instanceof Response) return who;
  try {
    return json({ items: await listNovedades() });
  } catch (err) {
    return errorResponse(err);
  }
}

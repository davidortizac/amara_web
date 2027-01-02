import { json } from "@/lib/api";
import { clearSession, requirePanel } from "@/lib/panel-auth";

export async function POST(req: Request) {
  const who = await requirePanel(req);
  if (who instanceof Response && who.status !== 401) return who;
  const res = json({ ok: true });
  res.headers.append("Set-Cookie", clearSession());
  return res;
}

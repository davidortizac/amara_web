import { json } from "@/lib/api";
import { quote } from "@/lib/pricing";

export async function GET(req: Request) {
  const ids = (new URL(req.url).searchParams.get("services") ?? "").split(",").filter(Boolean);
  return json(quote(ids));
}

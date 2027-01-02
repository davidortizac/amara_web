import { limited } from "@/lib/api";
import { finishLogin } from "@/lib/panel-auth";

export async function GET(req: Request) {
  return (await limited(req, "account")) ?? finishLogin(req);
}

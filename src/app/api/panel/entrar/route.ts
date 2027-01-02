import { BUSINESS } from "@/content/business";
import { limited, originOf } from "@/lib/api";
import { DEV_LOGIN, redirectTo, sessionCookie, startLogin } from "@/lib/panel-auth";

export async function GET(req: Request) {
  const blocked = await limited(req, "account");
  if (blocked) return blocked;
  if (DEV_LOGIN && new URL(req.url).searchParams.has("prueba")) {
    return redirectTo(`${originOf(req)}/panel`, [sessionCookie(BUSINESS.email)]);
  }
  return startLogin(req);
}

import { whatsappLink } from "@/content/business";
import { planContents, planListPrice, planSavings, type Plan } from "@/content/plans";
import { formatCOP } from "@/lib/pricing";
import { WhatsApp } from "./icons";

export function PlanCard({ plan }: { plan: Plan }) {
  return (
    <article className="flex h-full flex-col rounded-[28px] bg-white p-7 ring-1 ring-sand-200">
      <h3 className="text-2xl leading-tight">{plan.name}</h3>
      <p className="mt-3 text-sm leading-relaxed text-ink-soft">{plan.description}</p>
      <p className="mt-4 text-sm text-wine-800">Incluye {planContents(plan)}.</p>
      <div className="mt-auto pt-6">
        <p className="font-sans font-semibold text-3xl text-wine-800">{formatCOP(plan.price)}</p>
        <p className="mt-1 text-sm text-ink-soft">
          <s>{formatCOP(planListPrice(plan))}</s> · ahorras {formatCOP(planSavings(plan))}
        </p>
        <a
          href={whatsappLink(`Hola AMARA, quiero información del plan ${plan.name} (${formatCOP(plan.price)}).`)}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-ghost mt-5 w-full"
        >
          <WhatsApp className="h-4 w-4" /> Quiero este plan
        </a>
      </div>
    </article>
  );
}

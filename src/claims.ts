/** Reclamos de clientes que gestiona el equipo de Yapita. */
export type ClaimStatus = "open" | "in_review" | "resolved" | "rejected";

export interface ClaimMessage {
  id: string;
  authorType: "customer" | "business" | "platform";
  author: string;
  body: string | null;
  statusFrom: ClaimStatus | null;
  statusTo: ClaimStatus | null;
  createdAt: string;
}

export interface Claim {
  id: string;
  publicCode: string;
  subject: "movement" | "visit" | "general";
  category: string;
  status: ClaimStatus;
  description: string;
  photoUrl: string | null;
  visitedAt: string | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  business: { id: string; displayName: string };
  location: { id: string; name: string } | null;
  movement: {
    id: string;
    type: string;
    unitType: string;
    unitsDelta: number;
    occurredAt: string;
  } | null;
  customer?: { publicCode: string; fullName: string };
  messageCount: number;
  messages?: ClaimMessage[];
}

export const CLAIM_STATUS_LABELS: Record<ClaimStatus, string> = {
  open: "Abierto",
  in_review: "En revisión",
  resolved: "Resuelto",
  rejected: "Rechazado",
};

export const CLAIM_CATEGORY_LABELS: Record<string, string> = {
  missing_credit: "No le acreditaron",
  wrong_amount: "Le acreditaron mal",
  redemption: "Problema con un canje",
  reversal: "Reverso",
  expiration: "Vencimiento de saldo",
  other: "Otro",
};

/** Mismos cambios de estado que permite el backend. */
const TRANSITIONS: Record<ClaimStatus, ClaimStatus[]> = {
  open: ["in_review", "resolved", "rejected"],
  in_review: ["open", "resolved", "rejected"],
  resolved: ["in_review"],
  rejected: ["in_review"],
};

export function nextStatuses(status: ClaimStatus) {
  return TRANSITIONS[status];
}

const laPaz = (value: string) =>
  new Date(value).toLocaleDateString("es-BO", { timeZone: "America/La_Paz" });

/** Qué reclama el cliente, en una línea. */
export function claimSubjectText(
  claim: Pick<Claim, "subject" | "movement" | "visitedAt">,
) {
  if (claim.subject === "movement" && claim.movement) {
    const unit = claim.movement.unitType === "points" ? "pts" : "sellos";
    const sign = claim.movement.unitsDelta > 0 ? "+" : "";
    return `Movimiento de ${sign}${claim.movement.unitsDelta} ${unit} del ${laPaz(claim.movement.occurredAt)}`;
  }
  if (claim.subject === "visit" && claim.visitedAt) {
    return `Visita del ${laPaz(claim.visitedAt)} sin acreditar`;
  }
  return "Reclamo general";
}

/** Texto del historial: la respuesta y/o el cambio de estado. */
export function messageStatusText(message: Pick<ClaimMessage, "statusFrom" | "statusTo">) {
  if (!message.statusTo) return null;
  const from = message.statusFrom ? CLAIM_STATUS_LABELS[message.statusFrom] : "—";
  return `Estado: ${from} → ${CLAIM_STATUS_LABELS[message.statusTo]}`;
}

/** Se puede enviar si hay texto o un cambio de estado. */
export function canSubmitReply(body: string, status: ClaimStatus, current: ClaimStatus) {
  return body.trim().length > 0 || status !== current;
}

/** Cantidad por estado para las tarjetas de resumen. */
export function claimCounts(claims: Pick<Claim, "status">[]) {
  const counts: Record<ClaimStatus, number> = { open: 0, in_review: 0, resolved: 0, rejected: 0 };
  for (const { status } of claims) counts[status] += 1;
  return counts;
}

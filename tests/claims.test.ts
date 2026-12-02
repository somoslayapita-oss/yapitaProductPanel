import assert from "node:assert/strict";
import test from "node:test";
import { canSubmitReply, claimCounts, claimSubjectText, messageStatusText, nextStatuses } from "../src/claims.ts";

test("los cambios de estado siguen las reglas del backend", () => {
  assert.deepEqual(nextStatuses("open"), ["in_review", "resolved", "rejected"]);
  assert.deepEqual(nextStatuses("resolved"), ["in_review"]);
});

test("describe el motivo del reclamo", () => {
  assert.equal(
    claimSubjectText({ subject: "movement", visitedAt: null, movement: { id: "m", type: "earn", unitType: "points", unitsDelta: 20, occurredAt: "2026-12-01T15:00:00Z" } }),
    "Movimiento de +20 pts del 1/12/2026",
  );
  assert.equal(claimSubjectText({ subject: "general", visitedAt: null, movement: null }), "Reclamo general");
});

test("historial y envío", () => {
  assert.equal(messageStatusText({ statusFrom: "open", statusTo: "resolved" }), "Estado: Abierto → Resuelto");
  assert.equal(messageStatusText({ statusFrom: null, statusTo: null }), null);
  assert.equal(canSubmitReply("  ", "open", "open"), false);
  assert.equal(canSubmitReply("", "resolved", "open"), true);
  assert.deepEqual(claimCounts([{ status: "open" }, { status: "open" }, { status: "rejected" }]), { open: 2, in_review: 0, resolved: 0, rejected: 1 });
});

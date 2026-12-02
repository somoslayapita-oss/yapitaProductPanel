import assert from "node:assert/strict";
import test from "node:test";
import { groupLegalDocuments, isValidVersion, publishWarning, type LegalDocument } from "../src/legalDocuments.ts";

const doc = (patch: Partial<LegalDocument>): LegalDocument => ({
  id: "x", audience: "consumer", documentType: "terms", version: "1", title: "T", body: "B", contentSha256: "",
  publishedAt: null, status: "draft", createdBy: null, publishedBy: null, createdAt: "2026-12-01T00:00:00Z",
  updatedAt: "2026-12-01T00:00:00Z", acceptances: 0, ...patch,
});

test("valida el formato de versión", () => {
  assert.equal(isValidVersion("2026.1"), true);
  assert.equal(isValidVersion("-1"), false);
  assert.equal(isValidVersion("v 2"), false);
});

test("agrupa por público y tipo con la vigente aparte", () => {
  const groups = groupLegalDocuments([
    doc({ id: "a", version: "1", status: "retired", createdAt: "2026-11-01T00:00:00Z" }),
    doc({ id: "b", version: "2", status: "published", createdAt: "2026-11-15T00:00:00Z" }),
    doc({ id: "c", version: "3", createdAt: "2026-12-01T00:00:00Z" }),
  ]);
  assert.equal(groups.length, 4);
  assert.equal(groups[0].current?.id, "b");
  assert.deepEqual(groups[0].versions.map(({ id }) => id), ["c", "b", "a"]);
  assert.equal(groups[1].current, null);
});

test("avisa qué pasa al publicar", () => {
  assert.match(publishWarning(doc({ version: "3" }), { version: "2", acceptances: 40 }), /retirar la 2\. 40 aceptaciones/);
  assert.match(publishWarning(doc({ version: "1" }), null), /no se puede editar ni borrar/);
});

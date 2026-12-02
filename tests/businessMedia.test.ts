import assert from "node:assert/strict";
import test from "node:test";
import { createBusinessWithLogo } from "../src/businessMedia.ts";
import type { CreateBusinessInput } from "../src/types.ts";

const input = {
  displayName: "Comercio de prueba",
  ownerEmail: "owner@example.com",
} as CreateBusinessInput;

test("sube después de crear y reintenta solo el logo si la subida falla", async () => {
  const calls: string[] = [];
  let id: string | null = null;
  let fail = true;
  const file = new File(["logo"], "logo.png", { type: "image/png" });
  const request = async <T>(path: string, init: RequestInit): Promise<T> => {
    calls.push(path);
    if (path === "/admin/businesses") return { id: "business-id" } as T;
    assert.equal(id, "business-id");
    assert.ok(init.body instanceof FormData);
    if (fail) throw new Error("Proveedor no disponible");
    return {} as T;
  };
  await assert.rejects(
    createBusinessWithLogo(request, input, file, id, (next) => {
      id = next;
    }),
    /Proveedor no disponible/,
  );
  fail = false;
  await createBusinessWithLogo(request, input, file, id, (next) => {
    id = next;
  });
  assert.deepEqual(calls, [
    "/admin/businesses",
    "/admin/businesses/business-id/logo",
    "/admin/businesses/business-id/logo",
  ]);
});

test("permite continuar sin logo después de crear sin repetir el alta", async () => {
  let calls = 0;
  const request = async <T>(): Promise<T> => {
    calls++;
    return {} as T;
  };
  assert.equal(
    await createBusinessWithLogo(request, input, null, "existing", () => {}),
    "existing",
  );
  assert.equal(calls, 0);
});

test("un alta fallida no registra un negocio ni intenta subir el logo", async () => {
  const calls: string[] = [];
  let created = false;
  const request = async <T>(path: string): Promise<T> => {
    calls.push(path);
    throw new Error("Alta fallida");
  };
  await assert.rejects(
    createBusinessWithLogo(
      request,
      input,
      new File(["logo"], "logo.png"),
      null,
      () => {
        created = true;
      },
    ),
    /Alta fallida/,
  );
  assert.equal(created, false);
  assert.deepEqual(calls, ["/admin/businesses"]);
});

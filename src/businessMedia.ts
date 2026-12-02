import type { CreateBusinessInput } from "./types";

type Request = <T>(path: string, init: RequestInit) => Promise<T>;
export async function createBusinessWithLogo(
  request: Request,
  input: CreateBusinessInput,
  file: File | null,
  existingId: string | null,
  onCreated: (id: string) => void,
) {
  let id = existingId;
  if (!id) {
    const created = await request<{ id: string }>("/admin/businesses", {
      method: "POST",
      body: JSON.stringify({
        ...input,
        legalName: input.legalName || undefined,
        description: input.description || undefined,
        contactEmail: input.contactEmail || undefined,
        contactPhone: input.contactPhone || undefined,
        city: input.city || undefined,
        departmentCode: input.departmentCode || undefined,
      }),
    });
    id = created.id;
    onCreated(id);
  }
  if (file) {
    const body = new FormData();
    body.append("file", file);
    await request(`/admin/businesses/${encodeURIComponent(id)}/logo`, {
      method: "POST",
      body,
    });
  }
  return id;
}

import { describe, expect, it } from "vitest";
import { officialOrigin } from "@/lib/common/public-url";

describe("endereço oficial dos webhooks", () => {
  it("usa o domínio oficial, nunca a pré-visualização", () => {
    expect(officialOrigin()).toBe("https://mianota.zapyertech.com");
  });
});

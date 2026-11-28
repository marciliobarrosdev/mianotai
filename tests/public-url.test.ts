import { describe, expect, it } from "vitest";
import { officialOrigin, webhookOrigin } from "@/lib/common/public-url";

describe("endereços públicos", () => {
  it("links para pessoas usam o domínio oficial, nunca a pré-visualização", () => {
    expect(officialOrigin()).toBe("https://mianota.zapyertech.com");
  });

  it("entregas de máquina usam o endereço permanente do app publicado", () => {
    expect(webhookOrigin()).toBe(
      "https://project--f54f07b5-8433-432b-b823-85fcefad1fdc.lovable.app",
    );
  });
});

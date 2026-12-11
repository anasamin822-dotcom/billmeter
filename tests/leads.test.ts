import { beforeEach, describe, expect, it } from "vitest";
import { parseLead } from "../src/lib/lead-schema";
import { leadsInMemory, saveLead } from "../src/lib/lead-store";

const good = {
  email: "Dev@Company.com ",
  monthlySpend: 4200,
  monthlySaving: 1800,
  workloads: 3,
};

describe("lead form validation", () => {
  it("accepts a real address and lowercases it", () => {
    const parsed = parseLead(good);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.lead.email).toBe("dev@company.com");
  });

  it("rejects an address without a domain", () => {
    const parsed = parseLead({ ...good, email: "dev@company" });
    expect(parsed.ok).toBe(false);
  });

  it("rejects a negative saving", () => {
    const parsed = parseLead({ ...good, monthlySaving: -1 });
    expect(parsed.ok).toBe(false);
  });

  it("treats a filled honeypot as a bot and says nothing useful", () => {
    const parsed = parseLead({ ...good, companyWebsite: "https://spam.example" });
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.code).toBe("honeypot");
  });

  it("refuses more than six workloads", () => {
    const parsed = parseLead({ ...good, workloads: 7 });
    expect(parsed.ok).toBe(false);
  });
});

describe("lead storage without a database", () => {
  beforeEach(() => {
    leadsInMemory().length = 0;
  });

  it("keeps the lead in memory and admits it is not durable", async () => {
    const parsed = parseLead(good);
    if (!parsed.ok) throw new Error("fixture should be valid");
    const saved = await saveLead(parsed.lead);
    expect(saved.stored).toBe(true);
    expect(saved.durable).toBe(false);
    expect(leadsInMemory()[0]?.email).toBe("dev@company.com");
  });
});

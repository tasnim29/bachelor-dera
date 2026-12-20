import { describe, expect, it } from "vitest";
import { parseTaka } from "@/lib/money";
import { translator } from ".";
import { bn as texts } from "./bn";

const en = translator("en");
const bn = translator("bn");

describe("translations", () => {
  const names = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
  it.each(Object.entries(texts))("fills in the same parts: %s", (english, bangla) => {
    expect(names(bangla)).toEqual(names(english));
    expect(bangla).toMatch(/[\u0980-\u09ff]/);
  });

  it("fills in values, with Bangla digits for numbers only", () => {
    expect(en("{count} members", { count: 6 })).toBe("6 members");
    expect(bn("{count} members", { count: 6 })).toBe("৬ জন সদস্য");
    expect(bn("{name} went", { name: "Room 12" })).toBe("Room 12 গিয়েছিলেন");
  });

  it("writes dates and money", () => {
    const options = { weekday: "long", day: "numeric", month: "long", year: "numeric" } as const;
    expect(bn.date("2026-12-20", options)).toBe("রবিবার, ২০ ডিসেম্বর ২০২৬");
    expect(bn.date("2026-12-24", { weekday: "short" })).toBe("বৃহঃ");
    expect(bn.taka(12_345_650)).toBe("৳১,২৩,৪৫৬.৫০");
    expect(en.taka(12_345_650)).toBe("৳1,23,456.50");
  });

  it("accepts amounts typed in Bangla digits", () => expect(parseTaka("১,২৫০.৫০")).toBe(125_050));
});

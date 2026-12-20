import { describe, expect, it } from "vitest";
import { translator } from "@/lib/i18n";
import { resetEmail, welcomeEmail } from "./emails";

const url = "https://example.com/open?a=1&b=2";

describe.each([welcomeEmail, resetEmail])("%o", (make) => {
  it.each(["en", "bn"] as const)("has the link in the text and the page, in %s", (lang) => {
    const { subject, text, html } = make(translator(lang), url);
    expect(subject).not.toBe("");
    expect(text).toContain(url);
    expect(html.match(/href="https:\/\/example\.com\/open\?a=1&amp;b=2"/g)).toHaveLength(2);
    expect(html).toContain(`lang="${lang}"`);
  });
});

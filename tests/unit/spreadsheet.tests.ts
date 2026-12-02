import { buildCsv } from "@/lib/spreadsheet";

// Application exports contain applicant-written text and are opened by officers in Sheets/Excel,
// so escaping here is what stops a cell like =HYPERLINK(...) from running as a formula.
describe("buildCsv", () => {
  test.each([
    ["=HYPERLINK(\"http://evil.example\",\"click\")"],
    ["+1+1"],
    ["-2+3"],
    ["@SUM(A1:A2)"],
    ["\t=1+1"],
    ["\r=1+1"],
  ])("neutralizes a cell that would run as a formula: %j", (cell) => {
    const csv = buildCsv([[cell]]);
    // A leading apostrophe makes spreadsheets treat the cell as text.
    expect(csv.replace(/^"/, "").startsWith("'")).toBe(true);
  });

  test("quotes cells containing commas, quotes or newlines", () => {
    expect(buildCsv([["Smith, Ada", "say \"hi\"", "line1\nline2"]])).toBe(
      "\"Smith, Ada\",\"say \"\"hi\"\"\",\"line1\nline2\"",
    );
  });

  test("leaves plain text alone and writes empty cells for null and undefined", () => {
    expect(buildCsv([["Ada", null, undefined, 3]])).toBe("Ada,,,3");
  });

  test("joins rows with CRLF", () => {
    expect(buildCsv([["a", "b"], ["c", "d"]])).toBe("a,b\r\nc,d");
  });
});

import assert from "node:assert/strict";
import test from "node:test";

import { createCsv, escapeCsvCell } from "../lib/export";

test("escapeCsvCell quotes commas, newlines, and double quotes", () => {
  assert.equal(escapeCsvCell("plain"), "plain");
  assert.equal(escapeCsvCell("a,b"), "\"a,b\"");
  assert.equal(escapeCsvCell("a\nb"), "\"a\nb\"");
  assert.equal(escapeCsvCell('a "quoted" value'), "\"a \"\"quoted\"\" value\"");
  assert.equal(escapeCsvCell(null), "");
});

test("createCsv adds UTF-8 BOM and CRLF rows", () => {
  const csv = createCsv(
    [
      { header: "姓名", value: (row: { name: string; note: string }) => row.name },
      { header: "备注", value: (row: { name: string; note: string }) => row.note },
    ],
    [{ name: "张三", note: '社团,活动\n他说"好"' }],
  );

  assert.equal(csv.charCodeAt(0), 0xfeff);
  assert.equal(csv, '\uFEFF姓名,备注\r\n张三,"社团,活动\n他说""好"""\r\n');
});

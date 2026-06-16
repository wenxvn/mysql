export type CsvCell = string | number | boolean | Date | null | undefined | { toString(): string };

export type CsvColumn<T> = {
  header: string;
  value: (row: T) => CsvCell;
};

const UTF8_BOM = "\uFEFF";
const CRLF = "\r\n";

export function escapeCsvCell(value: CsvCell) {
  if (value === null || value === undefined) {
    return "";
  }

  const text = value instanceof Date ? value.toISOString() : String(value);
  const escaped = text.replaceAll('"', '""');

  return /[",\r\n]/.test(escaped) ? `"${escaped}"` : escaped;
}

export function createCsv<T>(columns: CsvColumn<T>[], rows: T[]) {
  const header = columns.map((column) => escapeCsvCell(column.header)).join(",");
  const body = rows.map((row) => columns.map((column) => escapeCsvCell(column.value(row))).join(","));

  return `${UTF8_BOM}${[header, ...body].join(CRLF)}${CRLF}`;
}

export function csvResponse<T>(filename: string, columns: CsvColumn<T>[], rows: T[]) {
  const asciiFilename = filename.replace(/[^\w.-]+/g, "_") || "export";
  const contentDisposition = `attachment; filename="${asciiFilename}.csv"; filename*=UTF-8''${encodeURIComponent(filename)}.csv`;

  return new Response(createCsv(columns, rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": contentDisposition,
      "Cache-Control": "no-store",
    },
  });
}

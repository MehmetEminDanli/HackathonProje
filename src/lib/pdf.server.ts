import { getDocumentProxy } from "unpdf";

interface PdfTextItem {
  str?: string;
  transform?: number[];
  hasEOL?: boolean;
}

/**
 * PDF baytlarından satır yapısını koruyarak metin çıkarır.
 * Satır başı eşleşmeleri (Birim fiyat:, Teslim süresi: vb.) bozulmaması için
 * aynı Y koordinatındaki metin parçaları tek satırda birleştirilir.
 */
export async function extractPdfText(buffer: Uint8Array): Promise<{
  text: string;
  pageCount: number;
}> {
  const pdf = await getDocumentProxy(buffer);
  const pageTexts: string[] = [];

  try {
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const items = content.items as PdfTextItem[];

      const rows: Array<{ y: number; chunks: Array<{ x: number; str: string }> }> = [];

      for (const item of items) {
        const raw = item.str ?? "";
        if (!raw.trim()) continue;
        const x = item.transform?.[4] ?? 0;
        const y = item.transform?.[5] ?? 0;

        let row = rows.find((r) => Math.abs(r.y - y) <= 3);
        if (!row) {
          row = { y, chunks: [] };
          rows.push(row);
        }
        row.chunks.push({ x, str: raw });
      }

      rows.sort((a, b) => b.y - a.y);

      const lines = rows
        .map((row) => {
          row.chunks.sort((a, b) => a.x - b.x);
          return row.chunks
            .map((c) => c.str)
            .join(" ")
            .replace(/\s+/g, " ")
            .replace(/\s+([.,:;!?])/g, "$1")
            .trim();
        })
        .filter(Boolean);

      pageTexts.push(lines.join("\n"));
    }
  } finally {
    if (typeof pdf.cleanup === "function") {
      await pdf.cleanup();
    }
  }

  return {
    text: pageTexts.filter(Boolean).join("\n\n").trim(),
    pageCount: pdf.numPages,
  };
}

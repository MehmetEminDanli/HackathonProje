import { NextResponse } from "next/server";
import { extractPdfText } from "@/lib/pdf.server";

const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "PDF dosyası bulunamadı." }, { status: 400 });
    }

    const name = file.name || "belge.pdf";
    const isPdf =
      file.type === "application/pdf" || name.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      return NextResponse.json(
        { error: "Yalnızca .pdf uzantılı şartname dosyaları yüklenebilir." },
        { status: 400 }
      );
    }

    if (file.size === 0) {
      return NextResponse.json({ error: "Yüklenen PDF dosyası boş." }, { status: 400 });
    }

    if (file.size > MAX_PDF_BYTES) {
      return NextResponse.json(
        { error: "PDF dosyası en fazla 10 MB olabilir." },
        { status: 400 }
      );
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const header = new TextDecoder("ascii").decode(bytes.subarray(0, 5));
    if (header !== "%PDF-") {
      return NextResponse.json(
        { error: "Geçerli bir PDF dosyası seçin." },
        { status: 400 }
      );
    }

    const { text, pageCount } = await extractPdfText(bytes);

    if (!text) {
      return NextResponse.json(
        {
          error:
            "Bu PDF'ten seçilebilir metin okunamadı (taranmış görsel olabilir). Metni elle yapıştırabilirsiniz.",
        },
        { status: 422 }
      );
    }

    const clipped = text.length > 24000 ? text.slice(0, 24000) : text;
    return NextResponse.json({
      fileName: name,
      pageCount,
      charCount: clipped.length,
      truncated: text.length > 24000,
      text: clipped,
    });
  } catch {
    return NextResponse.json(
      { error: "PDF dosyası okunurken bir hata oluştu." },
      { status: 500 }
    );
  }
}

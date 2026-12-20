"use client";

import { extractFields, fields, type Field, type Draft } from "@/lib/rfq";
import { useMemo, useEffect, useRef, useState } from "react";
import { Check, CheckCheck, Eye, FileSearch, FileText, FileUp, Highlighter, ScanText, X } from "lucide-react";
import type { ExtractedClause, OrderRequirement } from "@/types/domain";

interface ClauseVerifierProps {
  standalone?: boolean;
  rawDocumentText: string;
  isCustomSource: boolean;
  order: OrderRequirement;
  clauses: ExtractedClause[];
  onToggleVerify: (id: string) => void;
  onVerifyAll?: () => void;
  onReplaceClauses: (clauses: ExtractedClause[], source: string, draft: Draft, mode: string) => void;
}

const clauseGuides: Record<string, string> = {
  product: "Üretilecek parça ve kapsam gerçekten teklif vereceğiniz iş mi?",
  advance: "Kasa limitinizi zorlamamak için gereken peşinat / avans şartı metinde uygun mu?",
  confidentiality: "Fiyat ve teknik çizimlerin gizlilik şartlarına uyabileceğinizi onaylıyor musunuz?",
  permission: "Müşteri işin bir kısmını başka atölyede (fason) yaptırmanıza açıkça izin veriyor mu?",
  paymentAfterAcceptanceDays: "Mal teslimi ve kabul sonrası ödeme vadesi nakit akışınız için uygun mu?",
  penalty: "Günlük gecikme cezası oranı üstlenebileceğiniz risk sınırında mı?",
  toleranceSpec: "İstenen hassasiyet, malzeme ve kalite şartını seçtiğiniz atölye karşılayabiliyor mu?",
  sampleRule: "Seri üretime geçmeden önce ilk parça numune onay süreci planlandı mı?",
  drawingReleaseRule: "Teknik çizimleri alıcı yazılı onayı olmadan paylaşmama şartını onaylıyor musunuz?",
  c1: "Müşterinin dış üretim / fason izni şartı bu ortaklık için uygun mu?",
  c2: "Kabul sonrası 30 gün vade ve avans koşulu nakit planınızla uyumlu mu?",
  c3: "Günlük binde 1 gecikme cezası riski kabul edilebilir mi?",
  c4: "Teknik çizimlerin izinsiz paylaşılmayacağını teyit ediyor musunuz?",
  p1: "Kamu ihalesinde İş Ortaklığı (müteselsil sorumluluk) yapısını kabul ediyor musunuz?",
  p2: "TOBB Kapasite Raporunuzun tek başına yeterli olup olmadığını kontrol ettiniz mi?",
  p3: "%3 geçici ve %6 kesin teminat limitinizin hazır olduğunu doğruluyor musunuz?",
};

function HighlightedDocument({
  text,
  clauses,
  focusedId,
  onSelectClause,
}: {
  text: string;
  clauses: ExtractedClause[];
  focusedId: string | null;
  onSelectClause: (id: string) => void;
}) {
  if (!text) {
    return <p className="panel-footnote">Manuel giriş yapıldı · Kaynak belge metni yok.</p>;
  }

  // Kaynak alıntılarının metin içindeki konumlarını çakışmasız bul
  const ranges: Array<{ start: number; end: number; clause: ExtractedClause }> = [];
  for (const clause of clauses) {
    const q = clause.sourceQuote?.trim();
    if (!q || q.length < 4) continue;
    const idx = text.indexOf(q);
    if (idx === -1) continue;
    const end = idx + q.length;
    const overlaps = ranges.some((r) => idx < r.end && end > r.start);
    if (!overlaps) {
      ranges.push({ start: idx, end, clause });
    }
  }
  ranges.sort((a, b) => a.start - b.start);

  const parts: Array<{ type: "text"; content: string } | { type: "mark"; content: string; clause: ExtractedClause }> = [];
  let cursor = 0;
  for (const r of ranges) {
    if (r.start > cursor) {
      parts.push({ type: "text", content: text.slice(cursor, r.start) });
    }
    parts.push({ type: "mark", content: text.slice(r.start, r.end), clause: r.clause });
    cursor = r.end;
  }
  if (cursor < text.length) {
    parts.push({ type: "text", content: text.slice(cursor) });
  }

  return (
    <div className="highlighted-doc">
      {parts.map((part, idx) =>
        part.type === "text" ? (
          <span key={idx}>{part.content}</span>
        ) : (
          <mark
            key={part.clause.id}
            id={`hl-${part.clause.id}`}
            onClick={() => onSelectClause(part.clause.id)}
            title={`${part.clause.label} — İncelemek için tıklayın`}
            className={`doc-mark ${part.clause.verifiedByHuman ? "doc-mark-ok" : "doc-mark-pending"} ${
              focusedId === part.clause.id ? "doc-mark-active" : ""
            }`}
          >
            {part.content}
          </mark>
        )
      )}
    </div>
  );
}

export function ClauseVerifier({
  standalone, rawDocumentText, isCustomSource, order, clauses, onToggleVerify, onVerifyAll, onReplaceClauses,
}: ClauseVerifierProps) {
  const [customText, setCustomText] = useState("");
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);
  const [consent, setConsent] = useState(false);
  const [editing, setEditing] = useState(false);
  const [docMode, setDocMode] = useState<"highlights" | "full">("highlights");
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [uploadedPdf, setUploadedPdf] = useState<{ fileName: string; pageCount: number; charCount: number } | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; error?: boolean } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const verifiedCount = clauses.filter((clause) => clause.verifiedByHuman).length;
  const quotedClauses = clauses.filter((clause) => clause.sourceQuote?.trim());

  function jumpToHighlight(clauseId: string) {
    setFocusedId(clauseId);
    setDocMode("full");
    setTimeout(() => {
      document.getElementById(`hl-${clauseId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 60);
  }

  async function handlePdfFile(file: File | null | undefined) {
    if (!file || pdfLoading || loading) return;
    setPdfLoading(true);
    setFeedback(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await fetch("/api/parse-pdf", {
        method: "POST",
        body: formData,
      });
      const data = await response.json();
      if (!active.current) return;
      if (response.ok && typeof data.text === "string") {
        setCustomText(data.text);
        setConsent(false);
        setUploadedPdf({
          fileName: data.fileName ?? file.name,
          pageCount: data.pageCount ?? 1,
          charCount: data.charCount ?? data.text.length,
        });
        setFeedback({
          text: `${data.fileName ?? file.name} (${data.pageCount ?? 1} sayfa) okundu. Şimdi "Şartları çıkar ve incele" düğmesine basın.`,
        });
      } else {
        setFeedback({ text: data.error ?? "PDF okunamadı.", error: true });
      }
    } catch {
      setFeedback({ text: "PDF yüklenirken bağlantı hatası oluştu.", error: true });
    } finally {
      setPdfLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleExtract() {
    const source = customText.trim();
    if (!source || loading) return;
    setLoading(true);
    setFeedback(null);
    try {
      const response = await fetch("/api/extract-rfq", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: source, consent }),
      });
      const data = await response.json();
      if (!active.current) return;
      if (response.ok && Array.isArray(data.clauses)) {
        onReplaceClauses(data.clauses, source, data.draft, data.mode);
        setFeedback({ text: "Maddeler çıkarıldı. Kaynak alıntılarını kontrol edip doğrulayın." });
        setEditing(false);
      } else {
        setFeedback({ text: data.error ?? "Çıkarım yapılamadı.", error: true });
      }
    } catch {
      setFeedback({ text: "Bağlantı hatası. Metni yeniden taramayı deneyin.", error: true });
    } finally {
      setConsent(false);
      setLoading(false);
    }
  }

  const preview = useMemo(() => {
    if (!standalone || !customText.trim()) return [];
    const draft = extractFields(customText);
    return (Object.keys(draft) as Field[]).filter(key => draft[key].quote)
      .map(key => ({ label: fields[key], ...draft[key] }));
  }, [standalone, customText]);

  const entryForm = (
    <form className="source-form" onSubmit={(event) => { event.preventDefault(); void handleExtract(); }}>
      <div
        className={`pdf-dropzone${dragging ? " pdf-dropzone-active" : ""}`}
        onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          void handlePdfFile(event.dataTransfer.files?.[0]);
        }}
      >
        <input
          ref={fileInputRef}
          id="pdf-upload-input"
          type="file"
          accept="application/pdf,.pdf"
          disabled={loading || pdfLoading}
          className="sr-only"
          onChange={(event) => void handlePdfFile(event.target.files?.[0])}
        />
        <div className="pdf-dropzone-copy">
          <FileUp size={18} />
          <div>
            <strong>{pdfLoading ? "PDF okunuyor…" : "İhale / şartname PDF dosyası yükle"}</strong>
            <span>PDF dosyasını buraya sürükleyin veya bilgisayardan seçin (en fazla 10 MB)</span>
          </div>
        </div>
        <button
          type="button"
          className="secondary-button"
          disabled={loading || pdfLoading}
          onClick={() => fileInputRef.current?.click()}
        >
          <FileUp size={15} /> {pdfLoading ? "Okunuyor…" : "PDF seç"}
        </button>
      </div>
      {uploadedPdf && (
        <div className="pdf-badge" role="status">
          <span>
            <FileText size={14} /> <strong>{uploadedPdf.fileName}</strong> · {uploadedPdf.pageCount} sayfa · {uploadedPdf.charCount.toLocaleString("tr-TR")} karakter
          </span>
          <button
            type="button"
            aria-label="Yüklenen PDF kaydını temizle"
            onClick={() => { setUploadedPdf(null); setCustomText(""); setFeedback(null); }}
          >
            <X size={14} />
          </button>
        </div>
      )}
      <label htmlFor="clause-source">Talep veya şartname metni</label>
      <textarea
        id="clause-source"
        rows={7}
        value={customText}
        onChange={(event) => { setCustomText(event.target.value); setConsent(false); }}
        placeholder="PDF yükleyin veya incelemek istediğiniz şartname metnini buraya yapıştırın."
        disabled={loading || pdfLoading}
      />
      <label>
        <input type="checkbox" checked={consent} disabled={loading || pdfLoading} onChange={(event) => setConsent(event.target.checked)} />{" "}
        Metni analiz için Meta’ya göndermeye yetkiliyim ve onaylıyorum.
      </label>
      <button aria-busy={loading || pdfLoading} className="primary-button" type="submit" disabled={loading || pdfLoading || !customText.trim()}>
        {loading ? "Analiz sürüyor…" : consent ? "Meta AI (Muse Spark 1.3) ile analiz et" : "Şartları çıkar ve incele"}
      </button>
    </form>
  );

  if (standalone) {
    return (
      <div className="document-layout">
        <section className="panel document-input">
          <span className="section-kicker">01 · Kaynak belge</span>
          <h2>Şartnameyi ekleyin</h2>
          {entryForm}
          {feedback && (
            <p role={feedback.error ? "alert" : "status"} className={`panel-note tone-${feedback.error ? "risk" : "success"}`}>
              {feedback.text}
            </p>
          )}
        </section>
        <aside className="panel preview-panel">
          <span className="section-kicker">02 · Kanıt önizlemesi</span>
          <h2>Belgedeki koşullar</h2>
          {preview.length ? <>
            <p className="panel-footnote">Yerel ön okuma · {preview.length} alan bulundu. Kaydetmeden önce alıntıları kontrol edin.</p>
            <div className="quote-list">{preview.map(row => <article key={row.label}>
              <strong>{row.label} · {row.value}</strong><blockquote>{row.quote}</blockquote>
            </article>)}</div>
          </> : <div className="empty-evidence"><FileSearch size={32} />
            <strong>{customText.trim() ? "Eşleşen alıntı yok" : "Belge bekleniyor"}</strong>
            <p>PDF yüklediğinizde veya metin eklediğinizde bulunan koşullar burada kaynak satırlarıyla görünür.</p>
            <ul><li>Miktar ve teklif tutarı</li><li>Teslim süresi ve ödeme vadesi</li><li>Teknik şartlar ve izinler</li></ul>
          </div>}
        </aside>
      </div>
    );
  }

  return (
    <>
      <section className="panel requirement-strip" aria-label="Sipariş gereksinimleri">
        <dl>
          <div><dt>Alıcı</dt><dd>{order.buyerMaskedName}</dd></div>
          <div><dt>Teknik şart</dt><dd>{order.toleranceSpec}</dd></div>
          <div><dt>Çizim paylaşımı</dt><dd>{order.drawingReleaseRule}</dd></div>
        </dl>
      </section>

      <div className="verification-progress">
        <strong>İnsan doğrulaması</strong>
        <progress aria-label="Onaylanan koşullar" value={verifiedCount} max={clauses.length || 1} />
        <span>{verifiedCount} / {clauses.length} onaylandı</span>
      </div>
      <div className="evidence-grid" tabIndex={-1} id="clause-review">
        {/* SOL PANEL: Tüm metni okutmak yerine Önemli Satırlar + İsteğe Bağlı Vurgulu Tam Belge */}
        <section className="panel evidence-source">
          <div className="panel-heading">
            <div>
              <h2><Highlighter size={18} /> Belgedeki Önemli Yerler</h2>
              <p>
                {docMode === "highlights"
                  ? "Uzun şartnameyi okumanız gerekmez — yalnızca kritik satırlar özetlendi."
                  : "Tam metin üzerinde yalnızca kritik cümleler fosforlu olarak işaretlendi."}
              </p>
            </div>
            <button
              type="button"
              className="secondary-button"
              aria-expanded={editing}
              disabled={loading}
              onClick={() => setEditing((value) => !value)}
            >
              <ScanText size={16} /> {editing ? "İptal" : "Yeni PDF / Metin"}
            </button>
          </div>

          {!editing && (
            <div className="doc-mode-bar">
              <button
                type="button"
                aria-pressed={docMode === "highlights"}
                onClick={() => setDocMode("highlights")}
              >
                <Highlighter size={14} /> Sadece Önemli Satırlar ({quotedClauses.length})
              </button>
              <button
                type="button"
                aria-pressed={docMode === "full"}
                onClick={() => setDocMode("full")}
              >
                <Eye size={14} /> Tam Belge (Vurgulu)
              </button>
            </div>
          )}

          {editing ? (
            entryForm
          ) : docMode === "highlights" ? (
            <div className="highlight-list">
              {quotedClauses.length > 0 ? (
                quotedClauses.map((clause) => (
                  <button
                    key={clause.id}
                    type="button"
                    onClick={() => setFocusedId(clause.id)}
                    className={`highlight-snippet ${clause.verifiedByHuman ? "snippet-ok" : "snippet-pending"} ${
                      focusedId === clause.id ? "snippet-active" : ""
                    }`}
                  >
                    <span className="snippet-tag">
                      {clause.label} · {clause.verifiedByHuman ? "Onaylandı" : "İncelenmeli"}
                    </span>
                    <mark className={`doc-mark ${clause.verifiedByHuman ? "doc-mark-ok" : "doc-mark-pending"}`}>
                      {clause.sourceQuote}
                    </mark>
                  </button>
                ))
              ) : (
                <p className="panel-footnote">Bu belgede işaretlenecek alıntı bulunamadı.</p>
              )}
            </div>
          ) : (
            <HighlightedDocument
              text={rawDocumentText}
              clauses={clauses}
              focusedId={focusedId}
              onSelectClause={(id) => setFocusedId(id)}
            />
          )}

          {!editing && (
            <div className="highlight-legend">
              <span><i className="legend-pending" /> Sarı: Onay bekleyen kritik satır</span>
              <span><i className="legend-ok" /> Yeşil: Kontrol edilip onaylandı</span>
            </div>
          )}

          {feedback && (
            <p role={feedback.error ? "alert" : "status"} className={`panel-note tone-${feedback.error ? "risk" : "success"}`}>
              {feedback.text}
            </p>
          )}
        </section>

        {/* SAĞ PANEL: Neyi Onaylıyorsunuz? Açıklamalı Kontrol Listesi */}
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2><FileSearch size={18} /> İmza Öncesi Kontrol Listesi</h2>
              <p>Her kartta <strong>neye bakmanız gerektiği</strong> yazar; uygunsa onaylayın.</p>
            </div>
            <div className="verify-header-actions">
              <span role="status" className="verification-count">{verifiedCount}/{clauses.length} onaylı</span>
              {onVerifyAll && verifiedCount < clauses.length && (
                <button type="button" className="secondary-button" onClick={onVerifyAll}>
                  <CheckCheck size={15} /> Tümünü Onayla
                </button>
              )}
            </div>
          </div>

          <div className="evidence-list">
            {clauses.map((clause) => {
              const guide =
                clause.negotiationQuestion ||
                clauseGuides[clause.id] ||
                "Bu şartın işletmeniz ve seçilen ortak için uygun olduğunu teyit ediyor musunuz?";
              const isFocused = focusedId === clause.id;

              return (
                <article
                  key={clause.id}
                  onMouseEnter={() => setFocusedId(clause.id)}
                  className={`evidence-item${isFocused ? " evidence-item-active" : ""}`}
                >
                  <div className="evidence-title">
                    <div>
                      <h3>{clause.label}</h3>
                      <span className={`evidence-severity tone-${clause.verifiedByHuman ? "success" : "warning"}`}>
                        {clause.verifiedByHuman ? "Onaylandı" : "Onay Bekliyor"}
                      </span>
                    </div>
                    <div className="evidence-actions">
                      {clause.sourceQuote && (
                        <button
                          type="button"
                          className="text-button"
                          onClick={() => jumpToHighlight(clause.id)}
                        >
                          Belgede gör
                        </button>
                      )}
                      <button
                        type="button"
                        className="secondary-button"
                        aria-pressed={clause.verifiedByHuman}
                        aria-label={`${clause.label} doğrulaması`}
                        onClick={() => onToggleVerify(clause.id)}
                      >
                        <Check size={15} /> {clause.verifiedByHuman ? "Onaylandı" : "Uygun, Onayla"}
                      </button>
                    </div>
                  </div>
                  <p className="evidence-value"><strong>Belgedeki şart:</strong> {clause.value}</p>
                  <p className="evidence-question"><strong>Neyi onaylıyorsunuz?</strong> {guide}</p>
                </article>
              );
            })}
          </div>
          {isCustomSource && (
            <p className="panel-footnote">Kural tabanlı veya AI taraması insan kontrolüne yardımcı olur; son onay yetkili kullanıcıya aittir.</p>
          )}
        </section>
      </div>
    </>
  );
}

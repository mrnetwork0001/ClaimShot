"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import BottomTabs from "@/components/BottomTabs";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import { Faq, Footer, HowItWorks, RecoveryCards } from "@/components/Landing";
import ResultDossier from "@/components/ResultDossier";
import Reveal from "@/components/Reveal";
import TurnsMirror from "@/components/TurnsMirror";
import Workbench from "@/components/Workbench";
import type { SampleCase } from "@/lib/samples";
import type { ClaimCategory, ClaimRecord, RedactedTurn } from "@/lib/types";

export default function ClaimShotApp({
  linqPhoneE164,
  stripePaymentLink,
}: {
  linqPhoneE164: string;
  stripePaymentLink: string;
}) {
  const [category, setCategory] = useState<ClaimCategory>("flight");
  const [text, setText] = useState<string>("");
  const [claimantName, setClaimantName] = useState<string>("");
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);
  const [imageName, setImageName] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [pdfLoading, setPdfLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [notice, setNotice] = useState<string>("");
  const [record, setRecord] = useState<ClaimRecord | null>(null);
  const [turns, setTurns] = useState<RedactedTurn[]>([]);
  const [copiedLetter, setCopiedLetter] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  const resultRef = useRef<HTMLDivElement | null>(null);
  const smsHref = linqPhoneE164
    ? `sms:${linqPhoneE164}?&body=${encodeURIComponent("START")}`
    : "#check";

  const fetchTurns = useCallback(async () => {
    try {
      const res = await fetch("/api/turns", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { turns?: RedactedTurn[] };
        if (Array.isArray(data.turns)) setTurns(data.turns);
      }
    } catch {
      // Non-blocking
    }
  }, []);

  useEffect(() => {
    void fetchTurns();
  }, [fetchTurns]);

  const handleImageSelect = (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please attach an image file (screenshot or photo).");
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setError("Please keep screenshot uploads under 3 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImageDataUrl(reader.result);
        setImageName(file.name);
        setError("");
      }
    };
    reader.readAsDataURL(file);
  };

  const clearImage = () => {
    setImageDataUrl(undefined);
    setImageName("");
  };

  const handleAnalyze = async (overrideText?: string, overrideCat?: ClaimCategory) => {
    const inputText = (overrideText ?? text).trim();
    if (!inputText && !imageDataUrl) {
      setError("Describe what happened, attach a screenshot, or pick a sample case.");
      return;
    }
    setLoading(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/brain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: inputText,
          imageDataUrl,
          hintCategory: overrideCat ?? category,
          claimantName: claimantName.trim() || undefined,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        record?: ClaimRecord;
        needsInfo?: boolean;
        reply?: string;
      };
      if (res.ok && data.ok && data.needsInfo) {
        setRecord(null);
        setNotice(data.reply || "Add a few more details and try again.");
        void fetchTurns();
        return;
      }
      if (!res.ok || !data.ok || !data.record) {
        throw new Error(data.error || "Could not analyze this claim.");
      }
      setRecord(data.record);
      void fetchTurns();
      window.setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handlePickSample = (sample: SampleCase) => {
    setCategory(sample.category);
    setText(sample.text);
    clearImage();
    document.getElementById("check")?.scrollIntoView({ behavior: "smooth", block: "start" });
    void handleAnalyze(sample.text, sample.category);
  };

  const handleDownloadPdf = async () => {
    if (!record) return;
    setPdfLoading(true);
    try {
      const res = await fetch("/api/packet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ record }),
      });
      if (!res.ok) throw new Error("PDF generation failed.");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ClaimShot-${record.caseId}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "PDF download failed.");
    } finally {
      setPdfLoading(false);
    }
  };

  const copyLetter = async () => {
    if (!record) return;
    try {
      await navigator.clipboard.writeText(
        `Subject: ${record.statutory.demandSubject}\n\n${record.statutory.demandLetter}`
      );
      setCopiedLetter(true);
      setTimeout(() => setCopiedLetter(false), 2000);
    } catch {
      setError("Could not access the clipboard. Select the letter text and copy it manually.");
    }
  };

  const copyShareLink = async () => {
    if (!record) return;
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/claim/${record.caseId}`);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setError("Could not access the clipboard.");
    }
  };

  return (
    <div className="pb-tabbar min-h-screen bg-cream text-ink md:pb-0">
      <Header smsHref={smsHref} />
      <main>
        <Hero smsHref={smsHref} linqPhoneE164={linqPhoneE164} onQuickSample={handlePickSample} />
        <Reveal>
          <RecoveryCards onQuickSample={handlePickSample} />
        </Reveal>

        <Reveal>
          <Workbench
            category={category}
            onCategoryChange={setCategory}
            text={text}
            onTextChange={setText}
            claimantName={claimantName}
            onClaimantNameChange={setClaimantName}
            imageDataUrl={imageDataUrl}
            imageName={imageName}
            onImageSelect={handleImageSelect}
            onClearImage={clearImage}
            loading={loading}
            error={error}
          notice={notice}
            onAnalyze={() => void handleAnalyze()}
            onPickSample={handlePickSample}
          />
        </Reveal>

        <div ref={resultRef} className="mx-auto max-w-7xl space-y-6 px-2 pb-8 sm:px-3">
          {record && (
            <ResultDossier
              record={record}
              pdfLoading={pdfLoading}
              copiedLetter={copiedLetter}
              copiedLink={copiedLink}
              stripePaymentLink={stripePaymentLink}
              onDownloadPdf={() => void handleDownloadPdf()}
              onCopyLetter={() => void copyLetter()}
              onCopyLink={() => void copyShareLink()}
            />
          )}
        </div>

        <Reveal>
          <HowItWorks phone={linqPhoneE164} />
        </Reveal>

        <Reveal>
          <section id="turns" className="scroll-mt-16 bg-cream py-8 sm:py-10">
            <div className="mx-auto max-w-7xl px-2 sm:px-3">
              <TurnsMirror turns={turns} />
            </div>
          </section>
        </Reveal>

        <Reveal>
          <Faq />
        </Reveal>
      </main>
      <Footer />
      <BottomTabs hasResult={Boolean(record)} />
    </div>
  );
}

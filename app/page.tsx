"use client";

import React, { useState } from "react";
import { Loader2, FileText, Download, CheckCircle2 } from "lucide-react";
import { generatePDF } from "./lib/pdf-generator";
import type { GeneratePDFResponse, ErrorResponse } from "./types";

export default function PDFGenerator() {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<GeneratePDFResponse | null>(null);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!text.trim()) {
      setError("Please enter some text");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      console.log("Starting PDF generation...");

      // Generate PDF in frontend
      const pdfBlob = generatePDF({ text, brandName: "ExamTopperAI" });
      console.log("PDF generated, size:", pdfBlob.size);

      // Convert blob to base64
      const base64PDF = await blobToBase64(pdfBlob);
      console.log("Base64 conversion complete, length:", base64PDF.length);

      // Send to backend for Cloudinary upload
      console.log("Sending to backend...");
      const response = await fetch("/api/upload-pdf", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          pdfBase64: base64PDF,
          fileName: `document-${Date.now()}.pdf`,
        }),
      });

      console.log("Response status:", response.status);
      const data: GeneratePDFResponse | ErrorResponse = await response.json();
      console.log("Response data:", data);

      if (!response.ok) {
        throw new Error(
          "error" in data ? data.error : "Failed to upload PDF"
        );
      }

      setResult(data as GeneratePDFResponse);
    } catch (err) {
      console.error("Error in handleSubmit:", err);
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        // Remove data URL prefix to get pure base64
        const base64 = result.split(",")[1];
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  const handleDownload = async () => {
    if (!result?.pdfUrl) return;

    try {
      const response = await fetch(result.pdfUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "document.pdf";
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      setError("Failed to download PDF");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-8">
          <FileText className="mx-auto h-12 w-12 text-indigo-600" />
          <h1 className="mt-4 text-3xl font-bold text-gray-900">
            PDF Generator
          </h1>
          <p className="mt-2 text-gray-600">
            Enter your text to generate a branded PDF document
          </p>
        </div>

        <div className="bg-white shadow-xl rounded-lg p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label
                htmlFor="text"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Enter Text
              </label>
              <textarea
                id="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={8}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
                placeholder="Type or paste your text here..."
                disabled={loading}
              />
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-4">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !text.trim()}
              className="w-full flex items-center justify-center px-6 py-3 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin -ml-1 mr-2 h-5 w-5" />
                  Generating PDF...
                </>
              ) : (
                <>
                  <FileText className="-ml-1 mr-2 h-5 w-5" />
                  Generate PDF
                </>
              )}
            </button>
          </form>

          {result && (
            <div className="mt-8 border-t pt-6">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
                <div className="flex items-start">
                  <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5 mr-3 flex-shrink-0" />
                  <div className="flex-1">
                    <h3 className="text-sm font-medium text-green-800">
                      Success!
                    </h3>
                    <p className="mt-1 text-sm text-green-700">
                      {result.message}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                {/* <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    PDF URL
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={result.pdfUrl}
                      readOnly
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-sm"
                    />
                    <button
                      onClick={() =>
                        navigator.clipboard.writeText(result.pdfUrl)
                      }
                      className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors text-sm font-medium"
                    >
                      Copy
                    </button>
                  </div>
                </div> */}

                <div className="flex gap-3">

                  {/* <a  href={result.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 flex items-center justify-center px-4 py-2 bg-indigo-100 hover:bg-indigo-200 text-indigo-700 rounded-lg transition-colors font-medium"
                  >
                    <FileText className="mr-2 h-4 w-4" />
                    View PDF
                  </a> */}
                  <button
                    onClick={handleDownload}
                    className="flex-1 flex items-center justify-center px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors font-medium"
                  >
                    <Download className="mr-2 h-4 w-4" />
                    Download PDF
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 text-center text-sm text-gray-600">
          <p>Powered by ExamTopperAI</p>
        </div>
      </div>
    </div>
  );
}
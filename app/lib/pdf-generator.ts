import { jsPDF } from "jspdf";

export interface PDFGeneratorOptions {
  text: string;
  brandName?: string;
}

export function generatePDF(options: PDFGeneratorOptions): Blob {
  const { text, brandName = "ExamTopperAI" } = options;

  try {
    // Create PDF with explicit configuration
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
      compress: true,
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 20;
    const contentWidth = pageWidth - 2 * margin;

    // Add logo/brand name at the top
    doc.setFontSize(24);
    doc.setTextColor(79, 70, 229); // Indigo color
    doc.setFont("helvetica", "bold");
    // doc.text(brandName, pageWidth / 2, 20, { align: "center" });

    // Add main content
    doc.setFontSize(12);
    doc.setTextColor(0, 0, 0);
    doc.setFont("helvetica", "normal");

    // Split text into lines that fit the page width
    const lines = doc.splitTextToSize(text, contentWidth);
    let currentY = 40;

    // Add text line by line
    for (let i = 0; i < lines.length; i++) {
      // Check if we need a new page
      if (currentY > pageHeight - 30) {
        // Add watermark before new page
        addWatermark(doc, brandName);
        doc.addPage();
        currentY = 40; // Reset Y position for new page
      }

      doc.text(lines[i], margin, currentY);
      currentY += 7;
    }

    // Add watermark to the last page
    addWatermark(doc, brandName);

    // Get total number of pages
    const totalPages = doc.internal.pages.length - 1; // Subtract 1 because pages array includes a null first element

    // Add page numbers to all pages
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setFontSize(10);
      doc.setTextColor(107, 114, 128); // Gray color
      doc.setFont("helvetica", "normal");
      doc.text(
        `Page ${i} of ${totalPages}`,
        pageWidth / 2,
        pageHeight - 10,
        { align: "center" }
      );
    }

    // Return the PDF as a blob
    return doc.output("blob");
  } catch (error) {
    console.error("Error generating PDF:", error);
    throw new Error("Failed to generate PDF: " + (error instanceof Error ? error.message : "Unknown error"));
  }
}

function addWatermark(doc: jsPDF, brandName: string): void {
  try {
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    // Save the current graphics state
    doc.saveGraphicsState();

    // Set watermark properties
    doc.setFontSize(60);
    doc.setTextColor(229, 231, 235); // Very light gray
    doc.setFont("helvetica", "bold");

    // Calculate center position
    const centerX = pageWidth / 2;
    const centerY = pageHeight / 2;

    // Set opacity (note: this might not work in all viewers)
    try {
      doc.setGState({ opacity: 0.1 });
    } catch (e) {
      // If setGState fails, continue without opacity
      console.warn("Could not set opacity for watermark");
    }

    // Add rotated text as watermark
    doc.text(brandName, centerX, centerY, {
      align: "center",
      angle: 45,
    });

    // Restore the previous graphics state
    doc.restoreGraphicsState();
  } catch (error) {
    console.error("Error adding watermark:", error);
    // Don't throw error, just skip watermark
  }
}
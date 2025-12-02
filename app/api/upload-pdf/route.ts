import { NextRequest, NextResponse } from "next/server";
import type {
  GeneratePDFResponse,
  ErrorResponse,
  UploadPDFRequest,
} from "../../types";

interface CloudinaryUploadResult {
  secure_url: string;
  public_id: string;
  resource_type: string;
  format: string;
  bytes: number;
  created_at: string;
}

export async function POST(
  request: NextRequest
): Promise<NextResponse<GeneratePDFResponse | ErrorResponse>> {
  try {
    const body: UploadPDFRequest = await request.json();
    const { pdfBase64, fileName } = body;

    if (!pdfBase64 || typeof pdfBase64 !== "string") {
      return NextResponse.json(
        { error: "PDF base64 data is required and must be a string" },
        { status: 400 }
      );
    }

    if (!fileName || typeof fileName !== "string") {
      return NextResponse.json(
        { error: "File name is required and must be a string" },
        { status: 400 }
      );
    }

    // Validate environment variables
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      return NextResponse.json(
        {
          error: "Cloudinary credentials not configured",
          details: "Please check your environment variables",
        },
        { status: 500 }
      );
    }

    // Use signed upload (proper way)
    const timestamp = Math.round(new Date().getTime() / 1000);
    const publicId = fileName.replace(".pdf", "");
    const folder = "pdf-documents";

    // Generate signature with only the parameters being sent
    const paramsToSign = {
      timestamp: timestamp.toString(),
      folder: folder,
      public_id: publicId,
    };

    const signature = await generateSignature(paramsToSign, apiSecret);

    // Prepare form data for Cloudinary upload
    const formData = new FormData();
    formData.append("file", `data:application/pdf;base64,${pdfBase64}`);
    formData.append("api_key", apiKey);
    formData.append("timestamp", timestamp.toString());
    formData.append("signature", signature);
    formData.append("folder", folder);
    formData.append("public_id", publicId);

    // Upload to Cloudinary
    const uploadResponse = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/raw/upload`,
      {
        method: "POST",
        body: formData,
      }
    );

    if (!uploadResponse.ok) {
      const errorData = await uploadResponse.json();
      throw new Error(
        errorData.error?.message || "Failed to upload to Cloudinary"
      );
    }

    const uploadResult: CloudinaryUploadResult = await uploadResponse.json();

    return NextResponse.json({
      pdfUrl: uploadResult.secure_url,
      message: "PDF uploaded successfully to Cloudinary!",
      publicId: uploadResult.public_id,
    });
  } catch (error) {
    console.error("Error uploading PDF:", error);
    return NextResponse.json(
      {
        error: "Failed to upload PDF",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

async function generateSignature(
  params: Record<string, string>,
  apiSecret: string
): Promise<string> {
  // Sort parameters alphabetically and create string to sign
  const sortedParams = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");

  const stringToSign = `${sortedParams}${apiSecret}`;

  // Use Web Crypto API for SHA-1 hashing
  const encoder = new TextEncoder();
  const data = encoder.encode(stringToSign);
  const hashBuffer = await crypto.subtle.digest("SHA-1", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  return hashHex;
}
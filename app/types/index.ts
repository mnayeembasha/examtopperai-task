export interface GeneratePDFResponse {
  pdfUrl: string;
  message: string;
  publicId: string;
}

export interface ErrorResponse {
  error: string;
  details?: string;
}

export interface UploadPDFRequest {
  pdfBase64: string;
  fileName: string;
}
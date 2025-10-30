import type { Timestamp } from "firebase/firestore";

export type Claim = {
  id?: string;
  ocrText: string;
  analysis?: {
    ICD_codes?: string[];
    total_claimed_amount?: number | null;
    claim_status?: {
      approved_amount?: number;
      reasoning?: string;
      status?: "APPROVED" | "REJECTED" | "UNKNOWN";
    };
  };
  createdAt: Timestamp;
};

// New API response types
export type ClaimAnalysisResponse = {
  data: {
    ICD_codes?: string[];
    claim_status?: {
      approved_amount?: number;
      reasoning?: string;
      status?: "APPROVED" | "REJECTED" | "UNKNOWN";
    };
    total_claimed_amount?: number | null;
  };
  status: "success" | "error";
  message?: string;
};

export type ClaimFormData = {
  claim_doc_img: File[];
  prescription_img: File[];
  discharge_pdf: File[];
};

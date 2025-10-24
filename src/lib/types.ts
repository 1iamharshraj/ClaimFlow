import type { Timestamp } from "firebase/firestore";

export type Claim = {
  id?: string;
  userId: string;
  ocrText: string;
  analysis: {
    ICD_Codes: string[];
    Total_Claimed_Amount: number;
    Claim_Status: "APPROVED" | "REJECTED";
    Approved_Amount: number;
    Reasoning: string;
  };
  createdAt: Timestamp;
};

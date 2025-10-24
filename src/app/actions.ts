"use server";

import { analyzeClaimAndGenerateJSON } from "@/ai/flows/analyze-claim-and-generate-json";

export async function analyzeClaimAction(formData: { fileDataUri: string }) {
  try {
    const result = await analyzeClaimAndGenerateJSON({
      fileDataUri: formData.fileDataUri,
    });
    return { success: true, data: result };
  } catch (error) {
    console.error(error);
    const errorMessage = error instanceof Error ? error.message : "An unknown error occurred";
    return { success: false, error: errorMessage };
  }
}

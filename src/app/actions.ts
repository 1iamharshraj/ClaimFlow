"use server";

import type { ClaimAnalysisResponse, ClaimFormData } from "@/lib/types";
import { categorizeDocument } from "@/ai/flows/categorize-documents";

export async function categorizeDocumentAction(fileDataUri: string, fileName: string) {
  try {
    const result = await categorizeDocument({
      fileDataUri,
      fileName,
    });
    return { success: true, data: result };
  } catch (error) {
    console.error('Error categorizing document:', error);
    const errorMessage = error instanceof Error ? error.message : "An unknown error occurred";
    return { success: false, error: errorMessage };
  }
}

export async function analyzeClaimAction(formData: ClaimFormData) {
  try {
    // Convert files to FormData for API request
    const apiFormData = new FormData();
    
    // Add claim document images
    formData.claim_doc_img.forEach((file, index) => {
      apiFormData.append(`claim_doc_img_${index}`, file);
    });
    
    // Add prescription images
    formData.prescription_img.forEach((file, index) => {
      apiFormData.append(`prescription_img_${index}`, file);
    });
    
    // Add discharge PDFs
    formData.discharge_pdf.forEach((file, index) => {
      apiFormData.append(`discharge_pdf_${index}`, file);
    });

    // Make API request to your endpoint
    const response = await fetch('http://127.0.0.1:5000/api/analyze-claim', {
      method: 'POST',
      body: apiFormData,
    });

    if (!response.ok) {
      throw new Error(`API request failed: ${response.status} ${response.statusText}`);
    }

    const result: ClaimAnalysisResponse = await response.json();
    
    if (result.status === 'success') {
      return { success: true, data: result.data };
    } else {
      return { success: false, error: 'API returned error status' };
    }
  } catch (error) {
    console.error('Error in analyzeClaimAction:', error);
    const errorMessage = error instanceof Error ? error.message : "An unknown error occurred";
    return { success: false, error: errorMessage };
  }
}

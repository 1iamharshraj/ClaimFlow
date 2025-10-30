'use server';
/**
 * Categorizes medical documents into: claim_doc_img, prescription_img, or discharge_pdf
 * based on their content using LLM vision capabilities.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const CategorizeDocumentInputSchema = z.object({
  fileDataUri: z
    .string()
    .describe(
      "A medical document as a data URI with MIME type and Base64 encoding. Format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  fileName: z.string().describe("The original filename of the document"),
});

export type CategorizeDocumentInput = z.infer<typeof CategorizeDocumentInputSchema>;

const CategorizeDocumentOutputSchema = z.object({
  category: z
    .enum(['claim_doc_img', 'prescription_img', 'discharge_pdf'])
    .describe(
      "The category this document belongs to: 'claim_doc_img' for bills/invoices/claim forms, 'prescription_img' for prescription documents, or 'discharge_pdf' for hospital discharge summaries."
    ),
  confidence: z.number().min(0).max(1).describe("Confidence score (0-1) of the categorization"),
  reasoning: z.string().describe("Brief explanation of why this document was categorized this way"),
});

export type CategorizeDocumentOutput = z.infer<typeof CategorizeDocumentOutputSchema>;

const categorizeSystemPrompt = `You are an expert medical document classifier. Your task is to analyze medical documents and categorize them into one of three categories:

1. **claim_doc_img** - Medical bills, invoices, claim forms, itemized bills, insurance claim documents, hospital bills
2. **prescription_img** - Prescription documents, medication lists, doctor's prescription slips, pharmacy prescriptions
3. **discharge_pdf** - Hospital discharge summaries, discharge letters, medical summary reports, patient discharge documents

Analyze the document carefully and categorize it accurately. Consider:
- Document structure (bills have itemized lists, prescriptions have medication details, discharge summaries have patient history)
- Key indicators (amounts and charges = claim doc, medications = prescription, admission/discharge dates = discharge summary)
- Document type and format

Return your categorization with high confidence.`;

const categorizeUserPrompt = `Analyze this medical document and categorize it:

**Filename:** {{fileName}}

**Document:**
{{media url=fileDataUri}}

Return the category this document belongs to, along with your confidence and reasoning.`;

const categorizePrompt = ai.definePrompt({
  name: 'categorizeDocumentPrompt',
  input: {schema: CategorizeDocumentInputSchema},
  output: {schema: CategorizeDocumentOutputSchema},
  prompt: categorizeUserPrompt,
  system: categorizeSystemPrompt,
});

const categorizeDocumentFlow = ai.defineFlow(
  {
    name: 'categorizeDocumentFlow',
    inputSchema: CategorizeDocumentInputSchema,
    outputSchema: CategorizeDocumentOutputSchema,
  },
  async input => {
    const {output} = await categorizePrompt(input);
    return output!;
  }
);

export async function categorizeDocument(
  input: CategorizeDocumentInput
): Promise<CategorizeDocumentOutput> {
  return categorizeDocumentFlow(input);
}


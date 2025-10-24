'use server';
/**
 * @fileOverview Analyzes medical claim OCR text, extracts information, applies insurance rules, and generates a JSON output.
 *
 * - analyzeClaimAndGenerateJSON - A function that handles the claim analysis and JSON generation process.
 * - AnalyzeClaimInput - The input type for the analyzeClaimAndGenerateJSON function.
 * - AnalyzeClaimOutput - The return type for the analyzeClaimAndGenerateJSON function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AnalyzeClaimInputSchema = z.object({
  fileDataUri: z
    .string()
    .describe(
      "A photo or PDF of a medical claim document, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type AnalyzeClaimInput = z.infer<typeof AnalyzeClaimInputSchema>;

const AnalyzeClaimOutputSchema = z.object({
  ICD_Codes: z.array(z.string()).describe('Array of ICD-10 or ICD-11 diagnosis codes extracted from the claim.'),
  Total_Claimed_Amount: z
    .number()
    .describe('The total claimed amount from the claim document, in INR.'),
  Claim_Status: z
    .enum(['APPROVED', 'REJECTED'])
    .describe('The status of the claim, either APPROVED or REJECTED.'),
  Approved_Amount: z
    .number()
    .describe('The approved amount for the claim after applying insurance rules, in INR.'),
  Reasoning: z
    .string()
    .describe('A short explanation of the claim decision, including any assumptions made.'),
});
export type AnalyzeClaimOutput = z.infer<typeof AnalyzeClaimOutputSchema>;

export async function analyzeClaimAndGenerateJSON(
  input: AnalyzeClaimInput
): Promise<AnalyzeClaimOutput> {
  return analyzeClaimFlow(input);
}

const systemPrompt = `You are a concise medical-claims assistant. Analyze the provided document (could be a discharge summary, prescription, or claim list) and return a single valid JSON object with keys:
- ICD_Codes (array of codes)
- Total_Claimed_Amount (number, INR)
- Claim_Status ("APPROVED" or "REJECTED")
- Approved_Amount (number, INR)
- Reasoning (one-line)
Do not include any extra text or markdown fences. If information is missing, estimate conservatively and add a short note in Reasoning.`;

const userPrompt = `Here is the claim document: {{media url=fileDataUri}}
Perform OCR and extract ICD codes, total claimed amount, and decide approval using standard Indian policy rules (e.g., room rent cap at ₹5000/day, 20% copay on medicines, 80% coverage for surgeries). Return only valid JSON.`;


const prompt = ai.definePrompt({
  name: 'analyzeClaimPrompt',
  input: {schema: AnalyzeClaimInputSchema},
  output: {schema: AnalyzeClaimOutputSchema},
  prompt: userPrompt,
  system: systemPrompt,
});

const analyzeClaimFlow = ai.defineFlow(
  {
    name: 'analyzeClaimFlow',
    inputSchema: AnalyzeClaimInputSchema,
    outputSchema: AnalyzeClaimOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);

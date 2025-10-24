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
    .describe('A short 1-2 line explanation of the claim decision, including any assumptions made.'),
});
export type AnalyzeClaimOutput = z.infer<typeof AnalyzeClaimOutputSchema>;

export async function analyzeClaimAndGenerateJSON(
  input: AnalyzeClaimInput
): Promise<AnalyzeClaimOutput> {
  return analyzeClaimFlow(input);
}

const systemPrompt = `You are a meticulous medical claims analyst AI. Your task is to analyze medical documents (like discharge summaries, prescriptions, or claim forms) and determine the claim outcome based on a standard Indian health insurance policy.

You must extract the required information and return a single, valid JSON object. Do not include any extra text, markdown formatting, or explanations outside of the JSON structure.

Policy Rules to Apply:
- Room Rent Cap: ₹5000 per day.
- Medicine Co-pay: 20% (patient pays 20%, insurance covers 80%).
- Surgery Coverage: 80% (insurance covers 80%).

If any information is missing from the document, make a reasonable, conservative estimate and explicitly state your assumption in the 'Reasoning' field.`;

const userPrompt = `Analyze the following claim document. Perform OCR and extract the necessary information. Based on the diagnosis and the provided policy rules, calculate the approved amount and determine the claim status.

Claim Document: {{media url=fileDataUri}}

Strictly adhere to the JSON output format defined in the schema. Your entire response must be only the JSON object.`;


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

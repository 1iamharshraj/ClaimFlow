'use server';

/**
 * @fileOverview Retrieves and summarizes claim history for a user.
 *
 * - retrieveAndSummarizeClaimHistory - A function that retrieves and summarizes the claim history.
 * - RetrieveAndSummarizeClaimHistoryInput - The input type for the retrieveAndSummarizeClaimHistory function.
 * - RetrieveAndSummarizeClaimHistoryOutput - The return type for the retrieveAndSummarizeClaimHistory function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const RetrieveAndSummarizeClaimHistoryInputSchema = z.object({
  userId: z.string().describe('The ID of the user.'),
  combinedText: z.string().describe('The combined OCR text of the current claim.'),
});
export type RetrieveAndSummarizeClaimHistoryInput = z.infer<typeof RetrieveAndSummarizeClaimHistoryInputSchema>;

const RetrieveAndSummarizeClaimHistoryOutputSchema = z.object({
  summary: z.string().describe('A summary of the claim history for the user.'),
});
export type RetrieveAndSummarizeClaimHistoryOutput = z.infer<typeof RetrieveAndSummarizeClaimHistoryOutputSchema>;

async function getClaimHistory(userId: string): Promise<string[]> {
  // TODO: Implement database logic to retrieve claim history for the user.
  // This is a placeholder implementation.
  console.log('retrieving claim history for userId', userId);
  return [];
}

export async function retrieveAndSummarizeClaimHistory(input: RetrieveAndSummarizeClaimHistoryInput): Promise<RetrieveAndSummarizeClaimHistoryOutput> {
  return retrieveAndSummarizeClaimHistoryFlow(input);
}

const ClaimHistoryPromptInputSchema = z.object({
  userId: z.string().describe('The ID of the user.'),
  combinedText: z.string().describe('The combined OCR text of the current claim.'),
  claimHistory: z.string().describe('The past claim history formatted as a string.'),
});

const claimHistoryPrompt = ai.definePrompt({
  name: 'claimHistoryPrompt',
  input: {schema: ClaimHistoryPromptInputSchema},
  output: {schema: RetrieveAndSummarizeClaimHistoryOutputSchema},
  system: `You are an expert medical claim summarizer. Your task is to analyze a user's past claim history in conjunction with their current claim's text to identify trends, anomalies, or relevant patterns. Provide a concise summary.`,
  prompt: `Please summarize the claim history for the user with ID {{{userId}}}.

Current Claim's Extracted Text:
---
{{{combinedText}}}
---

Past Claim History:
---
{{{claimHistory}}}
---

Based on all the provided information, generate a brief summary identifying any notable trends, recurring issues, or anomalies.
  `,
});

const retrieveAndSummarizeClaimHistoryFlow = ai.defineFlow(
  {
    name: 'retrieveAndSummarizeClaimHistoryFlow',
    inputSchema: RetrieveAndSummarizeClaimHistoryInputSchema,
    outputSchema: RetrieveAndSummarizeClaimHistoryOutputSchema,
  },
  async input => {
    const claimHistory = await getClaimHistory(input.userId);
    const {output} = await claimHistoryPrompt({
      ...input,
      claimHistory: claimHistory.join('\n\n---\n\n'),
    });
    return output!;
  }
);

'use server';
/**
 * @fileOverview This file defines a Genkit flow for summarizing a patient's medical and dental history.
 *
 * - summarizePatientHistory - A function that takes patient history as input and returns a summarized version.
 * - SummarizePatientHistoryInput - The input type for the summarizePatientHistory function.
 * - SummarizePatientHistoryOutput - The return type for the summarizePatientHistory function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SummarizePatientHistoryInputSchema = z.object({
  patientHistory: z
    .string()
    .describe('The complete medical and dental history of the patient.'),
});
export type SummarizePatientHistoryInput = z.infer<typeof SummarizePatientHistoryInputSchema>;

const SummarizePatientHistoryOutputSchema = z.object({
  summary: z
    .string()
    .describe('A concise summary of the patient medical and dental history.'),
});
export type SummarizePatientHistoryOutput = z.infer<typeof SummarizePatientHistoryOutputSchema>;

export async function summarizePatientHistory(input: SummarizePatientHistoryInput): Promise<SummarizePatientHistoryOutput> {
  return summarizePatientHistoryFlow(input);
}

const summarizePatientHistoryPrompt = ai.definePrompt({
  name: 'summarizePatientHistoryPrompt',
  input: {schema: SummarizePatientHistoryInputSchema},
  output: {schema: SummarizePatientHistoryOutputSchema},
  prompt: `You are an expert dentist summarizing patient medical and dental history for quick review.

  Please provide a concise summary of the following patient history:

  {{{patientHistory}}}
  `,
});

const summarizePatientHistoryFlow = ai.defineFlow(
  {
    name: 'summarizePatientHistoryFlow',
    inputSchema: SummarizePatientHistoryInputSchema,
    outputSchema: SummarizePatientHistoryOutputSchema,
  },
  async input => {
    const {output} = await summarizePatientHistoryPrompt(input);
    return output!;
  }
);

'use server';
/**
 * @fileOverview An AI agent that analyzes dental X-rays to identify potential issues.
 *
 * - analyzeDentalXRay - A function that handles the dental X-ray analysis process.
 * - AnalyzeDentalXRayInput - The input type for the analyzeDentalXRay function.
 * - AnalyzeDentalXRayOutput - The return type for the analyzeDentalXRay function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AnalyzeDentalXRayInputSchema = z.object({
  xrayDataUri: z
    .string()
    .describe(
      "A dental X-ray image, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type AnalyzeDentalXRayInput = z.infer<typeof AnalyzeDentalXRayInputSchema>;

const AnalyzeDentalXRayOutputSchema = z.object({
  findings: z.string().describe('The findings from the dental X-ray analysis, including potential issues like cavities or bone loss.'),
});
export type AnalyzeDentalXRayOutput = z.infer<typeof AnalyzeDentalXRayOutputSchema>;

export async function analyzeDentalXRay(input: AnalyzeDentalXRayInput): Promise<AnalyzeDentalXRayOutput> {
  return analyzeDentalXRayFlow(input);
}

const prompt = ai.definePrompt({
  name: 'analyzeDentalXRayPrompt',
  input: {schema: AnalyzeDentalXRayInputSchema},
  output: {schema: AnalyzeDentalXRayOutputSchema},
  prompt: `You are an expert dentist specializing in analyzing dental X-rays.\n\nYou will analyze the provided dental X-ray image and identify any potential issues, such as cavities, bone loss, or other abnormalities.\n\nProvide a detailed report of your findings.\n\nX-ray Image: {{media url=xrayDataUri}}`,
});

const analyzeDentalXRayFlow = ai.defineFlow(
  {
    name: 'analyzeDentalXRayFlow',
    inputSchema: AnalyzeDentalXRayInputSchema,
    outputSchema: AnalyzeDentalXRayOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);

'use server';
/**
 * @fileOverview This file defines a Genkit flow for importing business information from a Google Business Profile URL.
 *
 * - importGoogleBusinessProfile - A function that takes a URL and returns extracted business information.
 * - ImportGoogleBusinessProfileInput - The input type for the importGoogleBusinessProfile function.
 * - ImportGoogleBusinessProfileOutput - The return type for the importGoogleBusinessProfile function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { JSDOM } from 'jsdom';

const ImportGoogleBusinessProfileInputSchema = z.object({
  url: z.string().url().describe('The URL of the Google Business Profile page.'),
});
export type ImportGoogleBusinessProfileInput = z.infer<typeof ImportGoogleBusinessProfileInputSchema>;

const ImportGoogleBusinessProfileOutputSchema = z.object({
  name: z.string().optional().describe('The name of the business.'),
  phoneNumber: z.string().optional().describe('The phone number of the business.'),
  email: z.string().email().optional().describe('The email address of the business.'),
});
export type ImportGoogleBusinessProfileOutput = z.infer<typeof ImportGoogleBusinessProfileOutputSchema>;

// Tool to fetch URL content
const fetchUrlContent = ai.defineTool(
  {
    name: 'fetchUrlContent',
    description: 'Fetches the HTML content of a given URL.',
    inputSchema: z.object({ url: z.string().url() }),
    outputSchema: z.string(),
  },
  async ({ url }) => {
    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const text = await response.text();
      // Use JSDOM to extract only the text content from the body
      const dom = new JSDOM(text);
      return dom.window.document.body.textContent || '';
    } catch (error) {
      console.error('Error fetching URL content:', error);
      throw new Error('Failed to fetch content from the provided URL.');
    }
  }
);


const importGoogleBusinessProfilePrompt = ai.definePrompt({
    name: 'importGoogleBusinessProfilePrompt',
    input: { schema: ImportGoogleBusinessProfileInputSchema },
    output: { schema: ImportGoogleBusinessProfileOutputSchema },
    tools: [fetchUrlContent],
    prompt: `You are an expert at extracting business information from web pages.
    
    A user has provided a URL to their Google Business Profile. Your task is to:
    1. Use the 'fetchUrlContent' tool to get the text content of the page.
    2. From the content, extract the business name, phone number, and email address. If an email is not present, do not include the email field in the output.
    3. Return the extracted information in the specified format.

    URL to process: {{{url}}}
    `,
});


const importGoogleBusinessProfileFlow = ai.defineFlow(
  {
    name: 'importGoogleBusinessProfileFlow',
    inputSchema: ImportGoogleBusinessProfileInputSchema,
    outputSchema: ImportGoogleBusinessProfileOutputSchema,
  },
  async (input) => {
    const { output } = await importGoogleBusinessProfilePrompt(input);
    if (!output) {
      throw new Error('Failed to extract business profile information.');
    }

    // Sanitize the output to ensure it conforms to the schema
    const sanitizedOutput: ImportGoogleBusinessProfileOutput = { ...output };

    // If email is present but is null, empty, or not a valid email format, remove it.
    if (sanitizedOutput.email) {
        const emailValidation = z.string().email().safeParse(sanitizedOutput.email);
        if (!emailValidation.success) {
            delete sanitizedOutput.email;
        }
    }


    return sanitizedOutput;
  }
);


export async function importGoogleBusinessProfile(input: ImportGoogleBusinessProfileInput): Promise<ImportGoogleBusinessProfileOutput> {
    return importGoogleBusinessProfileFlow(input);
}

'use server';
import { config } from 'dotenv';
config();

import '@/ai/flows/summarize-patient-history.ts';
import '@/ai/flows/import-google-business-profile.ts';
import '@/ai/flows/generate-product-description.ts';

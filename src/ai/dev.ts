'use server';
import { config } from 'dotenv';
config();

import '@/ai/flows/summarize-patient-history.ts';

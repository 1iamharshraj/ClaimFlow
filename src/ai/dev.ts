import { config } from 'dotenv';
config();

import '@/ai/flows/analyze-claim-and-generate-json.ts';
import '@/ai/flows/retrieve-and-summarize-claim-history.ts';
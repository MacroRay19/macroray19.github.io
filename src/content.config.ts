import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';
const writing = defineCollection({ loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/writing' }), schema: z.object({ title: z.string(), description: z.string().optional(), pubDate: z.coerce.date(), updated: z.coerce.date().optional(), series: z.string().optional(), type: z.enum(['article', 'essay', 'note']).default('article'), tags: z.array(z.string()).default([]), draft: z.boolean().default(false) }) });
export const collections = { writing };

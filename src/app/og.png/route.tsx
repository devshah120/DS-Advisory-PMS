import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const dynamic = 'force-static';

/** 1200×630 social card at /og.png. The artwork is card.png, set in Manrope, beside this file. */
export async function GET() {
  const card = await readFile(join(process.cwd(), 'src/app/og.png/card.png'));
  return new Response(new Uint8Array(card), { headers: { 'Content-Type': 'image/png' } });
}

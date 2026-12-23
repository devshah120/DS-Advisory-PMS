import { Archivo } from 'next/font/google';

/** The site's one family, shared by the marketing pages and the sign-in screens. */
export const archivo = Archivo({ subsets: ['latin', 'latin-ext'], axes: ['wdth'], variable: '--font-archivo', display: 'swap' });

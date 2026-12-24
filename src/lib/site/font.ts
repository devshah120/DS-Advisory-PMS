import { Manrope } from 'next/font/google';

/** The site's typeface, shared by the marketing pages and the sign-in screens. Product previews use Inter, as the application does. */
export const siteFont = Manrope({ subsets: ['latin', 'latin-ext'], variable: '--font-manrope', display: 'swap' });

import { Breadcrumbs } from '@/components/site/ui/PageHero';

/** Legal page: title, date, contents beside the text. Section ids match the h2 ids in the body. */
export function LegalDoc({ title, path, updated, sections, children }: { title: string; path: string; updated: string; sections: { id: string; title: string }[]; children: React.ReactNode }) {
  return (
    <div className="bg-white">
      <header className="border-b border-line-strong pb-12 pt-[calc(var(--nav-h)+2rem)] lg:pb-16">
        <div className="shell">
          <Breadcrumbs items={[{ label: title, href: path }]} />
          <h1 className="mt-10 text-display-lg font-bold lg:mt-14">{title}</h1>
          <p className="mt-4 text-muted">Last updated {updated}</p>
        </div>
      </header>
      <div className="shell grid gap-12 py-12 lg:grid-cols-[16rem_1fr] lg:gap-20 lg:py-20">
        <nav aria-label="On this page" className="lg:sticky lg:top-32 lg:self-start">
          <ol className="max-lg:columns-2 max-lg:gap-6">
            {sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="block py-2.5 text-[0.9375rem] font-medium leading-snug text-muted transition-colors hover:text-azure-deep">{s.title}</a>
              </li>
            ))}
          </ol>
        </nav>
        <article className="prose-legal max-w-[44rem]">{children}</article>
      </div>
    </div>
  );
}

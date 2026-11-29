import { CompanyLogo } from "@/components/company-logo";
import {
  CognitionPage,
  CognitionStrip,
} from "@/components/cognition-layout";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { PORTFOLIO, slugify, type Company } from "@/lib/portfolio";
import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata(
  "Our companies",
  "Companies creating and stewarding the technologies that will define the machine age.",
  "/companies",
);

// Founders Fund-style index: open tiles, a logo and one phrase, nothing else.
function CompanyTile({ company }: { company: Company }) {
  const logo = company.cardLogo ?? company.logo;

  return (
    <article id={slugify(company.name)} className="pf-tile">
      <a
        href={company.href}
        target="_blank"
        rel="noopener noreferrer"
        className="pf-tile-link"
        aria-label={`Visit ${company.name}`}
      >
        <span className="pf-tile-logo">
          <CompanyLogo name={company.name} src={logo} label={company.logoLabel} size="card" decorative />
        </span>
        {company.blurb ? <span className="pf-tile-phrase" title={company.blurb}>{company.blurb}</span> : null}
      </a>
    </article>
  );
}

export default function CompaniesPage() {
  return (
    <CognitionPage>
      <SiteNav />

      <CognitionStrip className="cog-strip--inset cog-strip--page-start pf-strip">
        <h1 className="sr-only">Our companies</h1>
        <div className="pf-grid">
          {PORTFOLIO.map((company) => (
            <CompanyTile key={company.name} company={company} />
          ))}
        </div>
      </CognitionStrip>

      <SiteFooter />
    </CognitionPage>
  );
}

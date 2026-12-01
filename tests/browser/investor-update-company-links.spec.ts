import { expect, test, type Locator } from "@playwright/test";
import { signInToFund } from "./helpers/lp-session";

const UPDATES: { slug: string; title: string; companies: { name: string; href: string }[] }[] = [
  {
    slug: "august-2026",
    title: "Beyond the Anthropocene",
    companies: [
      { name: "OpenAI", href: "https://openai.com/" },
      { name: "Starcloud", href: "https://www.starcloud.com/" },
      { name: "Anduril", href: "https://www.anduril.com/" },
      { name: "1X", href: "https://www.1x.tech/" },
      { name: "Figure AI", href: "https://www.figure.ai/" },
      { name: "Apptronik", href: "https://apptronik.com/" },
      { name: "Weave Robotics", href: "https://www.weaverobotics.com/" },
      { name: "Aformic", href: "https://aformic.com/" },
      { name: "Budbreak Innovations", href: "https://www.budbreakinnovations.com/" },
      { name: "Aalo Atomics", href: "https://www.aalo.com/" },
      { name: "Apollo Atomics", href: "https://www.apolloatomics.com/" },
      { name: "Quaise Energy", href: "https://quaise.energy/" },
      { name: "Exowatt", href: "https://www.exowatt.com/" },
    ],
  },
  {
    slug: "september-2026",
    title: "The Work Moves Into the World",
    companies: [
      { name: "Higgsfield", href: "https://higgsfield.ai/" },
      { name: "Autostep", href: "https://www.autostep.ai/" },
      { name: "CarSignal", href: "https://trycarsignal.com/" },
      { name: "TryNearby", href: "https://trynearby.com/" },
      { name: "Datoric", href: "https://www.datoric.com/" },
      { name: "Familiar Labs", href: "https://www.thefamiliarlab.com/" },
      { name: "Rasyn", href: "https://www.rasyn.ai/" },
      { name: "Path Robotics", href: "https://www.path-robotics.com/" },
      { name: "Ultrasonium", href: "https://www.ultrasonium.com/" },
      { name: "Molagri", href: "https://molagri.com/" },
      { name: "Blue Origin", href: "https://www.blueorigin.com/" },
      { name: "Apptronik", href: "https://apptronik.com/" },
      { name: "Atomarine", href: "https://atomarine.co/" },
      { name: "Positron", href: "https://www.positron.ai/" },
      { name: "Anduril", href: "https://www.anduril.com/" },
    ],
  },
  {
    slug: "october-2026",
    title: "Intelligence Meets the Production Line",
    companies: [
      { name: "Chef Robotics", href: "https://www.chefrobotics.ai/" },
      { name: "Apptronik", href: "https://apptronik.com/" },
      { name: "1X", href: "https://www.1x.tech/" },
      { name: "Figure AI", href: "https://www.figure.ai/" },
      { name: "Path Robotics", href: "https://www.path-robotics.com/" },
      { name: "Aformic", href: "https://aformic.com/" },
      { name: "Weave Robotics", href: "https://www.weaverobotics.com/" },
      { name: "Standard Bots", href: "https://standardbots.com/" },
      { name: "Atomarine", href: "https://atomarine.co/" },
      { name: "Anduril", href: "https://www.anduril.com/" },
    ],
  },
];

async function firstCompanyLink(copy: Locator, name: string) {
  return copy.locator("a", { hasText: new RegExp(`^${name}$`) }).first();
}

test("links the first mention of each company in every investor update", async ({ page }) => {
  await signInToFund(page);

  for (const update of UPDATES) {
    await page.goto(`/lp/updates/${update.slug}`);
    await expect(page.getByRole("heading", { name: update.title })).toBeVisible();
    const copy = page.locator(".lp-update-article-copy");

    for (const company of update.companies) {
      const link = await firstCompanyLink(copy, company.name);
      await expect(link, `${update.slug} ${company.name}`).toHaveAttribute("href", company.href);
      await expect(link).toHaveAttribute("target", "_blank");
    }

    const linkedNames = await copy.locator("a").evaluateAll((anchors) =>
      anchors
        .filter((anchor) => anchor.getAttribute("target") === "_blank")
        .map((anchor) => anchor.textContent?.trim() ?? ""),
    );
    expect(linkedNames, update.slug).toEqual(update.companies.map((company) => company.name));
  }

  // Newlines before a link must not eat the surrounding space.
  await page.goto("/lp/updates/october-2026");
  await expect(page.locator(".lp-update-article-copy")).toContainText("Apptronik, 1X, Figure AI, Path Robotics");
  await page.goto("/lp/updates/september-2026");
  await expect(page.locator(".lp-update-article-copy")).toContainText("manufacturing process. Molagri is engineering");
  await expect(page.locator(".lp-update-article-copy")).toContainText("$15,000.00 correction to Positron");
  await page.goto("/lp/updates/august-2026");
  await expect(page.locator(".lp-update-article-copy")).toContainText("Apptronik, and Weave Robotics are competing");
});

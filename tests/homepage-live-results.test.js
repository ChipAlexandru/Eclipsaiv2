const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const resultsPath = path.join(root, "public", "homepage-live-results.json");
const componentPath = path.join(root, "src", "views", "homepage-demo", "HomepageDemo.jsx");
const routePath = path.join(root, "app", "api", "homepage-live-results", "route.js");

test("the public snapshot contains only the verified weekly figures and dates", () => {
  const results = JSON.parse(fs.readFileSync(resultsPath, "utf8"));
  assert.deepEqual(results, {
    schema_version: "eclipsai-homepage-live-results-v1",
    status: "snapshot",
    display_status: "snapshot",
    period: { label: "14–20 December 2026", start_date: "2026-12-14", end_date: "2026-12-20" },
    production_lines_changed: 443,
    profit_impact_share_of_sales: 0.012985163505183,
    estimated_waste_reduction_share: 0.242206813820197,
    updated_at: "2026-12-21T06:49+01:00",
    updated_label: "21 December 2026 at 06:49 CET",
  });
});

test("the homepage and public endpoint share the dated snapshot without network access", () => {
  const component = fs.readFileSync(componentPath, "utf8");
  const route = fs.readFileSync(routePath, "utf8");
  for (const source of [route, component]) {
    assert.match(source, /public\/homepage-live-results\.json/);
    assert.doesNotMatch(source, /JULIETTE_PORTAL_ORIGIN|fetch\s*\(/);
  }
  assert.match(component, /period\.start_date/);
  assert.match(component, /period\.end_date/);
  assert.doesNotMatch(component, /aria-busy|hasResolvedLiveResults/);
});

test("all localized homepages carry the weekly result and demo controls", () => {
  for (const locale of ["en", "de", "fr", "it", "ro"]) {
    const contentPath = path.join(root, "src", "views", "fresh-food", `freshFoodContent.${locale}.js`);
    const content = fs.readFileSync(contentPath, "utf8");
    assert.match(content, /live:\s*\{/);
    assert.match(content, /snapshot:/);
    assert.match(content, /production:/);
    assert.match(content, /linesChanged:/);
    assert.match(content, /profitImpact:/);
    assert.match(content, /wasteReduction:/);
    assert.match(content, /demo:\s*\{/);
  }
});

test("locale hero copy stays operator-facing", () => {
  const phrases = {
    en: "Make production decisions for every shop, product, and weekday. Measure the daily effect on profit, sales, and waste.",
    de: "jede Filiale, jeden Artikel und jeden Wochentag",
    fr: "chaque boutique, chaque produit et chaque jour de la semaine",
    it: "ogni punto vendita, prodotto e giorno della settimana",
    ro: "fiecare magazin, produs și zi a săptămânii",
  };
  for (const [locale, phrase] of Object.entries(phrases)) {
    const contentPath = path.join(root, "src", "views", "fresh-food", `freshFoodContent.${locale}.js`);
    assert.ok(fs.readFileSync(contentPath, "utf8").includes(phrase), `${locale} must use operational hero copy`);
  }
});

test("translated visible copy matches the approved daily profit-loop intent", () => {
  const expected = {
    de: { loop: "Tägliche Verbesserungszyklen für den Gewinn aufbauen", impact: "Wirkung", actions: "Massnahmen", demo: "Demo", close: "für tägliche Gewinnmassnahmen" },
    fr: { loop: "Construire des cycles quotidiens d'amélioration du profit", impact: "Impact", actions: "Actions", demo: "Démo", close: "pour les actions quotidiennes qui influencent le profit" },
    it: { loop: "Creare cicli quotidiani di miglioramento del profitto", impact: "Impatto", actions: "Azioni", demo: "Demo", close: "per le azioni quotidiane che incidono sul profitto" },
    ro: { loop: "Construiți cicluri zilnice de îmbunătățire a profitului", impact: "Impact", actions: "Acțiuni", demo: "Demo", close: "pentru acțiunile zilnice care influențează profitul" },
  };
  for (const [locale, copy] of Object.entries(expected)) {
    const contentPath = path.join(root, "src", "views", "fresh-food", `freshFoodContent.${locale}.js`);
    const content = fs.readFileSync(contentPath, "utf8");
    assert.ok(content.includes(`h2: "${copy.loop}"`), `${locale} must translate daily profit improvement loops`);
    assert.ok(content.includes(`proof: "${copy.impact}"`), `${locale} nav must mean Impact`);
    assert.ok(content.includes(`vision: "${copy.actions}"`), `${locale} nav must mean Actions`);
    assert.ok(content.includes(`open: "${copy.demo}"`), `${locale} demo button must stay concise`);
    assert.ok(content.includes(`h2: "The Profit Brain ${copy.close}"`), `${locale} closing must use the brand-for-actions intent`);
    assert.doesNotMatch(content.split("  product: {")[1]?.split("  demo: {")[0] || "", /Nach Ladenschluss|Après la fermeture|Dopo la chiusura|După închiderea/, `${locale} measurement must be daily`);
  }
});

test("every locale uses the Profit Brain in the closing page and FAQ", () => {
  for (const locale of ["en", "de", "fr", "it", "ro"]) {
    const contentPath = path.join(root, "src", "views", "fresh-food", `freshFoodContent.${locale}.js`);
    const content = fs.readFileSync(contentPath, "utf8");
    const faq = content.split("  faq: {")[1]?.split("  footer: {")[0];
    assert.ok(faq, `${locale} FAQ must exist`);
    assert.doesNotMatch(faq, /Eclipsai/i, `${locale} FAQ must use the Profit Brain`);
    assert.match(faq, /The Profit Brain/);
    assert.match(content, /offer:\s*\{\s*h2:\s*"The Profit Brain/);
    assert.match(content, /diagram:\s*\{/);
    assert.match(content, /tracker:\s*\{/);
  }
});

test("Impact headline states the 1% opportunity without approximation in every locale", () => {
  for (const locale of ["en", "de", "fr", "it", "ro"]) {
    const contentPath = path.join(root, "src", "views", "fresh-food", `freshFoodContent.${locale}.js`);
    const content = fs.readFileSync(contentPath, "utf8");
    const proof = content.split("  proof: {")[1]?.split("  vision: {")[0];
    assert.ok(proof, `${locale} Impact section must exist`);
    assert.match(proof, /h2Value: "1%"/);
    assert.doesNotMatch(proof.split("    lede:")[0], /approximately|around|about|rund|ungefähr|environ|approximativ|circa|aproximativ|~|≈/i);
  }
});

test("mobile hides only the Profit Brain schematic and keeps the Demo control", () => {
  const css = fs.readFileSync(path.join(root, "src", "views", "homepage-demo", "homepageDemo.css"), "utf8");
  const component = fs.readFileSync(componentPath, "utf8");
  assert.match(css, /@media \(max-width: 900px\)[\s\S]*?\.homepage-demo-profit-graphic \{ display: none; \}/);
  assert.match(css, /\.homepage-demo-approach-stage \{ grid-template-columns: 1fr; gap: 24px; \}/);
  assert.match(component, /<ProfitBrainGraphic labels=\{c\.product\.diagram\} \/>[\s\S]*?<button[\s\S]*?className="homepage-demo-open-demo"/);
});

test("display headlines do not end in full stops", () => {
  for (const locale of ["en", "de", "fr", "it", "ro"]) {
    const contentPath = path.join(root, "src", "views", "fresh-food", `freshFoodContent.${locale}.js`);
    const content = fs.readFileSync(contentPath, "utf8");
    const displayBlocks = ["  hero: {", "  product: {", "  vision: {", "  offer: {", "  faq: {"];
    for (const marker of displayBlocks) {
      const block = content.split(marker)[1]?.split("\n  },")[0] || "";
      const headline = block.match(/\n\s+h(?:1|2): "([^"]+)"/)?.[1];
      assert.ok(headline, `${locale} ${marker.trim()} must have a headline`);
      assert.doesNotMatch(headline, /\.$/, `${locale} ${marker.trim()} headline must not end in a full stop`);
    }
  }
});

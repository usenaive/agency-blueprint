/**
 * The `agency` blueprint, declared.
 *
 * This is the file `naive up` reads. A person clones this repo, sets NAIVE_API_KEY, runs
 * `naive up`, and the platform provisions everything below into their organization: the one app
 * (public site at `/`, operator dashboard under `/app`) and the chosen template's eight agents.
 * Re-running is idempotent — resources are keyed by name.
 *
 * The blueprint is the machine and is shared: the screens, `/api/*`, `/mcp`, the store, the
 * operator bearer, the build and the approval flow do not change with the template. The template
 * is data — `templates/blank.ts`, the one this blueprint carries. Its specialisms (SEO & GEO,
 * Product design, …) are teams in `crews/`, each added to a company beside this agency (ADR-3010
 * in usenaive/vetta-mono); the retired `seo-geo` and `product-design` templates keep running in the
 * companies that installed them, from the releases they installed.
 *
 * The dashboard declares its MCP endpoint (`mcp: "/mcp"`), so every agent in the project is
 * offered the dashboard's tools automatically on each turn — no per-agent wiring; the platform
 * mints the token and injects it into the app as `VETTA_MCP_TOKEN`.
 *
 * Standalone clones install `@usenaive-sdk/blueprints` from npm; inside the monorepo it resolves
 * via the workspace protocol.
 */
import { defineProject, type DefineInput } from "@usenaive-sdk/blueprints";
import { ACTIVE_TEMPLATE } from "./templates/active.ts";
import { AGENCY_IDENTITY } from "./templates/blank.ts";
import { PROJECT, TEMPLATE } from "./templates/index.ts";

/**
 * The platform's four mini apps every agency template carries (the owner's rule: SEO & GEO, Ads,
 * Calendar and CRM), declared exactly as the Client agency's crews declare them
 * (`crews/clients-recruiting/naive.config.json`). They are the platform's own screens over the
 * company's CRM, calendar and tagged files — nothing to build — and sit beside the dashboard app.
 */
const MINI_APPS: NonNullable<DefineInput["mini_apps"]> = [
  {
    slug: "crm", name: "CRM", icon: "person",
    pages: [{ slug: "clients", title: "Clients", spec: { root: "page", elements: {
      page: { type: "Page", props: {}, children: ["crm"] },
      crm: { type: "Crm", props: {} },
    } } }],
  },
  {
    slug: "calendar", name: "Calendar", icon: "calendar",
    pages: [{ slug: "month", title: "Calendar", spec: { root: "page", elements: {
      page: { type: "Page", props: {}, children: ["calendar", "week"] },
      calendar: { type: "Calendar", props: {} },
      team: { type: "Schedule", props: { week: { $source: "schedule" } } },
      week: { type: "Section", props: { title: "Your team this week", hide_empty: true }, children: ["team"] },
    } } }],
  },
  {
    slug: "ads", name: "Ads", icon: "megaphone",
    pages: [{ slug: "ads", title: "Ads", spec: { root: "page", elements: {
      page: { type: "Page", props: {}, children: ["ads"] },
      ads: { type: "AdsLibrary", props: {} },
    } } }],
  },
  {
    slug: "seo-geo", name: "SEO & GEO", icon: "list",
    pages: [{ slug: "seo", title: "SEO & GEO", spec: { root: "page", elements: {
      page: { type: "Page", props: {}, children: ["seo"] },
      seo: { type: "SeoLibrary", props: {} },
    } } }],
  },
];

export default defineProject({
  name: PROJECT,
  blueprint: "agency",
  /** Chosen in `templates/index.ts`, so the config, the screens and the site cannot disagree. */
  template: TEMPLATE,
  /** What the studio calls this template and says it does, and its first week on the launch card. */
  title: ACTIVE_TEMPLATE.title,
  description: ACTIVE_TEMPLATE.description,
  roadmap: ACTIVE_TEMPLATE.roadmap,
  /**
   * The template's crew. Declared directly, not through `templates`: the engine still lists the retired
   * `seo-geo` and `product-design` for the companies that run them, and would refuse a repo that carries
   * fewer templates than it lists (a switch that narrows); with one template there is nothing to switch.
   */
  agents: ACTIVE_TEMPLATE.agents,
  /**
   * No seat builds or edits an app (ADR-3140 in usenaive/vetta-mono): the site changes through `update_site`,
   * the rest is filed through the dashboard's tools. Without this the engine gives every seat the computer's
   * file tools and `apps` deploy on the dashboard, the inbox seat too, as it does any crew that builds apps.
   */
  crew_edits_apps: false,
  /**
   * The ≤4 questions the studio asks before provisioning (plan §4). The answers become the project
   * context every agent reads first (`project_context`, canonical-spec §31.8); no `{ from_env }`
   * reader is needed for an answer to a declared question.
   */
  questions: ACTIVE_TEMPLATE.questions,
  /**
   * The template's Operator's Manual (`manuals/<template>.md`), written into the company's Files
   * under Playbooks. It lives beside the crew it describes, so a seat and its manual change in one
   * pull request; the platform's publisher carries it inline, since a hosted apply has no checkout.
   */
  docs: [{ name: "📖 Operator's Manual.md", file: `manuals/${TEMPLATE}.md` }],
  /**
   * The crew the dashboard provisions per client at onboarding (`server/proxy.ts`), published so
   * the studio can show it. Names carry the client's slug at runtime, so only the shape is here.
   */
  crew_per_client: ACTIVE_TEMPLATE.crew.map(({ name, role, description }) => ({ name, role, description })),

  /**
   * The agency's persona, and the reason a connected account is reachable from an agent at all.
   *
   * Connection tools resolve `session → agent → agent_identity → identity → connected accounts`, so
   * an agent holding no identity is offered none of them — which is what every agent of this
   * blueprint was. The mailbox names in `templates/blank.ts` were written, allow-listed and never
   * once offered to a turn, and nothing reported it: the resolver simply returned an empty list.
   *
   * Declaring the persona here and naming it on each agent (and on each schedule, which fires with
   * no operator behind it and would otherwise speak as nobody) is the grant. `up` refuses an agent
   * whose identity was not provisioned rather than creating one that runs as nobody, so a persona
   * dropped from this list fails the apply by name instead of quietly emptying every toolset.
   *
   * It is also the persona the dashboard's own connection routes act as: export its `idn_` id as
   * `NAIVE_IDENTITY_ID` and the accounts a client's Connections tab lists are exactly the accounts
   * its agents can reach.
   */
  identities: [
    {
      name: AGENCY_IDENTITY,
      description: "The agency itself — the persona its agents read, draft and connect accounts as.",
      /**
       * The company's one inbox (owner, 2026-11-17, ADR-3132 in usenaive/vetta-mono): `hello@` on the company's
       * domain, its mail waking the `inbox` seat, which reads nothing else and sends only a lead's draft the CEO passes it (on autopilot without asking). Teams declare none, so every
       * team's mail is this one, and outside mail never wakes a seat that reads client files.
       */
      inbox: { localpart: "hello", agent: "inbox" },
    },
  ],

  mini_apps: MINI_APPS,

  apps: [
    {
      name: "dashboard",
      type: "fullstack",
      description:
        "The agency's public site at / — served from the site profile the team edits — and the operator dashboard under /app: signed clients' workspaces, approvals, agents. The pipeline is the CRM.",
      deploy_dir: "dist",
      mcp: "/mcp",
      /** The one app the crew files into and the site is served from; the template cannot run without it. */
      required: true,
      /**
       * The deployed dashboard calls the platform on your behalf — the agency chat, the agent
       * roster, each client's connections, and the per-client crew provisioned at onboarding — so
       * it needs the same key you run `naive up` with. `{ from_env }` reads your shell at apply
       * time, so no secret sits in this file and an unset variable refuses the apply by name. The
       * other two are literals and only when set: a base URL and an identity id are not secrets,
       * and a `{ from_env }` on an unset optional would refuse the whole apply.
       *
       * Without the key the dashboard still runs: the clients and the deliverable queue are the app's
       * own database, so they work, and every platform-backed route answers 503 "not configured"
       * in the screen that asked for it instead of pretending.
       *
       * `DASHBOARD_TOKEN` is the operator's own bearer for `/api/*` — the CRM holds client
       * contacts and their email addresses, the roster holds system prompts, and the queue and the
       * session relay are writable, so the deployed URL cannot be open. It is `{ generate: true }`
       * (`canonical-spec §29.7`): the value is "any long random string", asking a person to invent
       * entropy was never a setup question, and a hosted install has no shell to read one out of.
       * The platform makes one, once, on the apply that creates the app, and no later apply rolls
       * it out from under the running build. It is unreadable by design — no route returns an app
       * secret — so the dashboard comes up CLOSED rather than open, and an operator who wants a
       * token they know sets their own with `POST /v1/apps/{id}/secrets`, once.
       *
       * `DASHBOARD_PASSWORD` is the one credential made to be handed to a person. Also
       * `{ generate: true }`, but for this name the platform generates a password-shaped value
       * (four groups of four, `kq7m-x2rt-8bvn-pz4h`) and keeps a copy it will show the operator
       * from the studio's Access panel (`GET /v1/apps/{id}/access`, audited) — for the browser the
       * studio cannot hand back signed in, or a colleague's. `/api/enter` trades it for the same
       * cookie a ticket earns; rotation is `POST /v1/apps/{id}/access`, never a re-apply.
       *
       * `NAIVE_API_URL` and `NAIVE_IDENTITY_ID` are deliberately NOT here. They were `process.env`
       * reads, evaluated when this declaration is BUILT — so the publisher's shell was baked into
       * the bytes every customer installs — and on a hosted apply there is no shell at all, so both
       * silently vanished and the dashboard fell back to the production base URL with no persona.
       * Declaring them with `{ from_env }` would be worse: a laptop apply would then refuse for
       * want of two variables nobody has. The platform knows both and writes them into this app
       * itself, the way it already writes `VETTA_MCP_TOKEN`.
       */
      env: {
        NAIVE_API_KEY: { from_env: "NAIVE_API_KEY" },
        DASHBOARD_TOKEN: { generate: true as const },
        DASHBOARD_PASSWORD: { generate: true as const },
      },
    },
  ],

});

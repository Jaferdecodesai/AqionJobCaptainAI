import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { FIXTURE_CV_SKILLS, FIXTURE_NOW, FIXTURE_RAW_POSTS } from "./linkedinPosts.fixtures";
import {
  DISCOVERY_DISABLED_MESSAGE,
  DiscoveryError,
  applyFitScores,
  buildDiscoveryQueries,
  canonicalPostUrl,
  createBrightDataProvider,
  createFixtureProvider,
  discoverHiringPosts,
  judgementsFromOverlap,
  linkedInPostsProvider,
  pasteInputForPost,
  requirementsFromCvOverlap,
  selectHiringPosts,
  type DiscoveredHiringPost,
  type FitJudgement,
  type RawLinkedInPost,
} from "./linkedinPosts";

process.env.AI_INTEGRATIONS_OPENAI_BASE_URL ??= "https://example.invalid/v1";
process.env.AI_INTEGRATIONS_OPENAI_API_KEY ??= "sk-test";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");

test("queries name the role and stay on LinkedIn posts from the search box", () => {
  const queries = buildDiscoveryQueries(["Product Manager"], ["Dubai", "Abu Dhabi"]);
  assert.ok(queries.some((q) => q.startsWith("hiring Product Manager Dubai ")));
  assert.ok(queries.some((q) => q.startsWith("hiring Product Manager Abu Dhabi ")));
  assert.ok(queries.some((q) => q.includes("#hiring UAE Product Manager")));
  assert.ok(queries.some((q) => q.includes('"send CV to" Product Manager Dubai')));
  assert.ok(queries.every((q) => q.endsWith("site:linkedin.com/posts")));
  const injected = buildDiscoveryQueries(["Product Manager site:example.com"], ["Dubai"]);
  assert.equal(injected.some((q) => q.includes("example.com")), false);
  assert.equal(buildDiscoveryQueries([], ["Dubai"]).length, 0);
});

test("post URLs are canonical and the Jobs tab is ignored", () => {
  assert.equal(
    canonicalPostUrl("https://www.linkedin.com/posts/sara_activity-1?trk=public_post"),
    "https://www.linkedin.com/posts/sara_activity-1",
  );
  assert.equal(canonicalPostUrl("https://www.linkedin.com/jobs/view/123"), null);
  assert.equal(canonicalPostUrl("https://example.com/posts/sara"), null);
  assert.equal(canonicalPostUrl("https://evil-linkedin.com/posts/sara"), null);
  assert.equal(canonicalPostUrl("http://www.linkedin.com/posts/sara"), null);
});

test("fixture posts keep hiring posts, drop the rest, and dedupe by URL", () => {
  const posts = selectHiringPosts(FIXTURE_RAW_POSTS, FIXTURE_NOW);
  assert.deepEqual(
    posts.map((p) => p.role),
    ["Sous Chef", "Product Manager"],
  );
  assert.equal(new Set(posts.map((p) => p.url)).size, posts.length);
  const product = posts[1];
  assert.equal(product.posterName, "Sara Ahmed");
  assert.equal(product.company, "Acme Logistics");
  assert.equal(product.location, "Dubai");
  assert.equal(product.contactEmail, "jobs@acme.example");
  assert.equal(product.url, "https://www.linkedin.com/posts/sara-ahmed_hiring-activity-111");
  assert.equal(posts[0].location, "Abu Dhabi");
  assert.equal(posts[0].contactEmail, null);
  assert.equal(posts[0].company, "Harbour Kitchens");
});

test("an undated hiring post stays, and a short snippet does not", () => {
  const undated: RawLinkedInPost = {
    url: "https://www.linkedin.com/posts/undated_hiring-activity-777",
    title: "Hana on LinkedIn",
    text: "Gulf Retail is hiring a Buyer in Sharjah. Send your CV to buyer@gulf.example.",
  };
  const short: RawLinkedInPost = {
    url: "https://www.linkedin.com/posts/short_hiring-activity-778",
    title: "We're hiring",
    text: "Too short",
  };
  const posts = selectHiringPosts([undated, short], FIXTURE_NOW);
  assert.equal(posts.length, 1);
  assert.equal(posts[0].postedAt, null);
  assert.equal(posts[0].location, "Sharjah");
  assert.equal(posts[0].contactEmail, "buyer@gulf.example");
});

test("discovery ignores a failed query and still returns the posts that arrived", async () => {
  let calls = 0;
  const posts = await discoverHiringPosts({
    roles: ["Product Manager"],
    locations: ["Dubai"],
    now: FIXTURE_NOW,
    provider: {
      id: "fixture",
      async search() {
        calls += 1;
        if (calls === 1) throw new Error("zone down");
        return FIXTURE_RAW_POSTS;
      },
    },
  });
  assert.ok(calls >= 2);
  assert.equal(posts.length, 2);
});

test("discovery fails clearly when every query fails and does not invent posts", async () => {
  await assert.rejects(
    () =>
      discoverHiringPosts({
        roles: ["Product Manager"],
        locations: ["Dubai"],
        now: FIXTURE_NOW,
        provider: {
          id: "fixture",
          async search() {
            throw new Error("network");
          },
        },
      }),
    (err: unknown) => err instanceof DiscoveryError && err.message === "LinkedIn post search failed. Nothing was saved.",
  );
});

test("a missing provider key disables discovery instead of throwing", () => {
  const off = linkedInPostsProvider({ NODE_ENV: "development" });
  assert.equal(off.enabled, false);
  assert.equal(off.provider, null);
  assert.equal(off.message, DISCOVERY_DISABLED_MESSAGE);

  const fixture = linkedInPostsProvider(
    { NODE_ENV: "development", LINKEDIN_POSTS_PROVIDER: "fixture" },
    FIXTURE_RAW_POSTS,
  );
  assert.equal(fixture.enabled, true);
  assert.equal(fixture.provider?.id, "fixture");

  const productionFixture = linkedInPostsProvider({
    NODE_ENV: "production",
    LINKEDIN_POSTS_PROVIDER: "fixture",
  });
  assert.equal(productionFixture.enabled, false);

  const productionReal = linkedInPostsProvider({
    NODE_ENV: "production",
    LINKEDIN_POSTS_PROVIDER: "fixture",
    BRIGHT_DATA_API_TOKEN: "token",
    BRIGHT_DATA_SERP_ZONE: "serp_api",
  });
  assert.equal(productionReal.provider?.id, "brightdata");
});

test("the Bright Data provider searches recent LinkedIn posts and does not send a login", async () => {
  const token = "super-secret-token";
  const captured: { url: string; init: RequestInit }[] = [];
  const provider = createBrightDataProvider({
    token,
    zone: "serp_api",
    fetchImpl: async (url, init) => {
      captured.push({ url: String(url), init: init ?? {} });
      return new Response(
        JSON.stringify({
          organic: [
            {
              link: "https://www.linkedin.com/posts/sara_activity-9?trk=1",
              title: "Sara Ahmed on LinkedIn: We're hiring a Product Manager",
              description:
                "Acme Logistics is hiring a Product Manager in Dubai. Send your CV to jobs@acme.example.",
              date: "2 days ago",
            },
            {
              link: "https://www.linkedin.com/jobs/view/99",
              title: "Jobs tab",
              description: "Acme Logistics is hiring a Product Manager in Dubai. Send your CV to jobs@acme.example.",
            },
            {
              link: "https://news.example/hiring",
              title: "Blog",
              description: "Acme Logistics is hiring a Product Manager in Dubai.",
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    },
  });
  const rows = await provider.search({
    query: "hiring Product Manager Dubai site:linkedin.com/posts",
    since: FIXTURE_NOW,
  });
  assert.equal(rows.length, 1);
  assert.equal(rows[0].url, "https://www.linkedin.com/posts/sara_activity-9?trk=1");
  const sent = captured[0];
  assert.ok(sent);
  assert.equal(sent.url, "https://api.brightdata.com/request");
  const headers = sent.init.headers as Record<string, string>;
  assert.equal(headers.Authorization, `Bearer ${token}`);
  assert.equal(headers.Cookie, undefined);
  assert.equal(JSON.stringify(headers).toLowerCase().includes("cookie"), false);
  const body = JSON.parse(String(sent.init.body));
  assert.equal(body.zone, "serp_api");
  assert.equal(body.format, "raw");
  assert.match(body.url, /site%3Alinkedin\.com%2Fposts/);
  assert.match(body.url, /tbs=qdr%3Aw/);
  assert.equal(String(body.url).includes("linkedin.com/jobs"), false);

  const rejected = createBrightDataProvider({
    token,
    zone: "serp_api",
    fetchImpl: async () => new Response(JSON.stringify({ error: token }), { status: 401 }),
  });
  await assert.rejects(
    () => rejected.search({ query: "hiring Product Manager Dubai", since: FIXTURE_NOW }),
    (err: unknown) => {
      assert.equal(err instanceof DiscoveryError, true);
      assert.equal(String((err as Error).message).includes(token), false);
      return true;
    },
  );
});

test("scores use the existing rubric and a low fit stays in the list", async () => {
  const { computeScore } = await import("./ai");
  const posts = await discoverHiringPosts({
    roles: ["Product Manager"],
    locations: ["Dubai", "Abu Dhabi"],
    provider: createFixtureProvider(FIXTURE_RAW_POSTS),
    now: FIXTURE_NOW,
  });
  const judgements = judgementsFromOverlap(posts, FIXTURE_CV_SKILLS, computeScore);
  const scored = applyFitScores(posts, judgements);
  assert.equal(scored.length, 2);
  const kitchen = scored.find((p) => p.role === "Sous Chef");
  const product = scored.find((p) => p.role === "Product Manager");
  assert.ok(kitchen && product);
  assert.equal(kitchen.lowFit, true);
  assert.equal(product.lowFit, false);
  assert.ok(product.score >= 50);
  assert.ok(kitchen.score < 50);
  assert.deepEqual(
    requirementsFromCvOverlap(product.text, FIXTURE_CV_SKILLS).map((r) => r.status),
    ["met", "met", "met"],
  );

  const forced: FitJudgement = { score: 12, verdict: "Low", strengths: [], gaps: ["kitchen"] };
  const kept = applyFitScores([product], [forced]);
  assert.equal(kept.length, 1);
  assert.equal(kept[0].lowFit, true);
  assert.equal(kept[0].score, 12);
});

test("a found post is the same input the paste flow already accepts", () => {
  const [post] = selectHiringPosts(FIXTURE_RAW_POSTS, FIXTURE_NOW);
  const input = pasteInputForPost(post as DiscoveredHiringPost);
  assert.equal(input.kind, "hiring_post");
  assert.equal(input.url, post.url);
  assert.ok(input.text.length >= 40);
  assert.ok(input.text.length <= 20000);
});

test("discovery does not send mail and still scores with the existing hiring-post analyser", () => {
  const route = readFileSync(resolve(root, "artifacts/api-server/src/routes/linkedinPosts.ts"), "utf8");
  const ui = readFileSync(resolve(root, "artifacts/hirerun/src/components/linkedin-discovery.tsx"), "utf8");
  assert.equal(route.includes("sendRecruiterEmail"), false);
  assert.equal(route.includes("analyseHiringPost"), true);
  assert.equal(route.includes("computeScore"), true);
  assert.equal(route.includes("applyFitScores"), true);
  assert.equal(ui.includes("useCreateOutreach"), true);
  assert.equal(ui.includes("useCreateEmail"), true);
  assert.equal(ui.includes("LOW_FIT_NOTE"), true);
  assert.equal(ui.includes("sendRecruiterEmail"), false);
  assert.equal(/\.filter\([^)]*lowFit/.test(ui), false);
});

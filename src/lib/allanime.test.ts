import test from "node:test";
import assert from "node:assert";
import { searchAnime, getEpisodesList, getEpisodeSources } from "./allanime.js";

test("searchAnime should return results for 'banana fish'", async () => {
  const results = await searchAnime("banana fish");
  assert.ok(Array.isArray(results), "Results should be an array");
  assert.ok(results.length > 0, "Should have at least one result");
  assert.ok(results.some((r) => r.name.toLowerCase().includes("banana fish")), "Should contain banana fish");
});

test("getEpisodesList should return episodes for banana fish", async () => {
  // First get the ID
  const searchResults = await searchAnime("banana fish");
  const id = searchResults[0].id;
  
  const episodes = await getEpisodesList(id);
  assert.ok(episodes, "Should return episode details");
  assert.ok(episodes.sub, "Should have subbed episodes array");
  assert.ok(episodes.sub.length > 0, "Should have episodes");
});

test("getEpisodeSources should return sources for banana fish episode 1", async () => {
  const searchResults = await searchAnime("banana fish");
  const id = searchResults[0].id;
  
  const sources = await getEpisodeSources(id, "1", "sub");
  assert.ok(Array.isArray(sources), "Should return an array of sources");
  assert.ok(sources.length > 0, "Should have at least one source");
  assert.ok(sources[0].sourceName, "Source should have a name");
  assert.ok(sources[0].sourceUrl, "Source should have a URL");
});

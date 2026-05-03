import { FastMCP } from "fastmcp";
import { z } from "zod";
import { searchAnime, getEpisodesList, getEpisodeSources } from "../lib/allanime.js";

export const registeredToolInfo = [
  {
    description: "Search for an anime by name. Returns the anime ID, name, available episodes, and rich metadata (description, genres, score, and thumbnail).",
    name: "search_anime",
  },
  {
    description: "Get the available episodes for an anime by ID.",
    name: "get_episodes",
  },
  {
    description: "Get streaming sources for a specific episode of an anime.",
    name: "get_episode_sources",
  },
] as const;

export function registerTools(server: FastMCP) {
  server.addTool({
    name: "search_anime",
    description: "Search for an anime by name. Returns a list of matching anime with their IDs, descriptions, genres, scores, and thumbnails.",
    parameters: z.object({
      query: z.string().describe("The name of the anime to search for."),
      mode: z.enum(["sub", "dub", "raw"]).optional().describe("Translation type (default: sub)."),
    }),
    execute: async ({ query, mode }) => {
      const results = await searchAnime(query, mode);
      return JSON.stringify(results, null, 2);
    },
  });

  server.addTool({
    name: "get_episodes",
    description: "Get the available episodes for a specific anime show ID.",
    parameters: z.object({
      showId: z.string().describe("The ID of the anime show (obtained from search_anime)."),
    }),
    execute: async ({ showId }) => {
      const episodes = await getEpisodesList(showId);
      return JSON.stringify(episodes, null, 2);
    },
  });

  server.addTool({
    name: "get_episode_sources",
    description: "Get streaming sources for a specific episode.",
    parameters: z.object({
      showId: z.string().describe("The ID of the anime show."),
      episodeString: z.string().describe("The episode number as a string (e.g., '1')."),
      mode: z.enum(["sub", "dub", "raw"]).optional().describe("Translation type (default: sub)."),
    }),
    execute: async ({ showId, episodeString, mode }) => {
      const sources = await getEpisodeSources(showId, episodeString, mode);
      return JSON.stringify(sources, null, 2);
    },
  });
}

import crypto from "crypto";
import { Anilist } from "@tdanks2000/anilist-wrapper";

const AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:109.0) Gecko/20100101 Firefox/121.0";
const REFR = "https://allmanga.to";
const API_BASE = "https://api.allanime.day/api";

const ALLANIME_KEY = crypto.createHash("sha256").update("Xot36i3lK3:v1").digest("hex");
const anilistClient = new Anilist();

export interface SearchResult {
  id: string;
  name: string;
  availableEpisodes: Record<string, number>;
  thumbnail?: string;
  description?: string;
  genres?: string[];
  score?: number;
}

export interface EpisodeDetail {
  sub?: string[];
  dub?: string[];
  raw?: string[];
}

export interface SourceUrl {
  sourceName: string;
  sourceUrl: string;
}

function decodeTobeparsed(blob: string): SourceUrl[] {
  try {
    const buf = Buffer.from(blob, "base64");
    const iv = buf.subarray(1, 13);
    const ctr = Buffer.concat([iv, Buffer.from("00000002", "hex")]);
    const ct = buf.subarray(13);
    
    const decipher = crypto.createDecipheriv("aes-256-ctr", Buffer.from(ALLANIME_KEY, "hex"), ctr);
    const decrypted = Buffer.concat([decipher.update(ct), decipher.final()]);
    const text = decrypted.toString("utf8");
    
    const results: SourceUrl[] = [];
    const regex = /"sourceUrl":"--([^"]*)".*?"sourceName":"([^"]*)"/g;
    let match;
    while ((match = regex.exec(text)) !== null) {
      results.push({
        sourceUrl: match[1],
        sourceName: match[2],
      });
    }
    return results;
  } catch (e) {
    console.error("Failed to decode tobeparsed:", e);
    return [];
  }
}

export async function searchAnime(query: string, mode: "sub" | "dub" | "raw" = "sub"): Promise<SearchResult[]> {
  const gql = `query( $search: SearchInput $limit: Int $page: Int $translationType: VaildTranslationTypeEnumType $countryOrigin: VaildCountryOriginEnumType ) { shows( search: $search limit: $limit page: $page translationType: $translationType countryOrigin: $countryOrigin ) { edges { _id name availableEpisodes __typename } }}`;
  const vars = {
    search: { allowAdult: false, allowUnknown: false, query },
    limit: 40,
    page: 1,
    translationType: mode,
    countryOrigin: "ALL"
  };

  const [allanimeResponse, anilistResponse] = await Promise.allSettled([
    fetch(API_BASE, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": AGENT,
        "Referer": REFR,
      },
      body: JSON.stringify({ variables: vars, query: gql })
    }),
    anilistClient.anime.getAnimeBySearch(query).catch(() => null)
  ]);

  if (allanimeResponse.status === "rejected" || !allanimeResponse.value.ok) {
    throw new Error(`Failed to search anime from provider.`);
  }

  const data = await allanimeResponse.value.json() as any;
  if (!data?.data?.shows?.edges) return [];

  // Extract Anilist data for cross-referencing
  const anilistMedia = anilistResponse.status === "fulfilled" && anilistResponse.value?.Page?.media 
    ? anilistResponse.value.Page.media 
    : [];

  return data.data.shows.edges.map((edge: any) => {
    // Find a matching anime from Anilist by comparing normalized titles
    const animeName = edge.name.toLowerCase();
    const match = anilistMedia.find((m: any) => {
      const titles = [m.title?.english, m.title?.romaji, m.title?.userPreferred].filter(Boolean).map(t => t.toLowerCase());
      return titles.some(t => t.includes(animeName) || animeName.includes(t));
    });

    return {
      id: edge._id,
      name: edge.name,
      availableEpisodes: edge.availableEpisodes,
      thumbnail: match?.coverImage?.large || match?.coverImage?.medium,
      description: match?.description?.replace(/<[^>]*>?/gm, ''), // strip html tags
      genres: match?.genres,
      score: match?.averageScore
    };
  });
}

export async function getEpisodesList(showId: string): Promise<EpisodeDetail> {
  const gql = `query ($showId: String!) { show( _id: $showId ) { _id availableEpisodesDetail }}`;
  const vars = { showId };

  const response = await fetch(API_BASE, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent": AGENT,
      "Referer": REFR,
    },
    body: JSON.stringify({ variables: vars, query: gql })
  });

  if (!response.ok) {
    throw new Error(`Failed to get episodes: ${response.statusText}`);
  }

  const data = await response.json() as any;
  return data?.data?.show?.availableEpisodesDetail || {};
}

export async function getEpisodeSources(showId: string, episodeString: string, mode: "sub" | "dub" | "raw" = "sub"): Promise<SourceUrl[]> {
  const queryHash = "d405d0edd690624b66baba3068e0edc3ac90f1597d898a1ec8db4e5c43c00fec";
  const vars = JSON.stringify({ showId, translationType: mode, episodeString });
  const ext = JSON.stringify({ persistedQuery: { version: 1, sha256Hash: queryHash } });

  const encodedVars = vars.replace(/"/g, "%22").replace(/:/g, "%3A").replace(/{/g, "%7B").replace(/}/g, "%7D").replace(/,/g, "%2C");
  const encodedExt = ext.replace(/"/g, "%22").replace(/:/g, "%3A").replace(/{/g, "%7B").replace(/}/g, "%7D").replace(/,/g, "%2C").replace(/ /g, "%20");

  const url = `${API_BASE}?variables=${encodedVars}&extensions=${encodedExt}`;

  let response: Response | undefined;
  const controllerGET = new AbortController();
  const timeoutGET = setTimeout(() => controllerGET.abort(), 10000);
  try {
    response = await fetch(url, {
      method: "GET",
      headers: {
        "User-Agent": AGENT,
        "Referer": "https://youtu-chan.com",
        "Origin": "https://youtu-chan.com",
      },
      signal: controllerGET.signal
    });
    clearTimeout(timeoutGET);
  } catch (err) {
    clearTimeout(timeoutGET);
  }

  let rawStr = "";
  if (response && response.ok) {
    const data = await response.json() as any;
    rawStr = JSON.stringify(data);
  }

  if (!rawStr || !rawStr.includes("tobeparsed")) {
    const gql = `query ($showId: String!, $translationType: VaildTranslationTypeEnumType!, $episodeString: String!) { episode( showId: $showId translationType: $translationType episodeString: $episodeString ) { episodeString sourceUrls }}`;
    const postVars = { showId, translationType: mode, episodeString };
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);
  try {
    response = await fetch(API_BASE, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": AGENT,
        "Referer": REFR,
      },
      body: JSON.stringify({ variables: postVars, query: gql }),
      signal: controller.signal
    });
    clearTimeout(timeoutId);
    if (response.ok) {
      const data = await response.json() as any;
      rawStr = JSON.stringify(data);
    }
  } catch (err) {
    clearTimeout(timeoutId);
  }
  }

  const sources = [];
  const tobeparsedMatch = rawStr.match(/"tobeparsed":"([^"]+)"/);
  if (tobeparsedMatch) {
    sources.push(...decodeTobeparsed(tobeparsedMatch[1]));
  } else {
    const regex = /"sourceUrl":"(?:--)?([^"]*)".*?"sourceName":"([^"]*)"/g;
    let match;
    while ((match = regex.exec(rawStr)) !== null) {
      sources.push({ sourceUrl: match[1], sourceName: match[2] });
    }
  }

  // Resolve sources to actual final URLs concurrently
  const resolvedSources: SourceUrl[] = [];
  const promises = sources.map(async (src) => {
    try {
      const decodedPath = decodeCustomHex(src.sourceUrl);
      const url = `https://allanime.day${decodedPath}`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      try {
        const res = await fetch(url, {
          headers: { "User-Agent": AGENT, "Referer": REFR },
          signal: controller.signal
        });
        clearTimeout(timeoutId);
        if (!res.ok) return;
        const data = await res.json() as any;
        const links = data?.links || [];
        for (const link of links) {
          if (link.link) {
            resolvedSources.push({
              sourceName: `${src.sourceName} (${link.resolutionStr || 'Unknown'})`,
              sourceUrl: link.link
            });
          }
        }
      } catch (err) {
        clearTimeout(timeoutId);
      }
    } catch (e) {
      // Ignore failures for specific providers
    }
  });

  await Promise.allSettled(promises);

  return resolvedSources.length > 0 ? resolvedSources : sources;
}

const customHexMap: Record<string, string> = {
  "00": "8", "01": "9", "02": ":", "03": ";", "05": "=", "07": "?", "08": "0", "09": "1", "0a": "2", "0b": "3", "0c": "4", "0d": "5", "0e": "6", "0f": "7",
  "10": "(", "11": ")", "12": "*", "13": "+", "14": ",", "15": "-", "16": ".", "17": "/", "19": "!", "1b": "#", "1c": "$", "1d": "%", "1e": "&",
  "40": "x", "41": "y", "42": "z", "46": "~", "48": "p", "49": "q", "4a": "r", "4b": "s", "4c": "t", "4d": "u", "4e": "v", "4f": "w",
  "50": "h", "51": "i", "52": "j", "53": "k", "54": "l", "55": "m", "56": "n", "57": "o", "59": "a", "5a": "b", "5b": "c", "5c": "d", "5d": "e", "5e": "f", "5f": "g",
  "60": "X", "61": "Y", "62": "Z", "63": "[", "65": "]", "67": "_", "68": "P", "69": "Q", "6a": "R", "6b": "S", "6c": "T", "6d": "U", "6e": "V", "6f": "W",
  "70": "H", "71": "I", "72": "J", "73": "K", "74": "L", "75": "M", "76": "N", "77": "O", "78": "@", "79": "A", "7a": "B", "7b": "C", "7c": "D", "7d": "E", "7e": "F", "7f": "G"
};

function decodeCustomHex(str: string): string {
  let res = "";
  for (let i = 0; i < str.length; i += 2) {
    const chunk = str.substring(i, i + 2).toLowerCase();
    if (customHexMap[chunk]) res += customHexMap[chunk];
    else res += String.fromCharCode(parseInt(chunk, 16));
  }
  return res.replace(/\/clock/g, "/clock.json");
}

// YouTube auto-tutorials: resolves the channel ID from the @handle (or uses
// YOUTUBE_CHANNEL_ID / ?channel=UC... when set in admin settings / env),
// then reads the public RSS feed. If YOUTUBE_API_KEY is set, the Data API
// is used instead. No key is required for RSS.
export const revalidate = 3600;
const HANDLE = "@iamrafsanrafi";
const CHANNEL_URL = "https://www.youtube.com/@iamrafsanrafi";

async function resolveChannelId(input) {
  if (!input) return null;
  const direct = String(input).match(/UC[\w-]{22}/);
  if (direct) return direct[0];
  const handle = String(input).match(/@[\w.-]+/)?.[0] || HANDLE;
  const res = await fetch("https://www.youtube.com/" + handle, {
    headers: { "user-agent": "Mozilla/5.0", "accept-language": "en" },
    next: { revalidate: 86400 },
  });
  if (!res.ok) return null;
  const html = await res.text();
  return (
    html.match(/"externalId":"(UC[\w-]{22})"/)?.[1] ||
    html.match(/"channelId":"(UC[\w-]{22})"/)?.[1] ||
    html.match(/channel_id=(UC[\w-]{22})/)?.[1] ||
    null
  );
}
const decode = (t = "") =>
  t.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
   .replace(/&quot;/g, '"').replace(/&#39;/g, "'");

async function fromRss(channelId) {
  const res = await fetch(
    "https://www.youtube.com/feeds/videos.xml?channel_id=" + channelId,
    { next: { revalidate: 3600 } }
  );
  if (!res.ok) return [];
  const xml = await res.text();
  return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].slice(0, 9).map((m) => {
    const e = m[1];
    const id = e.match(/<yt:videoId>([\w-]+)<\/yt:videoId>/)?.[1] || "";
    return {
      id,
      title: decode(e.match(/<title>([\s\S]*?)<\/title>/)?.[1] || "Untitled"),
      url: "https://www.youtube.com/watch?v=" + id,
      thumbnail: id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : "",
      published: e.match(/<published>([^<]+)<\/published>/)?.[1] || "",
    };
  }).filter((v) => v.id);
}
async function fromApi(channelId, key) {
  const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&channelId=${channelId}&order=date&type=video&maxResults=9&key=${key}`;
  const res = await fetch(url, { next: { revalidate: 3600 } });
  if (!res.ok) return [];
  const j = await res.json();
  return (j.items || []).map((i) => ({
    id: i.id.videoId,
    title: i.snippet.title,
    url: "https://www.youtube.com/watch?v=" + i.id.videoId,
    thumbnail: i.snippet.thumbnails?.high?.url || "",
    published: i.snippet.publishedAt || "",
  })).filter((v) => v.id);
}
export async function GET(req) {
  const param = new URL(req.url).searchParams.get("channel") || "";
  const configured = param || process.env.YOUTUBE_CHANNEL_ID || process.env.YOUTUBE_CHANNEL_URL || CHANNEL_URL;
  try {
    const channelId = await resolveChannelId(configured);
    if (!channelId)
      return Response.json({ configured: true, channelUrl: CHANNEL_URL, videos: [], source: "unresolved", note: "Could not resolve channel ID yet; set YOUTUBE_CHANNEL_ID in env or admin settings." });
    const key = process.env.YOUTUBE_API_KEY;
    const videos = key ? await fromApi(channelId, key) : await fromRss(channelId);
    return Response.json({ configured: true, channelUrl: CHANNEL_URL, channelId, videos, source: key ? "api" : "rss" });
  } catch {
    return Response.json({ configured: true, channelUrl: CHANNEL_URL, videos: [], source: "error" });
  }
}

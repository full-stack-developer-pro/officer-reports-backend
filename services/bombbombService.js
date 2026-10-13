const axios = require("axios");

const BOMBBOMB_API_URL = "https://api.bombbomb.com/v2";
const BOMBBOMB_RPC_URL = "https://app.bombbomb.com/app/api/api.php";

function getApiKey() {
  const key = process.env.BOMBBOMB_API_TOKEN;
  if (!key || typeof key !== "string" || !key.trim()) {
    const error = new Error("BombBomb API token is not configured. Set BOMBBOMB_API_TOKEN in .env.");
    error.statusCode = 503;
    throw error;
  }
  return key.trim();
}

function requestBombBomb(request) {
  return request().catch((error) => {
    const status = error.response && error.response.status;
    const message = status
      ? `BombBomb API request failed with status ${status}.`
      : "BombBomb API request failed.";
    const apiError = new Error(message);
    apiError.statusCode = status === 401 ? 401 : 502;
    throw apiError;
  });
}

function createApiClient() {
  const apiKey = getApiKey();
  return axios.create({
    baseURL: BOMBBOMB_API_URL,
    params: {
      api_key: apiKey,
    },
    headers: {
      Accept: "application/json",
    },
    timeout: 15000,
  });
}

function unwrapVideo(payload) {
  return payload && (payload.video || payload.data || payload);
}

function getVideoList(payload) {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return null;

  const list = payload.videos || payload.data || payload.items || payload.results;
  return Array.isArray(list) ? list : null;
}

function unexpectedResponseError() {
  const error = new Error("BombBomb returned an unexpected response.");
  error.statusCode = 502;
  return error;
}

/**
 * Retrieve videos from BombBomb account.
 * Supports search term and 1-indexed pagination.
 */
async function getVideos({ searchTerm, pageNumber = 1 }) {
  const client = createApiClient();
  const zeroIndexedPage = Math.max(0, parseInt(pageNumber, 10) - 1);
  const params = {
    pageNumber: zeroIndexedPage,
    pageSize: 50,
    detailed: true,
  };
  if (searchTerm && typeof searchTerm === "string" && searchTerm.trim()) {
    params.searchTerm = searchTerm.trim();
  }

  const response = await requestBombBomb(() => client.get("/videos", { params }));
  const videos = getVideoList(response.data);

  if (!videos || videos.some((video) => !video || typeof video !== "object" || !video.id)) {
    throw unexpectedResponseError();
  }

  return videos.map((video) => ({
    id: video.id,
    name: video.name,
    description: video.description || "",
    status: video.status,
    thumbnailUrl: video.thumbUrl || video.thumbnailUrl || video.thumb_url || video.trueThumbnailUrl || video.true_thumbnail_url,
    videoUrl: video.shortUrl || video.short_url || video.vidUrl || (Array.isArray(video.videoUrls) ? video.videoUrls[0] : null),
    uploadDate: video.created || video.upload_date || video.uploadDate || video.createdFormatted,
  }));
}

/**
 * Retrieve single video metadata by video ID.
 */
async function getVideo(videoId) {
  const client = createApiClient();
  const response = await requestBombBomb(() => client.get(`/videos/${encodeURIComponent(videoId)}`, {
    params: { detailed: true },
  }));
  const video = unwrapVideo(response.data);

  if (!video || typeof video !== "object" || !video.id) {
    throw unexpectedResponseError();
  }

  return {
    id: video.id,
    name: video.name,
    thumbnailUrl: video.thumbUrl || video.thumbnailUrl || video.thumb_url || video.trueThumbnailUrl || video.true_thumbnail_url,
    videoUrl: video.shortUrl || video.short_url || video.vidUrl || (Array.isArray(video.videoUrls) ? video.videoUrls[0] : (video.video_urls?.HLS || null)),
  };
}

/**
 * Retrieve email templates from BombBomb.
 * - type='emails' (default): returns custom email campaigns / templates saved in the account.
 * - type='quicksend': returns quick-send templates with HTML markup.
 * - Supports optional case-insensitive search filtering.
 */
async function getEmailTemplates({ search, type } = {}) {
  const apiKey = getApiKey();
  const method = type === "quicksend" ? "GetQuickSendTemplates" : "GetEmails";
  const params = new URLSearchParams({
    method,
    api_key: apiKey,
  });

  const response = await requestBombBomb(() => axios.post(BOMBBOMB_RPC_URL, params.toString(), {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    timeout: 15000,
  }));

  const items = Array.isArray(response.data?.info) ? response.data.info : [];

  let formatted = items.map((item) => {
    if (type === "quicksend") {
      return {
        id: item.id,
        title: item.title,
        html: item.html,
        thumbnailUrl: item.thumb_url,
        isDefault: Boolean(item.isDefaultTemplate),
      };
    }
    return {
      id: item.id,
      name: item.name,
      subject: item.subject,
      description: item.description || "",
      thumbnailUrl: item.thumbUrl,
      videoUrl: item.shortUrl,
      createdAt: item.created,
    };
  });

  if (search && typeof search === "string" && search.trim()) {
    const q = search.trim().toLowerCase();
    formatted = formatted.filter((item) => {
      const matchName = item.name && item.name.toLowerCase().includes(q);
      const matchSubject = item.subject && item.subject.toLowerCase().includes(q);
      const matchTitle = item.title && item.title.toLowerCase().includes(q);
      return matchName || matchSubject || matchTitle;
    });
  }

  return formatted;
}

/**
 * Retrieve a single email template by ID.
 * Searches account email campaigns first, then quicksend templates.
 */
async function getEmailTemplateById(templateId, { type } = {}) {
  if (!templateId || typeof templateId !== "string" || !templateId.trim()) {
    return null;
  }
  const id = templateId.trim();

  if (type === "quicksend") {
    const quickTemplates = await getEmailTemplates({ type: "quicksend" });
    return quickTemplates.find((t) => t.id === id) || null;
  }

  const emailTemplates = await getEmailTemplates({ type: "emails" });
  const found = emailTemplates.find((t) => t.id === id);
  if (found) return found;

  const quickTemplates = await getEmailTemplates({ type: "quicksend" });
  return quickTemplates.find((t) => t.id === id) || null;
}

module.exports = {
  getVideos,
  getVideo,
  getEmailTemplates,
  getEmailTemplateById,
};

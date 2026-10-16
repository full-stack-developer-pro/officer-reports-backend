const axios = require("axios");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const BombBombOAuthToken = require("../models/bombbombOAuthTokenModel");

const BOMBBOMB_API_URL = "https://api.bombbomb.com/v2";
const BOMBBOMB_RPC_URL = "https://app.bombbomb.com/app/api/api.php";
const BOMBBOMB_OAUTH_URL = "https://app.bombbomb.com/auth/authorize";
const BOMBBOMB_ACCESS_TOKEN_URL = "https://app.bombbomb.com/auth/access_token";
const BOMBBOMB_TOKEN_KEY = "primary";
let refreshInProgress;

function getApiKey() {
  const key = process.env.BOMBBOMB_API_TOKEN;
  if (!key || typeof key !== "string" || !key.trim()) {
    const error = new Error("BombBomb API token is not configured. Set BOMBBOMB_API_TOKEN in .env.");
    error.statusCode = 503;
    throw error;
  }
  return key.trim();
}

function getOAuthConfig() {
  const clientId = process.env.BOMBBOMB_OAUTH_CLIENT_ID;
  const clientSecret = process.env.BOMBBOMB_OAUTH_CLIENT_SECRET;
  const redirectUri = process.env.BOMBBOMB_OAUTH_REDIRECT_URI;
  if (!clientId || !clientSecret || !redirectUri) {
    const error = new Error("BombBomb OAuth client configuration is incomplete. Set BOMBBOMB_OAUTH_CLIENT_ID, BOMBBOMB_OAUTH_CLIENT_SECRET, and BOMBBOMB_OAUTH_REDIRECT_URI.");
    error.statusCode = 503;
    throw error;
  }
  return { clientId, clientSecret, redirectUri };
}

function getTokenEncryptionKey() {
  const key = process.env.BOMBBOMB_TOKEN_ENCRYPTION_KEY;
  if (!key || !/^[\da-fA-F]{64}$/.test(key)) {
    const error = new Error("BOMBBOMB_TOKEN_ENCRYPTION_KEY must be a 32-byte key encoded as 64 hexadecimal characters.");
    error.statusCode = 503;
    throw error;
  }
  return Buffer.from(key, "hex");
}

function encryptToken(value) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getTokenEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map((part) => part.toString("hex")).join(".");
}

function decryptToken(value) {
  const [ivHex, authTagHex, encryptedHex] = value.split(".");
  if (!ivHex || !authTagHex || !encryptedHex) {
    throw new Error("Stored BombBomb OAuth token is malformed.");
  }
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    getTokenEncryptionKey(),
    Buffer.from(ivHex, "hex")
  );
  decipher.setAuthTag(Buffer.from(authTagHex, "hex"));
  return Buffer.concat([
    decipher.update(Buffer.from(encryptedHex, "hex")),
    decipher.final(),
  ]).toString("utf8");
}

function getOAuthStateSecret() {
  const secret = process.env.BOMBBOMB_OAUTH_STATE_SECRET || process.env.JWT_SECRET;
  if (!secret) {
    const error = new Error("Set BOMBBOMB_OAUTH_STATE_SECRET or JWT_SECRET to protect the BombBomb OAuth callback.");
    error.statusCode = 503;
    throw error;
  }
  return secret;
}

function createBombBombOAuthAuthorizationUrl() {
  const { clientId, redirectUri } = getOAuthConfig();
  getTokenEncryptionKey();
  const state = jwt.sign(
    { provider: "bombbomb", purpose: "oauth-callback" },
    getOAuthStateSecret(),
    { expiresIn: "10m" }
  );
  const authorizationUrl = new URL(BOMBBOMB_OAUTH_URL);
  authorizationUrl.search = new URLSearchParams({
    client_id: clientId,
    scope: "email:manage",
    redirect_uri: redirectUri,
    response_type: "code",
    state,
  }).toString();
  return authorizationUrl.toString();
}

async function requestOAuthTokens(body) {
  try {
    const response = await axios.post(BOMBBOMB_ACCESS_TOKEN_URL, body, {
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      timeout: 15000,
    });
    return response.data;
  } catch (error) {
    const status = error.response && error.response.status;
    const oauthError = new Error(status
      ? `BombBomb OAuth token request failed with status ${status}.`
      : "BombBomb OAuth token request failed.");
    oauthError.statusCode = status === 400 || status === 401 ? 400 : 502;
    throw oauthError;
  }
}

async function saveOAuthTokens(tokens, previousRefreshToken) {
  if (
    !tokens ||
    typeof tokens.access_token !== "string" ||
    !tokens.access_token ||
    typeof tokens.expires_in !== "number" ||
    !Number.isFinite(tokens.expires_in) ||
    tokens.expires_in <= 0
  ) {
    const error = new Error("BombBomb returned an incomplete OAuth token response.");
    error.statusCode = 502;
    throw error;
  }
  const refreshToken = tokens.refresh_token || previousRefreshToken;
  if (!refreshToken) {
    const error = new Error("BombBomb did not return a refresh token.");
    error.statusCode = 502;
    throw error;
  }

  await BombBombOAuthToken.findOneAndUpdate(
    { key: BOMBBOMB_TOKEN_KEY },
    {
      $set: {
        encryptedAccessToken: encryptToken(tokens.access_token),
        encryptedRefreshToken: encryptToken(refreshToken),
        expiresAt: new Date(Date.now() + tokens.expires_in * 1000),
      },
    },
    { upsert: true, new: true, runValidators: true }
  );
}

async function completeBombBombOAuthCallback({ code, state }) {
  if (typeof code !== "string" || !code.trim() || typeof state !== "string" || !state.trim()) {
    const error = new Error("BombBomb OAuth callback requires both code and state.");
    error.statusCode = 400;
    throw error;
  }
  try {
    const statePayload = jwt.verify(state, getOAuthStateSecret());
    if (statePayload.provider !== "bombbomb" || statePayload.purpose !== "oauth-callback") {
      throw new Error("Invalid OAuth state.");
    }
  } catch (error) {
    const stateError = new Error("BombBomb OAuth state is invalid or expired. Start authorization again.");
    stateError.statusCode = 400;
    throw stateError;
  }

  const { clientId, clientSecret, redirectUri } = getOAuthConfig();
  const tokens = await requestOAuthTokens({
    grant_type: "authorization_code",
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: redirectUri,
    code: code.trim(),
  });
  await saveOAuthTokens(tokens);
}

async function refreshOAuthAccessToken(storedTokens) {
  const { clientId, clientSecret } = getOAuthConfig();
  const refreshToken = decryptToken(storedTokens.encryptedRefreshToken);
  const tokens = await requestOAuthTokens({
    grant_type: "refresh_token",
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
  });
  await saveOAuthTokens(tokens, refreshToken);
  return tokens.access_token;
}

async function getAccessToken() {
  const storedTokens = await BombBombOAuthToken.findOne({ key: BOMBBOMB_TOKEN_KEY }).lean();
  if (!storedTokens) {
    const error = new Error("BombBomb is not authorized. Start OAuth at GET /api/email/bombbomb/oauth/start.");
    error.statusCode = 503;
    throw error;
  }

  if (new Date(storedTokens.expiresAt).getTime() > Date.now() + 60000) {
    return decryptToken(storedTokens.encryptedAccessToken);
  }

  if (!refreshInProgress) {
    refreshInProgress = refreshOAuthAccessToken(storedTokens).finally(() => {
      refreshInProgress = null;
    });
  }
  return refreshInProgress;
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

async function createOAuthApiClient() {
  const accessToken = await getAccessToken();
  return axios.create({
    baseURL: BOMBBOMB_API_URL,
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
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
 * Retrieve paginated email history from BombBomb.
 * BombBomb returns up to 100 emails per page.
 */
async function getSentHistory({ pageNumber = "1", searchTerm, tagIds, copied, includeTags } = {}) {
  const client = await createOAuthApiClient();
  const params = { pageNumber };

  if (searchTerm) params.searchTerm = searchTerm;
  if (tagIds) params.tagIds = tagIds;
  if (copied !== undefined) params.copied = copied;
  if (includeTags !== undefined) params.includeTags = includeTags;

  const response = await requestBombBomb(() => client.get("/emails", { params }));
  const history = response.data;
  if (!history || !Array.isArray(history.items)) {
    throw unexpectedResponseError();
  }

  const items = history.items.slice();
  const workerCount = Math.min(5, items.length);
  let nextItemIndex = 0;

  await Promise.all(Array.from({ length: workerCount }, async () => {
    while (nextItemIndex < items.length) {
      const itemIndex = nextItemIndex;
      nextItemIndex += 1;
      const email = items[itemIndex];
      if (!email || typeof email.id !== "string" || !email.id) {
        continue;
      }

      const trackingResponse = await requestBombBomb(() =>
        client.get(`/emails/${encodeURIComponent(email.id)}/tracking`)
      );
      items[itemIndex] = {
        ...email,
        tracking: trackingResponse.data,
      };
    }
  }));

  return {
    ...history,
    items,
  };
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
        name: item.title,
        html: item.html,
        thumbnailUrl: item.thumb_url,
        isDefault: Boolean(item.isDefaultTemplate),
      };
    }
    return {
      id: item.id,
      name: item.name,
      title: item.name,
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
 * Retrieve email details including HTML from BombBomb by emailId.
 */
async function getEmailDetail(emailId) {
  const apiKey = getApiKey();
  const params = new URLSearchParams({
    method: "GetEmailDetail",
    api_key: apiKey,
    emailId,
  });

  const response = await requestBombBomb(() => axios.post(BOMBBOMB_RPC_URL, params.toString(), {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      timeout: 15000,
    }));

  if (
    response.data &&
    typeof response.data === "object" &&
    response.data.status === "success" &&
    response.data.info &&
    typeof response.data.info === "object"
  ) {
    const info = response.data.info;
    let html = null;
    if (info.previewHtmlBase64 && typeof info.previewHtmlBase64 === "string") {
      try {
        html = Buffer.from(info.previewHtmlBase64, "base64").toString("utf8");
      } catch (_) {
        html = null;
      }
    }
    if (!html && typeof info.html === "string") {
      html = info.html;
    }

    return {
      id: info.id || emailId,
      name: info.name || "",
      title: info.name || "",
      subject: info.subject || "",
      html: html || null,
      fromEmail: info.fromEmail || null,
      fromName: info.fromName || null,
      preheader: info.preheader || null,
    };
  }
  return null;
}

async function getSentEmailById(emailId) {
  const detail = await getEmailDetail(emailId);
  if (!detail) return null;

  const client = await createOAuthApiClient();
  const trackingResponse = await requestBombBomb(() =>
    client.get(`/emails/${encodeURIComponent(emailId)}/tracking`)
  );

  return {
    ...detail,
    tracking: trackingResponse.data,
  };
}

/**
 * Retrieve single template markup from BombBomb via getTemplate RPC method.
 */
async function getDirectTemplate(templateId) {
  const apiKey = getApiKey();
  const params = new URLSearchParams({
    method: "getTemplate",
    api_key: apiKey,
    id: templateId,
  });

  try {
    const response = await axios.post(BOMBBOMB_RPC_URL, params.toString(), {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      timeout: 15000,
    });

    if (
      response.data &&
      typeof response.data === "object" &&
      response.data.status === "success" &&
      response.data.info
    ) {
      let data = response.data.info;
      if (typeof data === "string") {
        try {
          data = JSON.parse(data);
        } catch (_) {
          return null;
        }
      }
      if (data && typeof data === "object" && data.id && data.html) {
        return {
          id: data.id,
          title: data.title || "",
          name: data.title || "",
          html: data.html,
          thumbnailUrl: data.thumb_url || null,
          isDefault: Boolean(data.isDefault || data.isDefaultTemplate),
        };
      }
    }
    return null;
  } catch (error) {
    if (error.response && error.response.status === 401) {
      const authError = new Error("BombBomb API request failed with status 401.");
      authError.statusCode = 401;
      throw authError;
    }
    return null;
  }
}

/**
 * Retrieve a single email template by ID.
 * Searches account email campaigns (with HTML from GetEmailDetail), then quicksend/custom templates.
 */
async function getEmailTemplateById(templateId, { type } = {}) {
  if (!templateId || typeof templateId !== "string" || !templateId.trim()) {
    return null;
  }
  const id = templateId.trim();

  if (type === "quicksend") {
    const quickTemplates = await getEmailTemplates({ type: "quicksend" });
    const quickFound = quickTemplates.find((t) => t.id === id);
    if (quickFound) {
      return {
        ...quickFound,
        name: quickFound.name || quickFound.title,
      };
    }
    return await getDirectTemplate(id);
  }

  if (type === "emails") {
    const emailTemplates = await getEmailTemplates({ type: "emails" });
    const found = emailTemplates.find((t) => t.id === id);
    const detail = await getEmailDetail(id);

    if (found || detail) {
      return {
        id: found?.id || detail?.id || id,
        name: found?.name || detail?.name || "",
        title: found?.name || detail?.name || "",
        subject: found?.subject || detail?.subject || "",
        description: found?.description || "",
        html: detail?.html || null,
        thumbnailUrl: found?.thumbnailUrl || null,
        videoUrl: found?.videoUrl || null,
        createdAt: found?.createdAt || null,
        fromEmail: detail?.fromEmail || null,
        fromName: detail?.fromName || null,
        preheader: detail?.preheader || null,
      };
    }
    return null;
  }

  // If type is not specified: check account emails first
  const emailTemplates = await getEmailTemplates({ type: "emails" });
  const found = emailTemplates.find((t) => t.id === id);
  if (found) {
    const detail = await getEmailDetail(id);
    return {
      id: found.id,
      name: found.name,
      title: found.name,
      subject: found.subject,
      description: found.description || "",
      html: detail?.html || null,
      thumbnailUrl: found.thumbnailUrl,
      videoUrl: found.videoUrl,
      createdAt: found.createdAt,
      fromEmail: detail?.fromEmail || null,
      fromName: detail?.fromName || null,
      preheader: detail?.preheader || null,
    };
  }

  // If not found in the emails list, try fetching email details directly
  const directDetail = await getEmailDetail(id);
  if (directDetail && directDetail.html) {
    return {
      id: directDetail.id,
      name: directDetail.name,
      title: directDetail.name,
      subject: directDetail.subject,
      description: "",
      html: directDetail.html,
      thumbnailUrl: null,
      videoUrl: null,
      createdAt: null,
      fromEmail: directDetail.fromEmail,
      fromName: directDetail.fromName,
      preheader: directDetail.preheader,
    };
  }

  // Check quicksend templates
  const quickTemplates = await getEmailTemplates({ type: "quicksend" });
  const quickFound = quickTemplates.find((t) => t.id === id);
  if (quickFound) {
    return {
      ...quickFound,
      name: quickFound.name || quickFound.title,
    };
  }

  // Fallback to direct template by ID
  return await getDirectTemplate(id);
}

module.exports = {
  getVideos,
  getSentHistory,
  getSentEmailById,
  createBombBombOAuthAuthorizationUrl,
  completeBombBombOAuthCallback,
  getVideo,
  getEmailTemplates,
  getEmailTemplateById,
};

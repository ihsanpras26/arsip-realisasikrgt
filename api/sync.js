const TABLE_NAME = "anggarankuy_store";

const ALLOWED_KEYS = new Set([
  "arsip_belanja_tidar",
  "anggarankuy_angkas_db",
  "anggarankuy_angkas_seed_2027_v1",
  "custom_pagu_map_tidar",
  "anggarankuy_kategori_pagu_2027_v1",
  "anggarankuy_kategori_custom_tidar",
  "anggarankuy_penyedia_custom_tidar",
  "anggarankuy_pad_db",
  "anggarankuy_pad_target",
  "anggarankuy_pad_target_masuk",
  "anggarankuy_pad_target_parkir",
  "anggarankuy_rekap_kunjungan",
  "anggarankuy_stok_auto_cair_v1",
  "anggarankuy_stok_auto_cair_v3",
  "anggarankuy_users_db",
  "anggarankuy_users_v2",
  "anggarankuy_users_nip_2027_v1",
  "anggarankuy_users_nip_xlsx_v1",
  "anggarankuy_super_admin_v1",
  "anggarankuy_admin_password",
  "anggarankuy_akun_tunggal_v1"
]);

function getSupabaseConfig() {
  const url = String(process.env.SUPABASE_URL || "").trim().replace(/\/+$/, "");
  const candidates = [];

  const secretKey = String(process.env.SUPABASE_SECRET_KEY || "").trim();
  const anonKey = String(process.env.SUPABASE_ANON_KEY || "").trim();
  const publishableKey = String(process.env.SUPABASE_PUBLISHABLE_KEY || "").trim();

  if (secretKey) {
    candidates.push({
      name: "secret",
      headers: secretKey.startsWith("sb_secret_")
        ? { apikey: secretKey }
        : { apikey: secretKey, Authorization: `Bearer ${secretKey}` }
    });
  }
  if (anonKey) {
    candidates.push({
      name: "anon",
      headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` }
    });
  }
  if (publishableKey) {
    candidates.push({
      name: "publishable",
      headers: { apikey: publishableKey }
    });
  }

  return { url, candidates };
}

async function supabaseRequest(path, options = {}) {
  const { url, candidates } = getSupabaseConfig();
  if (!url || candidates.length === 0) {
    return {
      configured: false,
      status: 500,
      text: "SUPABASE_URL atau API key belum diatur di Environment Variables Vercel."
    };
  }

  let lastResult = null;
  for (const candidate of candidates) {
    const headers = {
      ...candidate.headers,
      ...(options.headers || {})
    };
    const response = await fetch(`${url}/rest/v1/${path}`, {
      method: options.method || "GET",
      headers,
      body: options.body
    });
    const text = await response.text();
    lastResult = {
      configured: true,
      keyMode: candidate.name,
      ok: response.ok,
      status: response.status,
      text
    };

    if (response.status !== 401) {
      return lastResult;
    }
  }

  return lastResult;
}

function isTableMissing(result) {
  if (!result) return false;
  const body = String(result.text || "");
  return (
    result.status === 404 ||
    body.includes("PGRST205") ||
    body.includes("42P01") ||
    body.includes(`public.${TABLE_NAME}`)
  );
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string" && req.body.trim()) {
    return JSON.parse(req.body);
  }
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  return raw ? JSON.parse(raw) : {};
}

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.end(JSON.stringify(payload));
}

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }

  const { url, candidates } = getSupabaseConfig();
  if (!url || candidates.length === 0) {
    return sendJson(res, 200, {
      ok: false,
      configured: false,
      tableReady: false,
      code: "NOT_CONFIGURED",
      message: "Environment Variables Supabase belum terkonfigurasi di Vercel."
    });
  }

  try {
    if (req.method === "GET") {
      const result = await supabaseRequest(
        `${TABLE_NAME}?select=key,value,updated_at,updated_by&order=updated_at.desc`
      );

      if (isTableMissing(result)) {
        return sendJson(res, 200, {
          ok: false,
          configured: true,
          tableReady: false,
          keyMode: result.keyMode,
          code: "TABLE_MISSING",
          message:
            "Supabase sudah terhubung, tetapi tabel public.anggarankuy_store belum dibuat. Jalankan file supabase/schema.sql di SQL Editor Supabase."
        });
      }

      if (!result.ok) {
        return sendJson(res, 502, {
          ok: false,
          configured: true,
          tableReady: false,
          status: result.status,
          message: `Gagal membaca data Supabase (${result.status}).`,
          detail: result.text.slice(0, 300)
        });
      }

      const rows = result.text ? JSON.parse(result.text) : [];
      const data = {};
      let latestUpdatedAt = null;

      for (const row of rows) {
        if (row && ALLOWED_KEYS.has(row.key) && typeof row.value === "string") {
          data[row.key] = row.value;
          if (!latestUpdatedAt && row.updated_at) {
            latestUpdatedAt = row.updated_at;
          }
        }
      }

      return sendJson(res, 200, {
        ok: true,
        configured: true,
        tableReady: true,
        keyMode: result.keyMode,
        count: Object.keys(data).length,
        updatedAt: latestUpdatedAt,
        data
      });
    }

    if (req.method === "POST") {
      let body;
      try {
        body = await readJsonBody(req);
      } catch (err) {
        return sendJson(res, 400, { ok: false, message: "Format JSON tidak valid." });
      }

      const updatedBy = String(body.updatedBy || "system").slice(0, 120);
      const nowIso = new Date().toISOString();
      const normalized = [];

      if (Array.isArray(body.items)) {
        for (const item of body.items) {
          if (item && ALLOWED_KEYS.has(item.key) && typeof item.value === "string") {
            normalized.push({
              key: item.key,
              value: item.value,
              updated_at: nowIso,
              updated_by: updatedBy
            });
          }
        }
      } else if (body.data && typeof body.data === "object") {
        for (const [key, value] of Object.entries(body.data)) {
          if (ALLOWED_KEYS.has(key) && typeof value === "string") {
            normalized.push({
              key,
              value,
              updated_at: nowIso,
              updated_by: updatedBy
            });
          }
        }
      }

      if (normalized.length === 0) {
        return sendJson(res, 200, { ok: true, saved: 0, updatedAt: nowIso });
      }

      const result = await supabaseRequest(`${TABLE_NAME}?on_conflict=key`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates,return=minimal"
        },
        body: JSON.stringify(normalized)
      });

      if (isTableMissing(result)) {
        return sendJson(res, 200, {
          ok: false,
          configured: true,
          tableReady: false,
          code: "TABLE_MISSING",
          message:
            "Tabel public.anggarankuy_store belum dibuat di Supabase. Jalankan supabase/schema.sql."
        });
      }

      if (!result.ok) {
        return sendJson(res, 502, {
          ok: false,
          status: result.status,
          message: `Gagal menyimpan data ke Supabase (${result.status}).`,
          detail: result.text.slice(0, 300)
        });
      }

      return sendJson(res, 200, {
        ok: true,
        tableReady: true,
        keyMode: result.keyMode,
        saved: normalized.length,
        updatedAt: nowIso
      });
    }

    if (req.method === "DELETE") {
      let body;
      try {
        body = await readJsonBody(req);
      } catch (err) {
        return sendJson(res, 400, { ok: false, message: "Format JSON tidak valid." });
      }

      const keys = Array.isArray(body.keys)
        ? body.keys.filter((k) => typeof k === "string" && ALLOWED_KEYS.has(k))
        : [];

      if (keys.length === 0) {
        return sendJson(res, 200, { ok: true, deleted: 0 });
      }

      const encodedList = keys.map((k) => encodeURIComponent(k)).join(",");
      const result = await supabaseRequest(`${TABLE_NAME}?key=in.(${encodedList})`, {
        method: "DELETE"
      });

      if (isTableMissing(result)) {
        return sendJson(res, 200, {
          ok: false,
          configured: true,
          tableReady: false,
          code: "TABLE_MISSING",
          message: "Tabel public.anggarankuy_store belum dibuat di Supabase."
        });
      }

      if (!result.ok) {
        return sendJson(res, 502, {
          ok: false,
          status: result.status,
          message: `Gagal menghapus key di Supabase (${result.status}).`,
          detail: result.text.slice(0, 300)
        });
      }

      return sendJson(res, 200, { ok: true, deleted: keys.length });
    }

    return sendJson(res, 405, { ok: false, message: "Method not allowed." });
  } catch (err) {
    return sendJson(res, 500, {
      ok: false,
      message: "Kesalahan server saat menghubungi Supabase.",
      detail: String(err && err.message ? err.message : err)
    });
  }
};

// Proxy giá cổ phiếu Việt Nam cho Cloudflare Workers (ES Module, không cần thư viện).
// Gọi thử: https://stock-proxy-fintech.tuanhunga1k49.workers.dev/?symbol=HPG

const TIMEOUT_MS = 6000;        // thời gian chờ tối đa cho MỖI nguồn
const CACHE_SECONDS = 60;       // cache kết quả thành công
const MAX_AGE_DAYS = 30;        // giá cũ hơn mức này thì coi như không có giá

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

const UPSTREAM_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36',
  'Accept': 'application/json, text/plain, */*',
  'Accept-Language': 'vi-VN,vi;q=0.9,en;q=0.8',
};

// Cache trong bộ nhớ isolate (đủ dùng cho proxy cá nhân trên *.workers.dev)
const memoryCache = new Map();

/* ---------- Hàm tiện ích ---------- */

function json(body, status = 200, cacheControl = 'no-store') {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cacheControl,
    },
  });
}

// Đổi "nghìn đồng" sang "đồng" (27.5 -> 27500). Cả 3 nguồn bên dưới đều trả nghìn đồng.
function thousandToVnd(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 1000) : null;
}

// Đổi Unix time (giây) sang ngày YYYY-MM-DD theo giờ Việt Nam (UTC+7)
function vnDate(unixSeconds) {
  return new Date((unixSeconds + 7 * 3600) * 1000).toISOString().slice(0, 10);
}

// Gọi API nguồn, tự hủy sau TIMEOUT_MS (tính cả thời gian đọc JSON)
async function fetchJson(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { headers: UPSTREAM_HEADERS, signal: controller.signal });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
  } catch (err) {
    if (controller.signal.aborted) throw new Error('TIMEOUT');
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/* ---------- Các nguồn giá ----------
   Mỗi hàm trả { price, date, source }, hoặc null nếu không có giá. */

// Nguồn 1: DNSE/Entrade, dùng nến 15 phút (nhẹ hơn nhiều so với nến 1 phút)
async function fromDnse(symbol) {
  const to = Math.floor(Date.now() / 1000);
  const from = to - 12 * 86400;   // lùi 12 ngày để qua được cuối tuần và nghỉ lễ
  const data = await fetchJson(
    'https://services.entrade.com.vn/chart-api/v2/ohlcs/stock' +
    `?from=${from}&to=${to}&symbol=${symbol}&resolution=15`
  );
  const last = (data?.t?.length ?? 0) - 1;
  if (last < 0) return null;
  const price = thousandToVnd(data.c?.[last]);
  return price ? { price, date: vnDate(Number(data.t[last])), source: 'dnse' } : null;
}

// Nguồn 2: VNDIRECT (giá đóng cửa theo ngày, sắp xếp giảm dần lấy ngày mới nhất)
async function fromVndirect(symbol) {
  const data = await fetchJson(
    'https://api-finfo.vndirect.com.vn/v4/stock_prices' +
    `?sort=date:desc&q=code:${symbol}&size=1&page=1`
  );
  const row = data?.data?.[0];
  const price = thousandToVnd(row?.close);
  return price && row?.date ? { price, date: row.date.slice(0, 10), source: 'vndirect' } : null;
}

// Nguồn 3: bảng giá VPS (không trả ngày giao dịch nên date = null)
async function fromVps(symbol) {
  const data = await fetchJson(
    `https://bgapidatafeed.vps.com.vn/getliststockdata/${symbol}`
  );
  const row = Array.isArray(data)
    ? data.find((x) => x?.sym?.toUpperCase() === symbol)
    : null;
  if (!row) return null;
  const matched = thousandToVnd(row.lastPrice);
  if (matched) return { price: matched, date: null, source: 'vps' };
  const reference = thousandToVnd(row.r);   // chưa khớp lệnh -> giá tham chiếu
  return reference ? { price: reference, date: null, source: 'vps_reference' } : null;
}

// Thứ tự ưu tiên
const SOURCES = [
  ['dnse', fromDnse],
  ['vndirect', fromVndirect],
  ['vps', fromVps],
];

/* ---------- Lần lượt thử từng nguồn ---------- */

async function getPrice(symbol) {
  const failures = [];
  for (const [name, load] of SOURCES) {
    try {
      const result = await load(symbol);
      const ts = result?.date ? Date.parse(result.date) : NaN;
      const tooOld = Number.isFinite(ts) && Date.now() - ts > MAX_AGE_DAYS * 86400 * 1000;
      if (result && !tooOld) return { result };
      failures.push({ name, reason: tooOld ? 'STALE_DATA' : 'NO_DATA' });
    } catch (err) {
      failures.push({ name, reason: err.message || 'ERROR' });
    }
    const f = failures[failures.length - 1];
    console.warn(`[${symbol}] ${f.name}: ${f.reason}`);
  }
  return { failures };
}

/* ---------- Xử lý request ---------- */

export default {
  async fetch(request, env, ctx) {
    // Trình duyệt hỏi trước (preflight CORS)
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    if (request.method !== 'GET') {
      return json({ error: 'METHOD_NOT_ALLOWED', detail: 'Chỉ hỗ trợ GET' }, 405);
    }

    try {
      const raw = new URL(request.url).searchParams.get('symbol');
      const symbol = (raw || '').trim().toUpperCase();

      if (!symbol) {
        return json({ error: 'MISSING_SYMBOL', detail: 'Thiếu tham số ?symbol=' }, 400);
      }
      if (!/^[A-Z0-9]{2,10}$/.test(symbol)) {
        return json({ error: 'INVALID_SYMBOL', detail: 'Mã gồm 2-10 chữ cái hoặc số' }, 400);
      }

      const browserCache = `public, max-age=${CACHE_SECONDS}`;
      const cached = memoryCache.get(symbol);
      if (cached && cached.expires > Date.now()) {
        return json(cached.body, 200, browserCache);
      }

      const { result, failures } = await getPrice(symbol);

      if (result) {
        const body = { symbol, ...result };
        if (memoryCache.size >= 500) memoryCache.clear();
        memoryCache.set(symbol, { body, expires: Date.now() + CACHE_SECONDS * 1000 });
        return json(body, 200, browserCache);
      }

      // Chỉ báo 404 khi TẤT CẢ nguồn đều không có dữ liệu (tránh báo oan khi nguồn lỗi/chặn IP)
      const detail = failures.map((f) => `${f.name}: ${f.reason}`).join('; ');
      if (failures.every((f) => f.reason === 'NO_DATA' || f.reason === 'STALE_DATA')) {
        return json({ error: 'SYMBOL_NOT_FOUND', detail }, 404);
      }
      if (failures.every((f) => f.reason === 'TIMEOUT')) {
        return json({ error: 'UPSTREAM_TIMEOUT', detail }, 504);
      }
      return json({ error: 'UPSTREAM_ERROR', detail }, 502);
    } catch (err) {
      return json({ error: 'INTERNAL_ERROR', detail: String(err.message || err) }, 500);
    }
  },
};

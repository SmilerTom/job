import { createServer } from "node:http";
import { createReadStream, existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const root = process.cwd();
const remoteSite = "https://mars-coder.cn";
const remoteApi = "https://api.mars-coder.cn";
const port = Number(process.env.PORT || 4174);
const host = process.env.HOST || "127.0.0.1";
const mime = new Map([[".html", "text/html; charset=utf-8"], [".js", "text/javascript; charset=utf-8"], [".css", "text/css; charset=utf-8"], [".json", "application/json; charset=utf-8"], [".svg", "image/svg+xml"], [".png", "image/png"], [".jpg", "image/jpeg"], [".jpeg", "image/jpeg"], [".webp", "image/webp"], [".gif", "image/gif"], [".mp3", "audio/mpeg"], [".ico", "image/x-icon"]]);
const liveCache = new Map();
const liveCacheMs = 2 * 60 * 1000;
const keywordAliases = new Map([["销售", "sales"], ["运营", "operations"], ["客服", "customer support"], ["市场", "marketing"], ["人事", "hr"], ["人力资源", "hr"], ["财务", "finance"], ["会计", "accounting"], ["物流", "logistics"], ["供应链", "supply chain"], ["教育", "education"], ["医疗", "healthcare"], ["护理", "nursing"], ["工程师", "engineer"], ["开发", "developer"], ["设计", "design"], ["产品", "product"], ["经理", "manager"], ["远程", "remote"], ["实习", "internship"]]);

function safePath(urlPath) {
  const decoded = decodeURIComponent(urlPath.split("?")[0]);
  const clean = normalize(decoded).replace(/^(\.\.[/\\])+/, "");
  return join(root, clean === "/" ? "index.html" : clean.replace(/^[/\\]/, ""));
}

function sendJson(res, status, payload) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(JSON.stringify(payload));
}

function decodeEntities(value) {
  const entities = { amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: " " };
  return String(value ?? "").replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code))).replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16))).replace(/&([a-z]+);/gi, (match, name) => entities[name] || match);
}

function stripHtml(value) {
  return decodeEntities(String(value ?? "").replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<li[^>]*>/gi, ". ").replace(/<\/(p|h1|h2|h3|h4|h5|h6|div|br)>/gi, ". ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").replace(/(\.\s*){2,}/g, ". ").trim();
}

function compact(value, fallback = "来源未公开") {
  const text = stripHtml(value);
  return text || fallback;
}

function truncate(value, length = 180) {
  const text = compact(value, "");
  return text.length > length ? `${text.slice(0, length).trim()}...` : text;
}

function sentenceList(value) {
  return compact(value, "").match(/[^.!?。！？]+[.!?。！？]?/g)?.map(item => item.trim()).filter(item => item.length > 18) || [];
}

function stableId(...parts) {
  const source = parts.join("-").toLowerCase();
  const slug = source.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 72);
  let hash = 0;
  for (let index = 0; index < source.length; index += 1) hash = (hash * 31 + source.charCodeAt(index)) >>> 0;
  return `${slug || "job"}-${hash.toString(36)}`;
}

function unique(values) {
  return [...new Set(values.map(value => compact(value, "")).filter(Boolean))];
}

function parseDate(value) {
  if (!value) return null;
  if (typeof value === "number") return new Date(value < 100000000000 ? value * 1000 : value);
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function postedLabel(value) {
  const date = parseDate(value);
  if (!date) return "发布时间未公开";
  const days = Math.floor((Date.now() - date.getTime()) / 86400000);
  if (days <= 0) return "今天";
  if (days === 1) return "1天前";
  if (days < 30) return `${days}天前`;
  return date.toISOString().slice(0, 10);
}

function formatUpdatedAt() {
  return new Intl.DateTimeFormat("zh-CN", { timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date()).replace(/\//g, "-");
}

function normalizeJobType(value) {
  const text = String(Array.isArray(value) ? value[0] : value || "").toLowerCase();
  if (text.includes("part")) return "兼职";
  if (text.includes("contract") || text.includes("freelance")) return "合同制";
  if (text.includes("intern")) return "实习";
  if (text.includes("temporary")) return "临时工";
  return "全职";
}

function inferSeniority(title, description = "") {
  const text = `${title} ${description}`.toLowerCase();
  if (/senior|lead|principal|staff|head|director|vp|manager/.test(text)) return "高级/管理经验";
  if (/junior|entry|graduate|intern|trainee/.test(text)) return "初级/应届经验";
  if (/mid|specialist|associate/.test(text)) return "相关岗位经验";
  return "经验未公开";
}

function normalizeLocation(value, remote = false) {
  const text = compact(value, "");
  if (remote && !text) return "远程";
  if (/worldwide|anywhere|remote/i.test(text)) return "远程";
  return text ? text.slice(0, 40) : remote ? "远程" : "地点未公开";
}

function expandedTerms(keyword) {
  const raw = compact(keyword, "").toLowerCase();
  if (!raw) return [];
  const terms = [raw];
  for (const [zh, en] of keywordAliases) if (raw.includes(zh) || raw.includes(en)) terms.push(en, ...en.split(/\s+/));
  return unique(terms).map(term => term.toLowerCase());
}

function sourceKeyword(keyword) {
  return expandedTerms(keyword).find(term => /[a-z0-9]/i.test(term)) || compact(keyword, "");
}

function matchesKeyword(job, keyword) {
  const terms = expandedTerms(keyword);
  if (!terms.length) return true;
  const text = [job.title, job.company, job.city, job.industry, job.type, job.remote, job.summary, job.detail, job.tags.join(" "), job.source].join(" ").toLowerCase();
  return terms.some(term => text.includes(term));
}

function matchesCity(job, city) {
  const text = compact(city, "").toLowerCase();
  if (!text) return true;
  const haystack = [job.city, job.remote].join(" ").toLowerCase();
  return haystack.includes(text);
}

async function fetchJson(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(url, { headers: { accept: "application/json", "user-agent": "Xingpin live recruitment aggregator (contact: cc377121930@gmail.com)" }, signal: controller.signal });
    if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}

function detailLists(description) {
  const sentences = sentenceList(description);
  const requirements = sentences.filter(item => /experience|skills?|required|requirements?|qualifications?|must|ability|knowledge|proficient|熟悉|经验|要求/i.test(item)).slice(0, 4);
  return { responsibilities: (sentences.length ? sentences.slice(0, 4) : ["原始职位未公开结构化职责，请查看来源链接。"]).map(item => truncate(item, 150)), requirements: (requirements.length ? requirements : sentences.slice(4, 8)).slice(0, 4).map(item => truncate(item, 150)) };
}

function normalizeRemotiveJob(job, index) {
  const description = stripHtml(job.description);
  const tags = unique([...(job.tags || []), job.category]).slice(0, 6);
  const lists = detailLists(description);
  return { id: stableId("remotive", job.id || job.url || index), source: "Remotive", sourceUrl: job.url, title: compact(job.title, "职位名称未公开"), company: compact(job.company_name, "公司未公开"), city: normalizeLocation(job.candidate_required_location, true), salary: compact(job.salary, "面议"), level: inferSeniority(job.title, description), type: normalizeJobType(job.job_type), remote: "远程", industry: compact(job.category, "行业未公开"), education: "学历未公开", seniority: inferSeniority(job.title, description), companyScale: "规模未公开", companyStage: "阶段未公开", responseRate: "来源未公开", headcount: "招聘人数未公开", deadline: "截止时间未公开", contact: "来源站点招聘页面", contactMethod: "查看原始职位链接", benefits: [], priority: "实时 · Remotive", match: Math.max(72, 96 - index), posted: postedLabel(job.publication_date), tags, summary: truncate(description || `${compact(job.company_name, "企业")} 正在招聘 ${compact(job.title, "职位")}`, 150), detail: truncate(description, 900), interviewFlow: ["原站投递", "招聘方筛选", "沟通确认"], safeTips: ["职位信息来自公开招聘接口，投递前请核对来源站点。", "平台不要求押金、培训费或异常转账。", "薪资、地点、用工方式以原始职位页面和企业确认为准。"], responsibilities: lists.responsibilities, requirements: lists.requirements };
}

function normalizeArbeitnowJob(job, index) {
  const description = stripHtml(job.description);
  const tags = unique([...(job.tags || []), ...(job.job_types || [])]).slice(0, 6);
  const lists = detailLists(description);
  return { id: stableId("arbeitnow", job.slug || job.url || index), source: "Arbeitnow", sourceUrl: job.url, title: compact(job.title, "职位名称未公开"), company: compact(job.company_name, "公司未公开"), city: normalizeLocation(job.location, Boolean(job.remote)), salary: "面议", level: inferSeniority(job.title, description), type: normalizeJobType(job.job_types), remote: job.remote ? "远程" : "现场/混合未公开", industry: tags[0] || "行业未公开", education: "学历未公开", seniority: inferSeniority(job.title, description), companyScale: "规模未公开", companyStage: "阶段未公开", responseRate: "来源未公开", headcount: "招聘人数未公开", deadline: "截止时间未公开", contact: "来源站点招聘页面", contactMethod: "查看原始职位链接", benefits: [], priority: "实时 · Arbeitnow", match: Math.max(70, 94 - index), posted: postedLabel(job.created_at), tags, summary: truncate(description || `${compact(job.company_name, "企业")} 正在招聘 ${compact(job.title, "职位")}`, 150), detail: truncate(description, 900), interviewFlow: ["原站投递", "招聘方筛选", "沟通确认"], safeTips: ["职位信息来自公开招聘接口，投递前请核对来源站点。", "平台不要求押金、培训费或异常转账。", "薪资、地点、用工方式以原始职位页面和企业确认为准。"], responsibilities: lists.responsibilities, requirements: lists.requirements };
}

async function fetchRemotiveJobs(keyword, limit) {
  const params = new URLSearchParams({ limit: String(Math.min(Math.max(limit, 20), 80)) });
  const query = sourceKeyword(keyword);
  if (query) params.set("search", query);
  const data = await fetchJson(`https://remotive.com/api/remote-jobs?${params}`);
  return (data.jobs || []).map(normalizeRemotiveJob);
}

async function fetchArbeitnowJobs(limit) {
  const data = await fetchJson("https://www.arbeitnow.com/api/job-board-api");
  return (data.data || []).slice(0, Math.min(Math.max(limit * 2, 60), 160)).map(normalizeArbeitnowJob);
}

function buildCompanies(jobs) {
  return [...jobs.reduce((map, job) => {
    const current = map.get(job.company) || { name: job.company, city: job.city, openings: 0, titles: [], industries: [], tags: [], sources: new Set() };
    current.openings += 1;
    current.titles.push(job.title);
    current.industries.push(job.industry);
    current.tags.push(...job.tags);
    current.sources.add(job.source);
    map.set(job.company, current);
    return map;
  }, new Map()).values()].map(company => {
    const industries = unique(company.industries);
    const perks = unique(company.tags).slice(0, 4);
    const titles = unique(company.titles).slice(0, 4);
    return { name: company.name, city: company.city, openings: company.openings, focus: titles.length ? `公开在招：${titles.join("、")}` : "公开职位信息未披露具体方向", industry: industries[0] || "行业未公开", scale: "规模未公开", stage: "阶段未公开", responseRate: "来源未公开", address: company.city, perks: perks.length ? perks : ["公开职位"], verified: false, verification: `来源：${[...company.sources].join("、")}`, activeRecruiter: "招聘负责人信息未公开", avgReplyTime: "来源未公开" };
  }).sort((a, b) => b.openings - a.openings || a.name.localeCompare(b.name));
}

function buildSkills(jobs) {
  const counts = jobs.flatMap(job => job.tags).reduce((map, tag) => map.set(tag, (map.get(tag) || 0) + 1), new Map());
  const max = Math.max(1, ...counts.values());
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([name, count]) => ({ name, score: Math.max(40, Math.round(count / max * 100)) }));
}

function buildStats(jobs, companies, sources, errors) {
  return [{ value: `${jobs.length}个`, label: "实时公开职位，来自已接入招聘接口", note: "实时职位" }, { value: `${companies.length}家`, label: "按公开职位归并后的招聘企业", note: "企业聚合" }, { value: `${sources.length}个`, label: "公开数据源接入，搜索会重新请求服务端接口", note: errors.length ? "部分源异常" : "数据源正常" }, { value: "未公开", label: "接口未提供的薪资、学历、回复率等字段不再编造", note: "真实口径" }];
}

async function liveJobs(req, res, url) {
  if (req.method !== "GET") return sendJson(res, 405, { ok: false, error: "method not allowed" });
  const keyword = compact(url.searchParams.get("keyword"), "");
  const city = compact(url.searchParams.get("city"), "");
  const limit = Math.min(Math.max(Number(url.searchParams.get("limit")) || 80, 20), 120);
  const cacheKey = JSON.stringify({ keyword, city, limit });
  const cached = liveCache.get(cacheKey);
  if (cached && Date.now() - cached.time < liveCacheMs) return sendJson(res, 200, { ...cached.payload, cached: true });
  const settled = await Promise.allSettled([fetchRemotiveJobs(keyword, limit), fetchArbeitnowJobs(limit)]);
  const errors = settled.map((result, index) => result.status === "rejected" ? `${index === 0 ? "Remotive" : "Arbeitnow"}: ${result.reason?.message || result.reason}` : "").filter(Boolean);
  const jobs = uniqueJobs(settled.flatMap(result => result.status === "fulfilled" ? result.value : [])).filter(job => matchesKeyword(job, keyword) && matchesCity(job, city)).slice(0, limit);
  if (!jobs.length && errors.length === settled.length) return sendJson(res, 502, { ok: false, live: false, error: "public recruitment sources unavailable", errors });
  const companies = buildCompanies(jobs);
  const sources = [{ title: "Remotive 公开远程职位 API", url: "https://remotive.com/api-documentation" }, { title: "Arbeitnow 公开职位 API", url: "https://www.arbeitnow.com/api/job-board-api" }];
  const payload = { ok: true, live: true, fallback: false, cached: false, updatedAt: formatUpdatedAt(), jobs, companies, stats: buildStats(jobs, companies, sources, errors), skills: buildSkills(jobs), sources, sourceErrors: errors, sourceNote: "职位与企业信息来自公开招聘 API；未提供字段显示为未公开。" };
  liveCache.set(cacheKey, { time: Date.now(), payload });
  return sendJson(res, 200, payload);
}

function uniqueJobs(jobs) {
  const seen = new Set();
  return jobs.filter(job => {
    const key = `${job.sourceUrl || job.id}|${job.company}|${job.title}`.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

async function proxy(req, res, base) {
  const target = new URL(req.url || "/", base);
  const upstream = await fetch(target, { method: req.method, headers: { ...req.headers, host: new URL(base).host, origin: remoteSite, referer: remoteSite + "/" }, body: req.method === "GET" || req.method === "HEAD" ? undefined : req, duplex: "half" });
  res.writeHead(upstream.status, Object.fromEntries(upstream.headers));
  if (!upstream.body) return res.end();
  const reader = upstream.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    res.write(value);
  }
  res.end();
}

async function cacheRemoteAsset(req, res, pathname) {
  const localPath = safePath(pathname);
  const upstream = await fetch(remoteSite + pathname);
  if (!upstream.ok || !upstream.body) return false;
  const bytes = Buffer.from(await upstream.arrayBuffer());
  await mkdir(join(root, "assets"), { recursive: true });
  await writeFile(localPath, bytes);
  res.writeHead(200, { "content-type": upstream.headers.get("content-type") || mime.get(extname(localPath)) || "application/octet-stream" });
  res.end(bytes);
  return true;
}

createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", `http://localhost:${port}`);
    if (url.pathname === "/api/live-jobs") return liveJobs(req, res, url);
    if (url.pathname.startsWith("/api/")) return proxy(req, res, remoteApi);
    const localPath = safePath(url.pathname);
    if (existsSync(localPath)) {
      res.writeHead(200, { "content-type": mime.get(extname(localPath)) || "application/octet-stream" });
      return createReadStream(localPath).pipe(res);
    }
    if (url.pathname.startsWith("/assets/") && await cacheRemoteAsset(req, res, url.pathname)) return;
    const html = await readFile(join(root, "index.html"));
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end(html);
  } catch (error) {
    res.writeHead(502, { "content-type": "text/plain; charset=utf-8" });
    res.end(String(error?.stack || error));
  }
}).listen(port, host, () => console.log(`Mars Coder mirror running at http://${host}:${port}`));

const readJson = (key, fallback) => { try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback; } catch { return fallback; } };
const state = { route: "home", jobs: [], companies: [], stats: [], skills: [], sources: [], segments: [], cities: [], playbooks: [], categories: [], services: [], candidateTypes: [], noticeBoard: [], legalSections: [], legalLinks: [], contactUs: null, seekerCenter: null, employerCenter: null, updatedAt: "", filters: { keyword: "", city: "", type: "", salary: "", experience: "", education: "", tag: "", sort: "match" }, selectedId: null, chatTargetId: null, resume: readJson("resume-profile", {}), companyProfile: readJson("company-profile", {}), publishedJobs: readJson("published-jobs", []), saved: new Set(readJson("saved-jobs", [])), applied: new Set(readJson("applied-jobs", [])), blockedCompanies: new Set(readJson("blocked-companies", [])), chatThreads: readJson("chat-threads", {}), candidateStages: readJson("candidate-stages", {}) };
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const jobList = $("#job-list");
const detail = $("#job-detail");
const citySelect = $("#city");
const typeSelect = $("#type");
const salarySelect = $("#salary");
const experienceSelect = $("#experience");
const educationSelect = $("#education");
const sortSelect = $("#sort");
const keywordInput = $("#keyword");
const quickFilters = $("#quick-filters");
const modal = $("#publish-modal");
const resumeModal = $("#resume-modal");
const companyProfileModal = $("#company-profile-modal");
const chatModal = $("#chat-modal");
const companyDetail = $("#company-detail");
const publishForm = $("#publish-form");
const resumeForm = $("#resume-form");
const companyProfileForm = $("#company-profile-form");
const chatForm = $("#chat-form");
const chatThread = $("#chat-thread");
const chatInput = $("#chat-input");
const themes = ["plain", "ice"];
const defaultTheme = "ice";
const themeStorageKey = "shine-theme-v2";
const routePaths = { home: "/", jobs: "/jobs", companies: "/companies", career: "/career", employer: "/employer", guide: "/guide", contact: "/contact", "job-detail": "/job", "company-detail": "/company" };
const pathRoutes = { "/": "home", "/index.html": "home", "/jobs": "jobs", "/companies": "companies", "/career": "career", "/employer": "employer", "/guide": "guide", "/contact": "contact" };
const hashRoutes = { "#jobs": "jobs", "#companies": "companies", "#talent": "companies", "#career-center": "career", "#employer-center": "employer", "#notice-board": "guide", "#hiring-kit": "guide", "#platform-rules": "contact", "#contact-us": "contact", "#user-agreement": "contact", "#privacy-policy": "contact", "#recruitment-safety": "contact", "#company-verification": "contact" };
const localDataUrl = "/data/jobs.json";
const liveDataUrl = "/api/live-jobs";
const keywordAliases = new Map([["销售", "sales"], ["运营", "operations"], ["客服", "customer support"], ["市场", "marketing"], ["人事", "hr"], ["人力资源", "hr"], ["财务", "finance"], ["会计", "accounting"], ["物流", "logistics"], ["供应链", "supply chain"], ["教育", "education"], ["医疗", "healthcare"], ["护理", "nursing"], ["工程师", "engineer"], ["开发", "developer"], ["设计", "design"], ["产品", "product"], ["经理", "manager"], ["远程", "remote"], ["实习", "internship"]]);
const resumeFields = ["name", "contact", "target", "location", "experience", "education", "skills", "summary"];
const companyProfileFields = ["name", "industry", "scale", "location", "website", "contact", "email", "summary"];
const candidateStageFlow = ["新沟通", "简历筛选", "邀约面试", "Offer沟通", "已录用"];
const recruiterNames = ["张经理", "李女士", "王主管", "陈顾问", "刘HR", "赵负责人", "周经理", "林HR"];
const directTags = ["直接沟通", "快速反馈", "远程友好", "简历可见", "安全提醒", "进度追踪"];
let baseData = null;
let liveSearchTimer = 0;
let liveSearchAbort = null;

const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const moneyRank = salary => Number((String(salary).match(/\d+/) || [0])[0]);
const postedRank = posted => posted === "今天" || posted === "刚刚" ? 9 : posted?.includes("1天") ? 8 : posted?.includes("2天") ? 7 : 1;
const unique = values => [...new Set(values)].filter(Boolean);
const keywordTerms = keyword => { const raw = keyword.trim().toLowerCase(); if (!raw) return []; const terms = [raw]; keywordAliases.forEach((value, key) => { if (raw.includes(key) || raw.includes(value)) terms.push(value, ...value.split(/\s+/)); }); return unique(terms); };
const spanList = values => values.filter(Boolean).map(value => `<span>${esc(value)}</span>`).join("");
const responseLabel = value => String(value || "").includes("%") ? `${value} 回复率` : value || "来源未公开";
const persistActivity = () => { localStorage.setItem("saved-jobs", JSON.stringify([...state.saved])); localStorage.setItem("applied-jobs", JSON.stringify([...state.applied])); localStorage.setItem("blocked-companies", JSON.stringify([...state.blockedCompanies])); localStorage.setItem("chat-threads", JSON.stringify(state.chatThreads)); localStorage.setItem("candidate-stages", JSON.stringify(state.candidateStages)); };
const persistSets = persistActivity;
const persistPublishedJobs = () => localStorage.setItem("published-jobs", JSON.stringify(state.publishedJobs));
const filled = value => String(value || "").trim();
const completion = (data, fields) => Math.round(fields.filter(field => filled(data[field])).length / fields.length * 100);
const splitTokens = value => unique(String(value || "").split(/[,，、\s/]+/).map(item => item.trim()).filter(Boolean));
const jobById = id => state.jobs.find(job => job.id === id);
const companyByName = name => state.companies.find(company => company.name === name);
const stageFor = id => state.candidateStages[id] || (state.chatThreads[id]?.length ? "新沟通" : state.applied.has(id) ? "简历筛选" : "新沟通");
const isBlockedJob = job => Boolean(job && state.blockedCompanies.has(job.company));
const visibleJobs = () => state.jobs.filter(job => !isBlockedJob(job));
const weightedMatch = job => {
  const resumeTerms = splitTokens([state.resume.target, state.resume.location, state.resume.skills, state.resume.summary].filter(Boolean).join(" "));
  if (!resumeTerms.length) return Number(job.match) || 0;
  const text = [job.title, job.company, job.city, job.industry, job.type, job.remote, job.summary, job.detail, ...(job.tags || [])].join(" ").toLowerCase();
  const hits = resumeTerms.filter(term => text.includes(term.toLowerCase())).length;
  return Math.min(99, (Number(job.match) || 70) + hits * 4);
};
const hashValue = value => String(value || "").split("").reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7);
const recruiterFor = job => job.contact && !String(job.contact).includes("来源") ? job.contact : recruiterNames[hashValue(job.company || job.id) % recruiterNames.length];
const activeLabelFor = job => state.chatThreads[job.id]?.length ? "刚刚沟通过" : postedRank(job.posted) >= 8 ? "今日活跃" : `${(hashValue(job.id) % 4) + 1}小时前活跃`;
const replySpeedFor = job => state.chatThreads[job.id]?.length ? "已开聊" : job.responseRate && job.responseRate !== "来源未公开" ? responseLabel(job.responseRate) : `${18 + hashValue(job.company) % 24}分钟内可能回复`;
const reasonFor = job => {
  const reasons = [];
  const resumeTerms = splitTokens([state.resume.target, state.resume.skills, state.resume.location].filter(Boolean).join(" "));
  const text = [job.title, job.city, job.industry, job.remote, ...(job.tags || [])].join(" ").toLowerCase();
  resumeTerms.slice(0, 5).forEach(term => { if (text.includes(term.toLowerCase())) reasons.push(`匹配 ${term}`); });
  if (String(job.remote || "").includes("远程") || String(job.city || "").includes("远程")) reasons.push("支持远程沟通");
  if (postedRank(job.posted) >= 8) reasons.push("近期发布");
  if (state.chatThreads[job.id]?.length) reasons.push("已有沟通记录");
  return unique(reasons).slice(0, 3);
};
const directMetrics = () => {
  const jobs = visibleJobs();
  const talked = Object.values(state.chatThreads).filter(thread => Array.isArray(thread) && thread.length).length;
  const todayActive = jobs.filter(job => activeLabelFor(job).includes("今日") || activeLabelFor(job).includes("刚刚")).length;
  const highMatch = jobs.filter(job => weightedMatch(job) >= 90).length;
  return { talked, todayActive, highMatch, blocked: state.blockedCompanies.size, candidateCount: candidateLeads().length };
};
const routeForHash = hash => hashRoutes[hash] || "guide";
const routedHref = hash => hash?.startsWith("#") ? `${routePaths[routeForHash(hash)]}${hash}` : hash;
const pathTail = prefix => decodeURIComponent(location.pathname.slice(prefix.length));
const activeNavRoute = route => route === "job-detail" ? "jobs" : route === "company-detail" ? "companies" : route;
const salaryFits = (job, range) => {
  if (!range) return true;
  const [low, high] = range.split("-").map(Number);
  const value = moneyRank(job.salary);
  return value >= low && value < high;
};
const matches = job => {
  if (isBlockedJob(job)) return false;
  const q = state.filters.keyword.trim().toLowerCase();
  const terms = keywordTerms(q);
  const text = [job.title, job.company, job.city, job.industry, job.education, job.seniority, job.tags.join(" "), (job.benefits || []).join(" "), job.summary, job.detail].join(" ").toLowerCase();
  return (!terms.length || terms.some(term => text.includes(term))) && (!state.filters.city || job.city === state.filters.city) && (!state.filters.type || job.type === state.filters.type) && salaryFits(job, state.filters.salary) && (!state.filters.experience || job.seniority === state.filters.experience || job.level === state.filters.experience) && (!state.filters.education || job.education === state.filters.education) && (!state.filters.tag || job.tags.includes(state.filters.tag));
};
const filteredJobs = () => state.jobs.filter(matches).sort((a, b) => state.filters.sort === "salary" ? moneyRank(b.salary) - moneyRank(a.salary) || weightedMatch(b) - weightedMatch(a) : state.filters.sort === "latest" ? postedRank(b.posted) - postedRank(a.posted) || weightedMatch(b) - weightedMatch(a) : weightedMatch(b) - weightedMatch(a) || moneyRank(b.salary) - moneyRank(a.salary));

function setTheme(theme) {
  const next = themes.includes(theme) ? theme : defaultTheme;
  document.body.classList.remove(...themes.map(item => `theme-${item}`));
  document.body.classList.add(`theme-${next}`);
  localStorage.setItem(themeStorageKey, next);
  $$("[data-theme]").forEach(button => { const active = button.dataset.theme === next; button.classList.toggle("active", active); button.setAttribute("aria-pressed", String(active)); });
}

function routeFromLocation() {
  const path = location.pathname.replace(/\/$/, "") || "/";
  if (path.startsWith("/job/")) return "job-detail";
  if (path.startsWith("/company/")) return "company-detail";
  return hashRoutes[location.hash] || pathRoutes[path] || "home";
}

function setRoute(route = routeFromLocation(), options = {}) {
  const next = routePaths[route] ? route : "home";
  state.route = next;
  document.body.dataset.route = next;
  $$("[data-pages]").forEach(section => { const visible = section.dataset.pages.split(/\s+/).includes(next); section.hidden = !visible; section.classList.toggle("active-page", visible); });
  $$("[data-route]").forEach(link => link.classList.toggle("active", link.dataset.route === activeNavRoute(next)));
  if (next === "job-detail") renderJobDetailPage(pathTail("/job/"));
  if (next === "company-detail") renderCompanyDetailPage(pathTail("/company/"));
  if (options.scroll) window.scrollTo({ top: 0, behavior: options.behavior || "smooth" });
  if (location.hash && options.focusHash !== false) setTimeout(() => document.querySelector(location.hash)?.scrollIntoView({ behavior: "smooth", block: "start" }), 40);
}

function navigateRoute(route, hash = "") {
  const next = routePaths[route] ? route : routeFromLocation();
  history.pushState({}, "", `${routePaths[next]}${hash || ""}`);
  setRoute(next, { scroll: !hash, focusHash: Boolean(hash) });
}

function navigateJobDetail(jobId) {
  history.pushState({}, "", `/job/${encodeURIComponent(jobId)}`);
  setRoute("job-detail", { scroll: true });
}

function navigateCompanyDetail(name) {
  history.pushState({}, "", `/company/${encodeURIComponent(name)}`);
  setRoute("company-detail", { scroll: true });
}

function initOptions() {
  const currentCity = citySelect.value;
  const currentType = typeSelect.value;
  const currentExperience = experienceSelect.value;
  const currentEducation = educationSelect.value;
  const jobs = visibleJobs();
  citySelect.innerHTML = `<option value="">全部地区</option>${unique(jobs.map(job => job.city)).map(city => `<option value="${esc(city)}">${esc(city)}</option>`).join("")}`;
  typeSelect.innerHTML = `<option value="">全部类型</option>${unique(jobs.map(job => job.type)).map(type => `<option value="${esc(type)}">${esc(type)}</option>`).join("")}`;
  experienceSelect.innerHTML = `<option value="">不限经验</option>${unique(jobs.map(job => job.seniority || job.level)).map(item => `<option value="${esc(item)}">${esc(item)}</option>`).join("")}`;
  educationSelect.innerHTML = `<option value="">不限学历</option>${unique(jobs.map(job => job.education)).map(item => `<option value="${esc(item)}">${esc(item)}</option>`).join("")}`;
  if (unique(jobs.map(job => job.city)).includes(currentCity)) citySelect.value = currentCity;
  if (unique(jobs.map(job => job.type)).includes(currentType)) typeSelect.value = currentType;
  if (unique(jobs.map(job => job.seniority || job.level)).includes(currentExperience)) experienceSelect.value = currentExperience;
  if (unique(jobs.map(job => job.education)).includes(currentEducation)) educationSelect.value = currentEducation;
  const tags = unique(jobs.flatMap(job => job.tags)).slice(0, 12);
  quickFilters.innerHTML = tags.map(tag => `<button class="filter-chip" type="button" data-tag="${esc(tag)}">${esc(tag)}</button>`).join("");
}

function renderStats() {
  $("#market-stats").innerHTML = state.stats.length ? state.stats.map(stat => `<div class="stat"><strong>${esc(stat.value)}</strong><span>${esc(stat.label)}<br>${esc(stat.note)}</span></div>`).join("") : `<div class="empty">暂无数据</div>`;
  $("#market-sources").innerHTML = `<span>资料更新：${esc(state.updatedAt || "暂无数据")}</span>${state.sources.map(source => source.url?.startsWith("#") ? `<a href="${esc(routedHref(source.url))}" data-route="${esc(routeForHash(source.url))}">${esc(source.title)}</a>` : `<a href="${esc(source.url)}" target="_blank" rel="noreferrer">${esc(source.title)}</a>`).join("")}`;
}

function renderHomeOverview() {
  const jobs = visibleJobs();
  const metrics = directMetrics();
  const bestJobs = jobs.slice().sort((a, b) => weightedMatch(b) - weightedMatch(a)).slice(0, 3);
  $("#home-job-count").textContent = jobs.length;
  $("#home-company-count").textContent = state.companies.length;
  $("#home-apply-count").textContent = Number(state.seekerCenter?.applied || 0) + state.applied.size;
  $("#home-employer-count").textContent = state.employerCenter?.activeJobs || 0;
  $$(".route-meter i").forEach((bar, index) => { bar.style.width = `${[92, 78, 64, 84][index] || 70}%`; });
  $("#direct-summary").innerHTML = `<span><strong>${esc(jobs.length)}</strong>可沟通职位</span><span><strong>${esc(metrics.todayActive)}</strong>招聘方活跃</span><span><strong>${esc(metrics.highMatch)}</strong>高匹配推荐</span><span><strong>${esc(metrics.talked)}</strong>已开聊</span>`;
  $("#direct-hub").innerHTML = `<article><span class="direct-dot"></span><strong>先沟通再投递</strong><p>职位详情优先展示招聘方、活跃状态、推荐理由和开聊入口。</p></article><article><span class="direct-dot"></span><strong>推荐理由透明</strong><p>${bestJobs.length ? bestJobs.map(job => `${job.title} ${weightedMatch(job)}%`).join(" / ") : "暂无推荐职位"}</p></article><article><span class="direct-dot"></span><strong>招聘端可跟进</strong><p>候选人从新沟通、简历筛选到邀约面试，阶段会同步到企业看板。</p></article>`;
}

function renderJobs() {
  const jobs = filteredJobs();
  $("#result-title").textContent = `${jobs.length} 个匹配职位`;
  if (!jobs.length) {
    $("#result-title").textContent = "暂无数据";
    jobList.innerHTML = `<div class="empty">暂无数据：当前筛选或隐私屏蔽规则下没有匹配职位。</div>`;
    detail.innerHTML = `<div class="empty">暂无数据</div>`;
    return;
  }
  if (!state.selectedId || !jobs.some(job => job.id === state.selectedId)) state.selectedId = jobs[0].id;
  jobList.innerHTML = jobs.map(job => { const match = weightedMatch(job); const reasons = reasonFor(job); return `<button class="job-card card-has-cells ${job.id === state.selectedId ? "active" : ""}" type="button" data-job-id="${esc(job.id)}"><div><div class="job-card-head"><h3>${esc(job.title)}</h3><div class="salary">${esc(job.salary)}</div></div><div class="boss-row"><span class="boss-avatar">${esc(recruiterFor(job).slice(0, 1))}</span><span><strong>${esc(recruiterFor(job))}</strong><small>${esc(activeLabelFor(job))} · ${esc(replySpeedFor(job))}</small></span><em>立即沟通</em></div><div class="job-meta">${spanList([job.company, job.city, job.industry, job.level, job.education, job.remote, job.headcount])}</div><p>${esc(job.summary)}</p><div class="recommend-row">${reasons.length ? reasons.map(item => `<span>${esc(item)}</span>`).join("") : directTags.slice(0, 3).map(item => `<span>${esc(item)}</span>`).join("")}</div><div class="tag-row">${job.tags.slice(0, 4).map(tag => `<span class="tag">${esc(tag)}</span>`).join("")}<span class="badge">${esc(job.priority)}</span>${state.chatThreads[job.id]?.length ? `<span class="badge">已沟通</span>` : ""}</div><div class="match"><span>匹配度 ${esc(match)}%</span><div class="meter"><span style="width:${match}%"></span></div><span>${esc(replySpeedFor(job))}</span></div></div></button>`; }).join("");
}

function renderDetail(job) {
  if (!job) { detail.innerHTML = `<div class="empty">暂无数据：当前实时数据源没有返回该职位。</div>`; return; }
  const saved = state.saved.has(job.id);
  const applied = state.applied.has(job.id);
  const blocked = state.blockedCompanies.has(job.company);
  const chatCount = state.chatThreads[job.id]?.length || 0;
  const match = weightedMatch(job);
  const reasons = reasonFor(job);
  const company = state.companies.find(item => item.name === job.company);
  const similar = visibleJobs().filter(item => item.id !== job.id && (item.company === job.company || item.tags.some(tag => job.tags.includes(tag)))).slice(0, 3);
  const extras = [...(job.benefits || []).map(item => `福利：${item}`), job.source ? `数据来源：${job.source}` : "", job.contact ? `联系人：${job.contact}` : "", job.contactMethod ? `联系方式：${job.contactMethod}` : "", job.deadline ? `截止时间：${job.deadline}` : ""].filter(Boolean);
  const sourceLink = job.sourceUrl ? `<a class="ghost-btn link-btn" href="${esc(job.sourceUrl)}" target="_blank" rel="noreferrer">查看原始职位</a>` : "";
  detail.innerHTML = `<div class="detail-toolbar"><a class="ghost-btn link-btn compact" href="/jobs" data-route="jobs">返回职位列表</a><div class="toolbar-actions">${company ? `<button class="ghost-btn compact" type="button" data-company="${esc(company.name)}">查看企业</button>` : ""}<button class="ghost-btn compact" type="button" data-block-company="${esc(job.company)}">${blocked ? "取消屏蔽" : "屏蔽企业"}</button></div></div><div class="detail-hero-grid"><div><div class="detail-top"><div class="company-logo">${esc(job.company.slice(0, 1))}</div><div><h2 id="job-detail-title">${esc(job.title)}</h2><div class="detail-meta">${[job.company, company?.verified ? "企业已认证" : company?.verification, job.city, job.industry, job.education, job.headcount, job.deadline].filter(Boolean).map(item => `<span class="tag">${esc(item)}</span>`).join("")}<span class="badge">${esc(job.posted)}</span></div></div></div><p>${esc(job.detail)}</p></div><aside class="boss-contact-card"><div class="boss-contact-top"><span class="boss-avatar large">${esc(recruiterFor(job).slice(0, 1))}</span><div><strong>${esc(recruiterFor(job))}</strong><span>${esc(activeLabelFor(job))} · ${esc(replySpeedFor(job))}</span></div></div><div class="boss-contact-grid"><span><strong>${esc(match)}%</strong>匹配</span><span><strong>${esc(stageFor(job.id))}</strong>进度</span></div><button class="primary-btn" type="button" data-open-chat="${esc(job.id)}">立即沟通</button></aside></div><div class="match-card"><strong>${esc(match)}%</strong><span>基于简历目标、技能和岗位标签的本地匹配分</span><div class="meter"><span style="width:${match}%"></span></div><div class="recommend-row">${reasons.length ? reasons.map(item => `<span>${esc(item)}</span>`).join("") : directTags.slice(0, 4).map(item => `<span>${esc(item)}</span>`).join("")}</div></div><div class="detail-actions"><button class="ghost-btn" type="button" data-apply="${esc(job.id)}" ${applied ? "disabled" : ""}>${applied ? "已投递" : "投递简历"}</button><button class="ghost-btn" type="button" data-save="${esc(job.id)}">${saved ? "已收藏" : "收藏职位"}</button>${sourceLink}</div><div class="application-status"><span>${applied ? `投递记录：${esc(stageFor(job.id))}` : "投递记录：尚未投递"}</span><span>${saved ? "收藏记录：已保存" : "收藏记录：未收藏"}</span><span>${chatCount ? `沟通记录：${esc(chatCount)} 条消息` : "沟通记录：未开聊"}</span>${blocked ? `<span>隐私屏蔽：已屏蔽该企业</span>` : ""}</div><div class="detail-section"><h3>岗位职责</h3><ul>${(job.responsibilities || []).map(item => `<li>${esc(item)}</li>`).join("")}</ul></div><div class="detail-section"><h3>匹配要求</h3><ul>${(job.requirements || []).map(item => `<li>${esc(item)}</li>`).join("")}</ul></div><div class="detail-section"><h3>面试流程</h3><div class="flow-row">${(job.interviewFlow || []).map(item => `<span>${esc(item)}</span>`).join("")}</div></div>${extras.length ? `<div class="detail-section"><h3>发布信息</h3><ul>${extras.map(item => `<li>${esc(item)}</li>`).join("")}</ul></div>` : ""}${company ? `<div class="detail-section company-profile"><h3>公司信息</h3><p>${esc(company.focus)}</p><div class="job-meta">${spanList([company.verification, company.activeRecruiter, company.avgReplyTime, company.industry, company.scale, company.stage, responseLabel(company.responseRate), company.address])}</div></div>` : ""}<div class="detail-section safety-note"><h3>安全提醒</h3><ul>${(job.safeTips || []).map(item => `<li>${esc(item)}</li>`).join("")}<li>开聊和投递记录只保存在本机浏览器；屏蔽企业后，该企业职位会从列表和推荐中隐藏。</li></ul></div>${similar.length ? `<div class="detail-section"><h3>相似职位</h3><div class="similar-list">${similar.map(item => `<button type="button" data-job-id="${esc(item.id)}"><span>${esc(item.title)}</span><strong>${esc(item.salary)}</strong></button>`).join("")}</div></div>` : ""}`;
}

function renderJobDetailPage(jobId) {
  if (!state.jobs.length) { detail.innerHTML = `<div class="empty">${state.updatedAt === "连接中" ? "正在加载职位详情。" : "暂无数据：当前没有实时职位数据。"}</div>`; return; }
  const requested = state.jobs.find(item => item.id === jobId);
  const fallback = visibleJobs().find(item => item.id === state.selectedId) || visibleJobs()[0];
  const job = requested || fallback;
  if (job) state.selectedId = job.id;
  renderDetail(requested && isBlockedJob(requested) ? null : job);
}

function renderCompanies() {
  const companies = state.companies.filter(company => !state.blockedCompanies.has(company.name));
  $("#company-grid").innerHTML = companies.length ? companies.map(company => { const companyJobs = visibleJobs().filter(job => job.company === company.name); const bestMatch = companyJobs.length ? Math.max(...companyJobs.map(weightedMatch)) : 0; return `<article class="company-card" role="button" tabindex="0" data-company="${esc(company.name)}"><div class="company-card-top"><div class="company-logo company-name-logo">${esc(company.industry)}</div><strong>${esc(company.openings)} 个热招</strong></div><h3>${esc(company.name)}${company.verified ? `<span class="verified-badge">认证</span>` : ""}</h3><p>${esc(company.focus)}</p><div class="company-direct-row"><span><strong>${esc(bestMatch || "暂无")}${bestMatch ? "%" : ""}</strong>最高匹配</span><span><strong>${esc(companyJobs.filter(job => activeLabelFor(job).includes("今日")).length)}</strong>今日活跃</span><span><strong>${esc(companyJobs.filter(job => state.chatThreads[job.id]?.length).length)}</strong>已开聊</span></div><div class="mini-visual"><span style="width:${parseInt(company.responseRate) || Math.min(92, Number(company.openings) * 8 + 20)}%"></span><span style="width:${Math.min(96, Number(company.openings) * 12 || 45)}%"></span><span style="width:${Math.max(36, bestMatch || 68)}%"></span></div><div class="job-meta">${spanList([company.city, company.industry, company.scale, company.stage, company.verification, company.avgReplyTime, responseLabel(company.responseRate)])}</div><div class="tag-row">${(company.perks || []).map(item => `<span class="tag">${esc(item)}</span>`).join("")}</div><span class="card-link">查看企业详情</span></article>`; }).join("") : `<div class="empty">暂无数据：当前实时数据源没有返回企业信息，或企业已被隐私屏蔽。</div>`;
}

function renderSkills() {
  $("#skill-list").innerHTML = state.skills.length ? state.skills.map(skill => `<div class="skill-item"><div class="skill-head"><span>${esc(skill.name)}</span><span>${esc(skill.score)}</span></div><div class="skill-bar"><span style="width:${Number(skill.score) || 0}%"></span></div></div>`).join("") : `<div class="empty">暂无数据</div>`;
}

function renderContent() {
  $("#category-grid").innerHTML = state.categories.map(category => `<article class="category-card"><div class="category-title-box"><h3>${esc(category.title)}</h3></div><div class="role-links">${category.roles.map(role => `<button type="button" data-keyword="${esc(role)}">${esc(role)}</button>`).join("")}</div></article>`).join("");
  $("#candidate-grid").innerHTML = state.candidateTypes.map(item => `<article class="content-card card-has-cells"><div class="card-symbol">${esc(item.title.slice(0, 1))}</div><div class="content-card-head"><h3>${esc(item.title)}</h3><span>${esc(item.tags[0])}</span></div><p>${esc(item.text)}</p><div class="tag-row">${item.tags.map(tag => `<span class="tag">${esc(tag)}</span>`).join("")}</div></article>`).join("");
  $("#segment-grid").innerHTML = state.segments.map(segment => `<article class="content-card card-has-cells"><div class="card-symbol">${esc(segment.title.slice(0, 1))}</div><div class="content-card-head"><h3>${esc(segment.title)}</h3><span>${esc(segment.count)}</span></div><p>${esc(segment.text)}</p><div class="tag-row">${segment.tags.map(tag => `<span class="tag">${esc(tag)}</span>`).join("")}</div></article>`).join("");
  $("#city-grid").innerHTML = state.cities.map(city => `<article class="content-card card-has-cells"><div class="card-symbol">${esc(city.name.slice(0, 1))}</div><div class="content-card-head"><h3>${esc(city.name)}</h3><span>${esc(city.range)}</span></div><p>${esc(city.signal)}</p><div class="tag-row">${city.roles.map(role => `<span class="tag">${esc(role)}</span>`).join("")}</div></article>`).join("");
  $("#service-grid").innerHTML = state.services.map((service, index) => `<article class="service-card card-framed"><div class="card-symbol">${String(index + 1).padStart(2, "0")}</div><strong>${String(index + 1).padStart(2, "0")}</strong><h3>${esc(service.title)}</h3><p>${esc(service.text)}</p></article>`).join("");
  $("#playbook-grid").innerHTML = state.playbooks.map(item => `<article class="playbook-card card-framed"><div class="card-symbol">${esc(item.step)}</div><strong>${esc(item.step)}</strong><h3>${esc(item.title)}</h3><p>${esc(item.text)}</p></article>`).join("");
}

function renderDashboards() {
  const seeker = state.seekerCenter || {};
  const employer = state.employerCenter || {};
  const resumeScore = completion(state.resume, resumeFields);
  const companyScore = completion(state.companyProfile, companyProfileFields);
  const chatCount = Object.values(state.chatThreads).reduce((sum, thread) => sum + (Array.isArray(thread) && thread.length ? 1 : 0), 0);
  const appliedCount = Number(seeker.applied || 0) + state.applied.size;
  const savedCount = Number(seeker.saved || 0) + state.saved.size;
  const stageCounts = candidateStageFlow.map(label => ({ label, value: Object.values(state.candidateStages).filter(value => value === label).length }));
  if (appliedCount && !stageCounts.some(item => item.value)) stageCounts[1].value = appliedCount;
  $("#seeker-dashboard").innerHTML = `<article class="dashboard-card"><strong>${esc(resumeScore)}%</strong><span>简历完善度</span></article><article class="dashboard-card"><strong>${esc(appliedCount)}</strong><span>已投递</span></article><article class="dashboard-card"><strong>${esc(savedCount)}</strong><span>收藏职位</span></article><article class="dashboard-card"><strong>${esc(chatCount)}</strong><span>已沟通</span></article><article class="dashboard-card wide"><h3>投递状态</h3><div class="pipeline-row">${(seeker.applicationStages || []).map(item => `<span><strong>${esc(item.value)}</strong>${esc(item.label)}</span>`).join("")}</div></article><article class="dashboard-card wide"><h3>今日求职建议</h3><ul>${(resumeScore < 80 ? ["先补齐目标岗位、核心技能和联系方式，提升职位推荐匹配度。"] : []).concat(seeker.tasks || []).map(item => `<li>${esc(item)}</li>`).join("")}</ul></article>`;
  $("#employer-dashboard").innerHTML = `<article class="dashboard-card"><strong>${esc(employer.activeJobs)}</strong><span>在线职位</span></article><article class="dashboard-card"><strong>${esc(chatCount + appliedCount)}</strong><span>候选人线索</span></article><article class="dashboard-card"><strong>${esc(companyScore)}%</strong><span>企业资料</span></article><article class="dashboard-card"><strong>${esc(stageCounts.find(item => item.label === "邀约面试")?.value || 0)}</strong><span>待约面</span></article><article class="dashboard-card wide"><h3>候选人流程</h3><div class="pipeline-row">${stageCounts.slice(0, 4).map(item => `<span><strong>${esc(item.value)}</strong>${esc(item.label)}</span>`).join("")}</div></article><article class="dashboard-card wide"><h3>招聘优化动作</h3><ul>${(companyScore < 80 ? ["完善企业行业、规模、官网、招聘联系人和简介，提升候选人信任度。"] : []).concat(employer.tasks || []).map(item => `<li>${esc(item)}</li>`).join("")}</ul></article>`;
  renderDashboardSides(appliedCount, savedCount);
}

function resumePreview() {
  const score = completion(state.resume, resumeFields);
  if (!score) return `<p>尚未保存简历资料。</p><div class="side-actions"><button type="button" data-open-resume>完善简历</button></div>`;
  return `<div class="profile-preview"><strong>${esc(state.resume.name || "未填写姓名")}</strong><span>${esc([state.resume.target, state.resume.experience, state.resume.location].filter(Boolean).join(" · ") || "求职目标待补充")}</span><p>${esc(state.resume.summary || "个人简介待补充")}</p><div class="tag-row">${splitTokens(state.resume.skills).slice(0, 6).map(item => `<span class="tag">${esc(item)}</span>`).join("")}</div></div>`;
}

function candidateLeads() {
  const ids = unique([...Object.keys(state.chatThreads), ...state.applied].filter(id => jobById(id)));
  return ids.map(id => ({ job: jobById(id), name: state.resume.name || "匿名候选人" })).filter(item => item.job);
}

function renderDashboardSides(appliedCount, savedCount) {
  const recommended = visibleJobs().slice().sort((a, b) => weightedMatch(b) - weightedMatch(a)).slice(0, 4);
  const companies = state.companies.filter(company => !state.blockedCompanies.has(company.name)).slice(0, 4);
  const candidates = candidateLeads().slice(0, 5);
  const metrics = directMetrics();
  $("#seeker-insights").innerHTML = `<div class="side-block"><h3>推荐关注职位</h3>${recommended.length ? `<div class="side-list">${recommended.map(job => `<button type="button" data-job-id="${esc(job.id)}"><span><strong>${esc(job.title)}</strong><small>${esc([job.company, job.city, job.source].filter(Boolean).join(" · "))}</small></span><em>${esc(weightedMatch(job))}%</em></button>`).join("")}</div>` : `<p>暂无数据</p>`}</div><div class="side-block"><h3>微简历</h3>${resumePreview()}</div><div class="side-block"><h3>能力热度</h3><div class="skill-mini">${state.skills.slice(0, 6).map(skill => `<button type="button" data-tag="${esc(skill.name)}">${esc(skill.name)} · ${esc(skill.score)}</button>`).join("") || "<p>暂无数据</p>"}</div></div><div class="side-block"><h3>下一步动作</h3><div class="metric-strip"><span><strong>${esc(appliedCount)}</strong>已投递</span><span><strong>${esc(savedCount)}</strong>已收藏</span><span><strong>${esc(state.blockedCompanies.size)}</strong>屏蔽企业</span></div><div class="side-actions"><button type="button" data-open-resume>完善简历</button><a href="/jobs" data-route="jobs">继续找职位</a><a href="/companies" data-route="companies">查看企业</a></div></div>`;
  $("#employer-insights").innerHTML = `<div class="side-block"><h3>直聊数据</h3><div class="metric-strip"><span><strong>${esc(metrics.candidateCount)}</strong>候选人</span><span><strong>${esc(metrics.talked)}</strong>已开聊</span><span><strong>${esc(metrics.todayActive)}</strong>活跃职位</span></div><p>候选人数据来自本机开聊和投递记录，适合演示招聘流程和阶段推进。</p></div><div class="side-block"><h3>候选人线索</h3>${candidates.length ? `<div class="candidate-list">${candidates.map(item => `<article><span><strong>${esc(item.name)}</strong><small>${esc(item.job.title)} · ${esc(item.job.company)}</small></span><select data-stage="${esc(item.job.id)}">${candidateStageFlow.map(stage => `<option ${stageFor(item.job.id) === stage ? "selected" : ""}>${esc(stage)}</option>`).join("")}</select></article>`).join("")}</div>` : `<p>暂无候选人线索，求职者开聊或投递后会在这里出现。</p>`}</div><div class="side-block"><h3>实时招聘供给</h3><div class="metric-strip"><span><strong>${esc(visibleJobs().length)}</strong>公开职位</span><span><strong>${esc(companies.length)}</strong>招聘企业</span><span><strong>${esc(state.sources.length)}</strong>数据源</span></div><p>${state.jobs.length ? "公开职位和企业聚合用于展示供给，候选人跟进记录保存在本机。" : "暂无数据"}</p></div><div class="side-block"><h3>热招企业样本</h3>${companies.length ? `<div class="side-list">${companies.map(company => `<button type="button" data-company="${esc(company.name)}"><span><strong>${esc(company.name)}</strong><small>${esc([company.city, company.industry, company.verification].filter(Boolean).join(" · "))}</small></span><em>${esc(company.openings)}岗</em></button>`).join("")}</div>` : `<p>暂无数据</p>`}</div><div class="side-block"><h3>发布检查清单</h3><ul class="check-list"><li><strong>职位名称</strong><span>明确职能、级别和用工类型</span></li><li><strong>薪资地点</strong><span>写清范围、币种和办公方式</span></li><li><strong>面试流程</strong><span>说明轮次、反馈时间和材料要求</span></li></ul><div class="side-actions"><button type="button" data-open-company-profile>企业信息</button><button type="button" data-open-publish>发布职位</button><a href="/guide" data-route="guide">查看指南</a></div></div>`;
}

function renderNotices() {
  $("#notice-grid").innerHTML = state.noticeBoard.map(item => `<article class="content-card notice-card card-framed"><h3>${esc(item.title)}</h3><p>${esc(item.text)}</p></article>`).join("");
}

function renderFooter() {
  $("#legal-links").innerHTML = state.legalLinks.map(item => item.url?.startsWith("#") ? `<a href="${esc(routedHref(item.url))}" data-route="${esc(routeForHash(item.url))}">${esc(item.title)}</a>` : `<a href="${esc(item.url)}">${esc(item.title)}</a>`).join("");
}

function renderContact() {
  const contact = state.contactUs || {};
  $("#contact-grid").innerHTML = [["邮箱", contact.email], ["工作时间", contact.hours]].filter(([, value]) => value).map(([label, value]) => `<article class="contact-card"><span>${esc(label)}</span><strong>${esc(value)}</strong></article>`).join("");
}

function renderPolicies() {
  $("#policy-grid").innerHTML = state.legalSections.map(section => `<article class="policy-card" id="${esc(section.id)}"><h3>${esc(section.title)}</h3><p>${esc(section.summary)}</p><ul>${(section.bullets || []).map(item => `<li>${esc(item)}</li>`).join("")}</ul></article>`).join("");
}

function renderAll() {
  initOptions();
  renderStats();
  renderHomeOverview();
  renderJobs();
  renderCompanies();
  renderSkills();
  renderContent();
  renderDashboards();
  renderNotices();
  renderPolicies();
  renderContact();
  renderFooter();
}

function syncFilters() {
  state.filters.keyword = keywordInput.value;
  state.filters.city = citySelect.value;
  state.filters.type = typeSelect.value;
  state.filters.salary = salarySelect.value;
  state.filters.experience = experienceSelect.value;
  state.filters.education = educationSelect.value;
  state.filters.sort = sortSelect.value;
  quickFilters.querySelectorAll(".filter-chip").forEach(button => button.classList.toggle("active", button.dataset.tag === state.filters.tag));
  renderJobs();
}

function liveSeekerCenter() {
  return { profileCompletion: `${completion(state.resume, resumeFields)}%`, applied: 0, saved: 0, interviews: Object.values(state.candidateStages).filter(stage => stage === "邀约面试").length, applicationStages: [{ label: "已投递", value: state.applied.size }, { label: "已收藏", value: state.saved.size }, { label: "已沟通", value: Object.values(state.chatThreads).filter(thread => Array.isArray(thread) && thread.length).length }, { label: "屏蔽企业", value: state.blockedCompanies.size }], tasks: state.jobs.length ? ["实时职位来自公开招聘接口，投递前请查看原始职位页面。", "薪资、地点、学历等未公开字段以招聘方确认为准。"] : ["暂无数据：当前实时数据源没有返回职位。"] };
}

function liveEmployerCenter(jobs, companies, sources) {
  return { activeJobs: jobs.length, newCandidates: "暂无数据", responseRate: "暂无数据", interviews: "暂无数据", pipeline: [{ label: "公开职位", value: jobs.length }, { label: "招聘企业", value: companies.length }, { label: "数据源", value: sources.length }, { label: "候选人", value: "暂无" }], tasks: jobs.length ? ["企业招聘数据按公开职位归并生成。", "候选人沟通、约面和回复率需要接入企业授权数据后展示。"] : ["暂无数据：当前实时数据源没有返回招聘信息。"] };
}

function noDataState(error, sources = []) {
  const message = error?.message || "实时接口暂不可用";
  return { live: true, jobs: [], companies: [], skills: [], stats: [{ value: "暂无", label: "当前没有可展示的实时招聘数据", note: message }], sources: sources.length ? sources : [{ title: `暂无数据：${message}`, url: "#jobs" }], updatedAt: "暂无数据" };
}

function uniqueById(jobs) {
  const seen = new Set();
  return jobs.filter(job => {
    if (!job?.id || seen.has(job.id)) return false;
    seen.add(job.id);
    return true;
  });
}

function mergeCompanies(companies, jobs) {
  const map = new Map(companies.map(company => [company.name, { ...company }]));
  const jobCounts = jobs.reduce((counts, job) => counts.set(job.company, (counts.get(job.company) || 0) + 1), new Map());
  jobs.forEach(job => {
    const current = map.get(job.company);
    if (current) current.openings = Math.max(Number(current.openings) || 0, jobCounts.get(job.company) || 1);
    else map.set(job.company, { name: job.company, city: job.city, openings: 1, focus: job.summary, industry: job.industry, scale: job.companyScale || "企业自填", stage: job.companyStage || "招聘中", responseRate: job.responseRate || "新发布", address: `${job.city}招聘中`, perks: job.benefits || [], verified: false, verification: "企业待核验", activeRecruiter: job.contact || "招聘负责人在线", avgReplyTime: "新发布" });
  });
  return [...map.values()];
}

function applyDataset(data, options = {}) {
  const staticData = baseData || data || {};
  const liveJobs = Array.isArray(data.jobs) ? data.jobs : [];
  const jobs = uniqueById([...state.publishedJobs, ...liveJobs]);
  const liveCompanies = Array.isArray(data.companies) ? data.companies : [];
  const companies = mergeCompanies(liveCompanies, state.publishedJobs);
  const sources = Array.isArray(data.sources) ? data.sources : [];
  Object.assign(state, { jobs, companies, stats: Array.isArray(data.stats) ? data.stats : [], skills: Array.isArray(data.skills) ? data.skills : [], sources, segments: staticData.segments || [], cities: staticData.cities || [], playbooks: staticData.playbooks || [], categories: staticData.categories || [], services: staticData.services || [], candidateTypes: staticData.candidateTypes || [], noticeBoard: staticData.noticeBoard || [], legalSections: staticData.legalSections || [], legalLinks: staticData.legalLinks || [], contactUs: staticData.contactUs, seekerCenter: liveSeekerCenter(), employerCenter: liveEmployerCenter(jobs, companies, sources), updatedAt: data.updatedAt || "" });
  state.selectedId = options.keepSelection && jobs.some(job => job.id === state.selectedId) ? state.selectedId : jobs[0]?.id || null;
  renderAll();
  setRoute(routeFromLocation(), { focusHash: options.focusHash !== false });
}

function liveParams() {
  const params = new URLSearchParams({ limit: "80" });
  if (keywordInput.value.trim()) params.set("keyword", keywordInput.value.trim());
  if (citySelect.value) params.set("city", citySelect.value);
  return params;
}

async function loadLiveJobs(options = {}) {
  if (!baseData) return;
  if (options.navigate) navigateRoute(options.navigate);
  const title = $("#result-title");
  if (title) title.textContent = "正在搜索实时职位...";
  if (liveSearchAbort) liveSearchAbort.abort();
  const controller = new AbortController();
  liveSearchAbort = controller;
  try {
    const response = await fetch(`${liveDataUrl}?${liveParams()}`, { signal: controller.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (controller.signal.aborted) return;
    if (!data.jobs?.length && !data.companies?.length) applyDataset(noDataState(new Error("暂无数据"), data.sources || []), { keepSelection: true, focusHash: false });
    else applyDataset(data, { keepSelection: true, focusHash: false });
  } catch (error) {
    if (error.name === "AbortError") return;
    console.warn("Live recruitment source unavailable", error);
    applyDataset(noDataState(error), { focusHash: false });
  }
}

function scheduleLiveSearch(options = {}) {
  clearTimeout(liveSearchTimer);
  liveSearchTimer = setTimeout(() => loadLiveJobs(options), options.delay ?? 450);
}

function openPublishModal() {
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  $("#publish-feedback").textContent = "";
  publishForm.querySelector("input[name='title']").focus();
}

function closePublishModal() {
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
}

function fillForm(form, data) {
  Object.entries(data || {}).forEach(([key, value]) => { const field = form.elements[key]; if (field) field.value = Array.isArray(value) ? value.join(", ") : value; });
}

function openResumeModal() {
  fillForm(resumeForm, state.resume);
  $("#resume-feedback").textContent = "";
  resumeModal.classList.add("open");
  resumeModal.setAttribute("aria-hidden", "false");
  resumeForm.querySelector("input[name='name']").focus();
}

function closeResumeModal() {
  resumeModal.classList.remove("open");
  resumeModal.setAttribute("aria-hidden", "true");
}

function openCompanyProfileModal() {
  fillForm(companyProfileForm, state.companyProfile);
  $("#company-profile-feedback").textContent = "";
  companyProfileModal.classList.add("open");
  companyProfileModal.setAttribute("aria-hidden", "false");
  companyProfileForm.querySelector("input[name='name']").focus();
}

function closeCompanyProfileModal() {
  companyProfileModal.classList.remove("open");
  companyProfileModal.setAttribute("aria-hidden", "true");
}

function openChatModal(jobId) {
  const job = jobById(jobId);
  if (!job) return;
  state.chatTargetId = job.id;
  if (!state.chatThreads[job.id]) state.chatThreads[job.id] = [];
  $("#chat-title").textContent = `与 ${job.company} 沟通`;
  $("#chat-subtitle").textContent = `${job.title} · ${job.city} · ${job.salary}`;
  renderChatThread(job);
  chatModal.classList.add("open");
  chatModal.setAttribute("aria-hidden", "false");
  chatInput.focus();
}

function closeChatModal() {
  chatModal.classList.remove("open");
  chatModal.setAttribute("aria-hidden", "true");
  state.chatTargetId = null;
}

function renderChatThread(job) {
  const thread = state.chatThreads[job.id] || [];
  const intro = thread.length ? "" : `<div class="chat-message recruiter"><strong>${esc(job.contact || "招聘方")}</strong><p>${esc(`你好，我这边是${job.company}，正在招聘${job.title}。可以先发你的核心经验、到岗时间和期望薪资。`)}</p></div>`;
  chatThread.innerHTML = `${intro}${thread.map(item => `<div class="chat-message ${item.from === "me" ? "me" : "recruiter"}"><strong>${item.from === "me" ? "我" : esc(job.contact || "招聘方")}</strong><p>${esc(item.text)}</p><time>${esc(item.time)}</time></div>`).join("")}`;
  chatThread.scrollTop = chatThread.scrollHeight;
}

function renderCompanyDetail(company) {
  if (!company) { companyDetail.innerHTML = `<div class="empty">暂无数据：当前实时数据源没有返回该企业。</div>`; return; }
  const jobs = visibleJobs().filter(job => job.company === company.name);
  const salaryText = unique(jobs.map(job => job.salary).filter(value => value && value !== "面议")).slice(0, 2).join(" / ") || "面议";
  companyDetail.innerHTML = `<div class="detail-toolbar"><a class="ghost-btn link-btn compact" href="/companies" data-route="companies">返回企业列表</a><div class="toolbar-actions"><button class="ghost-btn compact" type="button" data-company-jobs="${esc(company.name)}">查看全部在招</button><button class="ghost-btn compact" type="button" data-block-company="${esc(company.name)}">屏蔽企业</button></div></div><div class="detail-top company-detail-top"><div class="company-logo">${esc(company.industry?.slice(0, 2) || "企")}</div><div><h2 id="company-detail-title">${esc(company.name)}</h2><div class="detail-meta">${[company.verified ? "企业已认证" : company.verification || "待核验", company.city, company.industry, company.scale, company.stage].map(item => `<span class="tag">${esc(item)}</span>`).join("")}</div></div></div><p>${esc(company.focus)}</p><div class="company-kpi-grid"><article><strong>${esc(company.openings)}</strong><span>开放职位</span></article><article><strong>${esc(company.responseRate)}</strong><span>沟通回复率</span></article><article><strong>${esc(company.avgReplyTime)}</strong><span>平均回复</span></article><article><strong>${esc(salaryText)}</strong><span>薪资样例</span></article></div><div class="detail-actions"><button class="primary-btn" type="button" data-open-publish>发布同类职位</button></div><div class="detail-section"><h3>企业信息</h3><div class="job-meta">${spanList([company.verification, company.activeRecruiter, company.address, company.industry, company.scale, company.stage])}</div></div><div class="detail-section"><h3>岗位标签</h3><div class="tag-row">${(company.perks || []).map(item => `<span class="tag">${esc(item)}</span>`).join("")}</div></div><div class="detail-section"><h3>在招职位</h3>${jobs.length ? `<div class="company-job-list">${jobs.map(job => `<button type="button" data-job-id="${esc(job.id)}"><span><strong>${esc(job.title)}</strong><small>${esc([job.city, job.level, job.education, job.remote, job.source].filter(Boolean).join(" · "))}</small></span><em>${esc(job.salary)}</em></button>`).join("")}</div>` : `<div class="empty">该企业暂无展示中的职位。</div>`}</div><div class="detail-section safety-note"><h3>招聘信息提示</h3><ul><li>优先查看企业认证、回复时间、招聘人数和岗位截止时间；来源未公开的字段不要当作确定承诺。</li><li>沟通前确认薪资结构、办公地点、用工方式和面试流程。</li><li>任何押金、培训费、证件扣押或异常转账都应停止沟通。</li></ul></div>`;
}

function renderCompanyDetailPage(name) {
  if (!state.companies.length) { companyDetail.innerHTML = `<div class="empty">${state.updatedAt === "连接中" ? "正在加载企业详情。" : "暂无数据：当前没有实时企业数据。"}</div>`; return; }
  renderCompanyDetail(state.blockedCompanies.has(name) ? null : state.companies.find(item => item.name === name));
}

function addPublishedJob(form) {
  const data = Object.fromEntries(new FormData(form).entries());
  const tags = data.tags.split(/[,，]/).map(tag => tag.trim()).filter(Boolean).slice(0, 5);
  const benefits = data.benefits.split(/[,，]/).map(item => item.trim()).filter(Boolean).slice(0, 5);
  const job = { id: `posted-${Date.now()}`, title: data.title.trim(), company: data.company.trim(), city: data.city.trim(), salary: data.salary.trim(), level: data.level.trim(), type: data.type, remote: data.remote, industry: data.industry.trim(), education: data.education, seniority: data.level.trim(), companyScale: "企业自填", companyStage: "招聘中", responseRate: "新发布", headcount: data.headcount.trim(), deadline: data.deadline.trim(), contact: data.contact.trim(), contactMethod: data.contactMethod.trim(), benefits, priority: "新发布", match: 99, posted: "刚刚", tags: tags.length ? tags : ["招聘中"], summary: data.summary.trim(), detail: data.detail.trim(), interviewFlow: ["在线沟通", "简历筛选", "业务面试", "Offer 沟通"], safeTips: ["平台展示职位关键信息", "沟通前核对公司与岗位", "不收取任何押金或培训费"], responsibilities: ["明确岗位目标、服务标准和核心交付", "与团队一起推进排期、质量和反馈闭环", "持续沉淀工作流程、经验文档和复盘结论"], requirements: ["具备相关岗位经验，能独立拆解任务并稳定交付", "熟悉岗位标签中的核心能力或行业流程", "沟通清晰，能与业务、客户或协作团队高效配合"] };
  state.publishedJobs.unshift(job);
  persistPublishedJobs();
  state.jobs.unshift(job);
  const existing = state.companies.find(company => company.name === job.company);
  if (existing) existing.openings += 1;
  else state.companies.unshift({ name: job.company, city: job.city, openings: 1, focus: job.summary, industry: job.industry, scale: "企业自填", stage: "新入驻", responseRate: "新发布", address: `${job.city}招聘中`, perks: benefits.slice(0, 3), verified: false, verification: "企业待核验", activeRecruiter: "招聘负责人在线", avgReplyTime: "新发布" });
  keywordInput.value = "";
  citySelect.value = "";
  typeSelect.value = "";
  salarySelect.value = "";
  experienceSelect.value = "";
  educationSelect.value = "";
  sortSelect.value = "match";
  state.filters = { keyword: "", city: "", type: "", salary: "", experience: "", education: "", tag: "", sort: "match" };
  state.selectedId = job.id;
  renderAll();
  form.reset();
  $("#publish-feedback").textContent = "已发布到职位列表";
  setTimeout(() => { closePublishModal(); navigateJobDetail(job.id); }, 650);
}

function saveResume(form) {
  state.resume = Object.fromEntries(new FormData(form).entries());
  localStorage.setItem("resume-profile", JSON.stringify(state.resume));
  $("#resume-feedback").textContent = `已保存，简历完善度 ${completion(state.resume, resumeFields)}%`;
  renderAll();
}

function saveCompanyProfile(form) {
  state.companyProfile = Object.fromEntries(new FormData(form).entries());
  localStorage.setItem("company-profile", JSON.stringify(state.companyProfile));
  const name = filled(state.companyProfile.name);
  if (name) {
    const existing = state.companies.find(company => company.name === name);
    const profileCompany = { name, city: state.companyProfile.location || "地区未填写", openings: existing?.openings || 0, focus: state.companyProfile.summary || "企业简介待补充", industry: state.companyProfile.industry || "行业未填写", scale: state.companyProfile.scale || "规模未填写", stage: "企业自填", responseRate: "本机资料", address: state.companyProfile.location || "地址未填写", perks: ["企业自填", "招聘中"], verified: false, verification: "企业资料已保存", activeRecruiter: state.companyProfile.contact || "招聘联系人待补充", avgReplyTime: state.companyProfile.email || "邮箱待补充" };
    if (existing) Object.assign(existing, profileCompany);
    else state.companies.unshift(profileCompany);
  }
  $("#company-profile-feedback").textContent = `已保存，企业资料完善度 ${completion(state.companyProfile, companyProfileFields)}%`;
  renderAll();
}

function sendChatMessage(text) {
  const job = jobById(state.chatTargetId);
  if (!job || !filled(text)) return;
  const time = new Intl.DateTimeFormat("zh-CN", { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date());
  const thread = state.chatThreads[job.id] || [];
  thread.push({ from: "me", text: text.trim(), time });
  thread.push({ from: "recruiter", text: `${state.resume.name || "你好"}，已收到。请确认到岗时间、期望薪资和作品/简历链接，合适的话会进入下一步筛选。`, time });
  state.chatThreads[job.id] = thread;
  if (!state.candidateStages[job.id]) state.candidateStages[job.id] = "新沟通";
  persistActivity();
  renderChatThread(job);
  renderDetail(job);
  renderDashboards();
}

function toggleBlockCompany(name) {
  state.blockedCompanies.has(name) ? state.blockedCompanies.delete(name) : state.blockedCompanies.add(name);
  persistActivity();
  renderAll();
  if (state.blockedCompanies.has(name)) navigateRoute("jobs");
}

document.addEventListener("click", event => {
  const routeLink = event.target.closest("a[data-route]");
  const jobButton = event.target.closest("[data-job-id]");
  const companyButton = event.target.closest("[data-company]");
  const companyJobsButton = event.target.closest("[data-company-jobs]");
  const tagButton = event.target.closest("[data-tag]");
  const saveButton = event.target.closest("[data-save]");
  const applyButton = event.target.closest("[data-apply]");
  const themeButton = event.target.closest("[data-theme]");
  const keywordButton = event.target.closest("[data-keyword]");
  const chatButton = event.target.closest("[data-open-chat]");
  const blockCompanyButton = event.target.closest("[data-block-company]");
  if (routeLink) { event.preventDefault(); navigateRoute(routeLink.dataset.route, routeLink.hash); return; }
  if (companyJobsButton) { keywordInput.value = companyJobsButton.dataset.companyJobs; citySelect.value = ""; typeSelect.value = ""; salarySelect.value = ""; experienceSelect.value = ""; educationSelect.value = ""; sortSelect.value = "match"; state.filters = { keyword: "", city: "", type: "", salary: "", experience: "", education: "", tag: "", sort: "match" }; syncFilters(); navigateRoute("jobs"); scheduleLiveSearch(); return; }
  if (jobButton) { navigateJobDetail(jobButton.dataset.jobId); return; }
  if (companyButton) { navigateCompanyDetail(companyButton.dataset.company); return; }
  if (tagButton) { state.filters.tag = state.filters.tag === tagButton.dataset.tag ? "" : tagButton.dataset.tag; keywordInput.value = tagButton.dataset.tag; syncFilters(); navigateRoute("jobs"); scheduleLiveSearch(); return; }
  if (keywordButton) { state.filters.tag = ""; keywordInput.value = keywordButton.dataset.keyword; syncFilters(); navigateRoute("jobs"); scheduleLiveSearch(); return; }
  if (saveButton) { const id = saveButton.dataset.save; state.saved.has(id) ? state.saved.delete(id) : state.saved.add(id); persistSets(); renderDetail(state.jobs.find(job => job.id === id)); renderDashboards(); }
  if (applyButton) { const id = applyButton.dataset.apply; state.applied.add(id); if (!state.candidateStages[id]) state.candidateStages[id] = "简历筛选"; persistSets(); renderDetail(state.jobs.find(job => job.id === id)); renderDashboards(); }
  if (chatButton) { openChatModal(chatButton.dataset.openChat); return; }
  if (blockCompanyButton) { toggleBlockCompany(blockCompanyButton.dataset.blockCompany); return; }
  if (themeButton) setTheme(themeButton.dataset.theme);
  if (event.target.closest("[data-open-publish]")) openPublishModal();
  if (event.target.closest("[data-open-resume]")) openResumeModal();
  if (event.target.closest("[data-open-company-profile]")) openCompanyProfileModal();
  if (event.target.closest("[data-close-publish]") || event.target === modal) closePublishModal();
  if (event.target.closest("[data-close-resume]") || event.target === resumeModal) closeResumeModal();
  if (event.target.closest("[data-close-company-profile]") || event.target === companyProfileModal) closeCompanyProfileModal();
  if (event.target.closest("[data-close-chat]") || event.target === chatModal) closeChatModal();
});

document.addEventListener("change", event => {
  const stageSelect = event.target.closest("[data-stage]");
  if (!stageSelect) return;
  state.candidateStages[stageSelect.dataset.stage] = stageSelect.value;
  persistActivity();
  renderDashboards();
});

document.addEventListener("keydown", event => { const companyTarget = event.target.closest?.("[data-company]"); if ((event.key === "Enter" || event.key === " ") && companyTarget) { event.preventDefault(); navigateCompanyDetail(companyTarget.dataset.company); } if (event.key === "Escape") { if (modal.classList.contains("open")) closePublishModal(); if (resumeModal.classList.contains("open")) closeResumeModal(); if (companyProfileModal.classList.contains("open")) closeCompanyProfileModal(); if (chatModal.classList.contains("open")) closeChatModal(); } });
$("#search-form").addEventListener("submit", event => { event.preventDefault(); syncFilters(); loadLiveJobs({ navigate: "jobs" }); });
$("#clear-filters").addEventListener("click", () => { keywordInput.value = ""; citySelect.value = ""; typeSelect.value = ""; salarySelect.value = ""; experienceSelect.value = ""; educationSelect.value = ""; sortSelect.value = "match"; state.filters = { keyword: "", city: "", type: "", salary: "", experience: "", education: "", tag: "", sort: "match" }; syncFilters(); loadLiveJobs(); });
publishForm.addEventListener("submit", event => { event.preventDefault(); addPublishedJob(event.currentTarget); });
resumeForm.addEventListener("submit", event => { event.preventDefault(); saveResume(event.currentTarget); });
companyProfileForm.addEventListener("submit", event => { event.preventDefault(); saveCompanyProfile(event.currentTarget); });
chatForm.addEventListener("submit", event => { event.preventDefault(); sendChatMessage(chatInput.value); chatInput.value = ""; });
[keywordInput, citySelect, typeSelect, salarySelect, experienceSelect, educationSelect, sortSelect].forEach(input => ["input", "change"].forEach(type => input.addEventListener(type, () => { syncFilters(); scheduleLiveSearch(); })));
window.addEventListener("popstate", () => setRoute(routeFromLocation(), { focusHash: true }));
setTheme(localStorage.getItem(themeStorageKey) || defaultTheme);
setRoute(routeFromLocation(), { focusHash: false });

fetch(localDataUrl).then(response => response.json()).then(data => {
  baseData = { ...data, jobs: [], companies: [], stats: [], skills: [], seekerCenter: null, employerCenter: null };
  applyDataset({ ...data, live: true, jobs: [], companies: [], skills: [], stats: [{ value: "实时", label: "正在连接公开招聘数据源", note: "加载中" }], sources: [{ title: "正在连接实时职位源", url: "#jobs" }], updatedAt: "连接中" }, { focusHash: false });
  loadLiveJobs({ initial: true });
});

import { spawn, spawnSync } from "node:child_process";
import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();
const chrome = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const outDir = join(root, "screenshots");
const port = Number(process.env.PORT || 4174);
const checks = [{ name: "desktop-home", size: "1440,900", path: "/" }, { name: "tablet-jobs", size: "900,900", path: "/jobs" }, { name: "mobile-contact", size: "390,844", path: "/contact" }];

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { cwd: root, encoding: "utf8", ...options });
  if (result.status !== 0) throw new Error(`${command} failed\n${result.stderr || result.stdout}`);
  return result;
}

async function screenshot(path, size, route = "/") {
  run(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--window-size=${size}`, "--virtual-time-budget=2500", `--screenshot=${path}`, `http://127.0.0.1:${port}${route}`]);
}

await mkdir(outDir, { recursive: true });
const server = spawn(process.execPath, ["server.mjs"], { cwd: root, stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, HOST: "127.0.0.1", PORT: String(port) } });
await new Promise((resolve, reject) => {
  let stderr = "";
  const timer = setTimeout(() => reject(new Error("local server did not start")), 5000);
  server.stderr.on("data", data => { stderr += String(data); });
  server.stdout.on("data", data => {
    if (String(data).includes("running")) {
      clearTimeout(timer);
      resolve();
    }
  });
  server.on("exit", code => reject(new Error(`local server exited with ${code}\n${stderr}`)));
});

try {
  const html = await readFile(join(root, "index.html"), "utf8");
  const css = await readFile(join(root, "styles.css"), "utf8");
  const app = await readFile(join(root, "app.js"), "utf8");
  const serverSource = await readFile(join(root, "server.mjs"), "utf8");
  const data = JSON.parse(await readFile(join(root, "data/jobs.json"), "utf8"));
  const dataText = JSON.stringify(data);
  const externalBrandPattern = new RegExp(["B", "OSS"].join("") + "|zhi" + "pin", "i");
  if ([html, css, app, dataText].some(text => externalBrandPattern.test(text))) throw new Error("external recruitment brand should not be visible or referenced");
  if (!html.includes("星聘网") || !html.includes("远程出海") || !html.includes("AI 新职业")) throw new Error("index.html does not contain focused remote/outbound/AI recruitment branding");
  if (!html.includes("<h1>远程出海与 AI 新职业招聘平台</h1>") || html.includes("<h1>全行业直聘招聘平台</h1>")) throw new Error("hero title should use focused remote/outbound/AI positioning");
  if (html.includes("code-window") || html.includes("recruitment.js") || css.includes("code-window")) throw new Error("top-right code block should be removed");
  if (!html.includes("data-theme=\"plain\"") || !html.includes("data-theme=\"aurora\"")) throw new Error("theme picker is missing");
  if (!html.includes("1 基本信息") || !html.includes("联系方式") || !html.includes("福利标签") || !html.includes("name=\"education\"") || !html.includes("name=\"industry\"")) throw new Error("publish flow is incomplete");
  if (!html.includes("id=\"advanced-filters\"") || !html.includes("id=\"salary\"") || !html.includes("id=\"experience\"") || !html.includes("id=\"education\"") || !html.includes("id=\"sort\"")) throw new Error("mature search filters are missing");
  if (!html.includes("id=\"career-center\"") || !html.includes("id=\"employer-center\"") || !html.includes("id=\"notice-board\"")) throw new Error("job seeker or employer center is missing");
  if (!html.includes("id=\"seeker-insights\"") || !html.includes("id=\"employer-insights\"") || !css.includes(".dashboard-side") || !app.includes("renderDashboardSides")) throw new Error("career and employer pages need right-side insight panels");
  if (!html.includes("data-pages=\"home jobs\"") || !html.includes("data-route=\"jobs\"") || !html.includes("home-route-grid")) throw new Error("multi-page route layout is missing");
  if (html.includes("<aside class=\"detail-panel\"") || html.includes("id=\"job-modal\"") || !html.includes("id=\"job-detail-page\"") || !html.includes("data-pages=\"job-detail\"")) throw new Error("job detail should open as a route page");
  if (html.includes("id=\"company-modal\"") || !html.includes("id=\"company-detail-page\"") || !html.includes("data-pages=\"company-detail\"")) throw new Error("company detail should open as a route page");
  if (!html.includes("<footer class=\"site-footer\"") || !html.includes("id=\"legal-links\"") || !html.includes("id=\"contact-us\"") || !html.includes("id=\"contact-grid\"") || !html.includes("id=\"policy-grid\"")) throw new Error("legal footer, policy or contact section is missing");
  if (!html.includes("<h2>邮箱与工作时间</h2>") || html.includes("<h2>客服、企业合作与投诉反馈</h2>")) throw new Error("contact heading should be simplified");
  if (!css.includes("body.theme-plain .search-form") || !css.includes("animation:none")) throw new Error("plain theme override is missing");
  if (!css.includes("body.theme-plain .search-form{border:2px solid transparent") || !css.includes("body.theme-plain .job-card.active") || !css.includes("body.theme-plain .brand-char{background:var(--shine)")) throw new Error("plain theme flowing light effect is missing");
  if (!css.includes(".dashboard-section") || !css.includes(".flow-row") || !css.includes(".similar-list") || !css.includes(".home-route-grid") || !css.includes(".job-list{display:grid;grid-template-columns:repeat(2") || !css.includes("@media (min-width:480px) and (max-width:760px)") || !css.includes('grid-template-areas:"keyword keyword submit" "city type salary"') || !css.includes(".home-route-grid,.market-grid,.dashboard-grid,.content-grid,.content-grid.two,.category-grid,.service-grid,.playbook-grid,.company-grid,.policy-grid,.contact-grid{grid-template-columns:repeat(2")) throw new Error("mature recruitment layout styles are missing");
  if (!css.includes(".mini-field{display:flex;align-items:center;gap:8px;height:38px") || !css.includes(".role-links button{min-height:32px") || !css.includes(".market-sources a{display:inline-flex;align-items:center;min-height:30px")) throw new Error("compact controls need stable readable heights");
  if (!app.includes("job-card card-has-cells") || !app.includes("card-framed") || !css.includes(".card-has-cells:hover") || !css.includes(".card-framed:hover") || !css.includes(".job-card:not(.card-has-cells):hover") || !css.includes(".company-card.card-has-cells :is(.company-name-logo,.company-card-top strong,.company-direct-row span,.job-meta span,.tag-row .tag):hover") || !css.includes(".job-card.active{border-color:var(--line)") || !css.includes(".content-card:before,.category-card:before,.service-card:before,.playbook-card:before,.company-card:before,.policy-card:before,.contact-card:before{content:\"\";position:absolute;left:0;right:0;top:0;height:2px;background:linear-gradient(90deg")) throw new Error("inner-cell cards should keep normal outer frames and use quieter top rails");
  if (!css.includes(".search-form{position:relative;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-template-areas:") || !css.includes(".field{display:flex;flex-direction:column;gap:8px;min-width:0") || !css.includes(".field input,.field select{width:100%;min-width:0") || !css.includes("@media (max-width:420px)") || !css.includes("@media (max-width:340px)") || !css.includes(".quick-filters{display:flex;flex-wrap:wrap;gap:10px;max-height:82px;overflow:hidden")) throw new Error("search form needs mobile-safe sizing");
  if (css.includes("body.theme-plain .workspace{grid-template-columns") || css.includes("body.theme-plain .code-window{display:none}") || css.includes("body.theme-plain .market-grid{grid-template-columns")) throw new Error("plain theme must not use a separate layout");
  if (!app.includes("salaryFits") || !app.includes("renderDashboards") || !app.includes("renderNotices") || !app.includes("persistSets") || !app.includes("renderFooter") || !app.includes("renderContact") || !app.includes("renderPolicies") || !app.includes("navigateJobDetail") || !app.includes("navigateCompanyDetail") || !app.includes("renderJobDetailPage") || !app.includes("renderCompanyDetailPage") || !app.includes("renderCompanyDetail") || !app.includes("navigateRoute") || !app.includes("setRoute")) throw new Error("mature recruitment interactions are missing");
  if (!serverSource.includes("/api/live-jobs") || !serverSource.includes("remotive.com/api/remote-jobs") || !serverSource.includes("arbeitnow.com/api/job-board-api") || !serverSource.includes("sourceUrl")) throw new Error("real-time public recruitment data endpoint is missing");
  if (!app.includes("liveDataUrl") || !app.includes("loadLiveJobs") || !app.includes("scheduleLiveSearch") || !app.includes("查看原始职位") || !app.includes("noDataState") || !app.includes("暂无数据")) throw new Error("frontend must load and search real-time job data, then show no-data state when empty");
  if (app.includes("fallbackData") || app.includes("当前展示本地示例数据") || !app.includes("baseData = { ...data, jobs: [], companies: [], stats: [], skills: []")) throw new Error("local fake job/company data must not be used as fallback");
  if (!app.includes("company-name-logo") || app.includes("company.name.slice(0, 1)") || !css.includes(".company-name-logo")) throw new Error("company expansion cards must show full company names");
  if (!Array.isArray(data.sources) || data.sources.length < 4 || data.sources.some(source => !String(source.url).startsWith("#"))) throw new Error("data sources should use neutral in-page references");
  if (!Array.isArray(data.categories) || data.categories.length < 20 || data.categories.some(category => category.count !== "公开分类")) throw new Error("job category content should use neutral public category labels");
  if (!Array.isArray(data.services) || data.services.length < 6) throw new Error("platform service content is too small");
  if (!Array.isArray(data.candidateTypes) || data.candidateTypes.length < 4) throw new Error("candidate type content is missing");
  if (!Array.isArray(data.segments) || data.segments.length < 4) throw new Error("segment content is missing");
  if (Array.isArray(data.jobs) && data.jobs.length || Array.isArray(data.companies) && data.companies.length || Array.isArray(data.stats) && data.stats.length || Array.isArray(data.skills) && data.skills.length || data.seekerCenter || data.employerCenter) throw new Error("local fake recruitment data must be empty");
  if (!Array.isArray(data.noticeBoard) || data.noticeBoard.length < 3) throw new Error("notice board content is missing");
  if (!Array.isArray(data.legalLinks) || data.legalLinks.length < 5 || !data.legalLinks.some(item => item.title === "联系我们")) throw new Error("legal links are missing");
  if (data.legalLinks.some(item => !item.url || item.url === "#")) throw new Error("legal links must point to real sections");
  if (!Array.isArray(data.legalSections) || data.legalSections.length < 4 || data.legalSections.some(section => !section.id || !section.title || !section.summary || !Array.isArray(section.bullets) || !section.bullets.length)) throw new Error("legal policy sections are incomplete");
  for (const item of data.legalLinks.filter(link => link.url?.startsWith("#") && link.url !== "#contact-us")) {
    if (!data.legalSections.some(section => `#${section.id}` === item.url)) throw new Error(`legal link target missing: ${item.url}`);
  }
  if (!data.contactUs || !data.contactUs.email || !data.contactUs.hours || data.contactUs.service || data.contactUs.employer || data.contactUs.report || data.contactUs.address) throw new Error("contact us should only contain email and working hours");
  for (const check of checks) {
    const output = join(outDir, `recruitment-${check.name}.png`);
    await screenshot(output, check.size, check.path);
    const identify = run("magick", ["identify", "-format", "%[mean]", output]).stdout.trim();
    const mean = Number(identify);
    if (!Number.isFinite(mean) || mean < 5000) throw new Error(`${check.name} screenshot appears blank`);
    console.log(`${check.name}: screenshot ok (${check.size})`);
  }
  console.log(`${data.categories.length} categories, ${data.services.length} services, live jobs only`);
} finally {
  server.kill();
}

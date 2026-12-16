const KB_ARTICLES_A = [
  {
    id: "bt-install",
    title: "宝塔面板安装与首次初始化",
    cat: "bt",
    summary: "从系统准备到首次登录、端口收敛与基线记录，给出一份可以照做的安装与初始化顺序。",
    tags: ["宝塔", "Linux", "初始化", "安全组"],
    updated: "2026-11-28",
    read: 9,
    body: `
<h2>适用场景</h2>
<p>新建或收购一台 Linux 云服务器/虚拟机，准备用宝塔面板统一管理网站、PHP、数据库和文件时，先把“安装”和“首次初始化”做对。后续加固、备份与排查都建立在这个基线上。</p>

<h2>前置条件</h2>
<ul>
<li>可用的 root/管理员权限、公共 IP（或仅限内网的测试环境）。</li>
<li>云控制台的安全组/网络策略可调整；管理端口只允许可信 IP。</li>
<li>系统为宝塔当前版本支持的 Linux 发行版/内核；Windows 环境走安装包，命令与路径不同。</li>
<li>操作前快照或备份；生产环境先评估升级、改端口与换机的影响。</li>
</ul>

<div class="callout info">
  <div class="callout-title">版本与菜单以官方文档为准</div>
  <p>宝塔面板版本、安装包和控制台菜单会变化。下面给出通用顺序；具体脚本、端口与选项以官网当前安装文档为准，不要复制来源不明的“一键安装”命令。</p>
</div>

<h2>安装与初始化</h2>
<ol>
<li><strong>更新系统与时间。</strong> Debian/Ubuntu 系可先执行 <code>apt update</code> 与 <code>apt upgrade</code>；RHEL 系使用 <code>dnf</code>。确认时区与 NTP 可用，避免日志时间混乱。</li>
<li><strong>按官方方式安装。</strong> 使用官网提供的安装包/脚本，在控制台或 SSH 中执行，按提示选择端口与账户。安装前确认 SSH、80/443、面板端口不冲突。</li>
<li><strong>第一次登录。</strong> 访问 <code>http://服务器IP:面板端口</code>，设置强密码并完成初始化。若支持二次验证/登录保护，立即开启。</li>
<li><strong>收敛访问。</strong> 云安全组只放行管理 IP 到面板端口；需要网站时再放行 80/443。不要把面板端口开到所有公网 IP。</li>
<li><strong>更新面板与基础组件。</strong> 在面板更新中心检查系统/安全更新；更新前了解快照或回滚方案。</li>
<li><strong>记录基线。</strong> 保存安装版本、端口、账号策略、开放端口与备份计划，方便后续对账。</li>
</ol>

<pre class="code"><code># 示例：检查时间与待处理更新（Debian/Ubuntu 系）
timedatectl
apt update
apt list --upgradable</code></pre>

<h2>首次检查清单</h2>
<ul class="checklist">
<li>面板端口未暴露到不必要的公网；如需远程管理，已限定 IP。</li>
<li>管理员密码唯一、强度足够，已启用可用的二次验证。</li>
<li>SSH 优先密钥；root 密码登录策略符合基线。</li>
<li>面板与系统已更新；已知道当前版本与更新来源。</li>
<li>备份/恢复方式已知道，至少能找到官方说明。</li>
<li>安全组与主机防火墙的规则一致，没有“白名单”失效。</li>
</ul>

<div class="callout warn">
  <div class="callout-title">上线前先想“断网会怎样”</div>
  <p>改端口、关服务、改防火墙都可能让你自己失去访问。务必保留一个可用通道（控制台/第二会话），并先在测试机或非关键时间验证。</p>
</div>
`
  },
  {
    id: "bt-harden",
    title: "宝塔服务器安全加固清单",
    cat: "bt",
    summary: "从管理入口、SSH、Web、数据库到防火墙与补丁，整理一份可逐项执行的服务器加固清单。",
    tags: ["宝塔", "加固", "SSH", "防火墙", "MySQL"],
    updated: "2026-12-02",
    read: 12,
    body: `
<h2>核心原则</h2>
<p>缩小可攻击面、限制权限、暴露最小、让异常可观测。“改端口”只是减弱扫描命中，不能替代认证、补丁、最小权限与防火墙。面板具体菜单随版本变化，命令以当前系统为准。</p>

<h2>管理入口与账户</h2>
<ul>
<li>使用独立管理员账户，密码唯一且强度足够；开启面板支持的二次验证/登录保护。</li>
<li>将面板端口从默认值改为非标准端口，并只允许可信 IP 访问；不要把“隐藏端口”当作唯一防线。</li>
<li>关闭不用的面板功能/插件，减少认证与文件解析入口。</li>
<li>检查管理员账号与 API/Token 密钥；不要把密钥写进公开文档或前端代码。</li>
</ul>

<h2>SSH 与远程访问</h2>
<ul>
<li>优先 SSH 密钥认证，禁用或限制 root 密码登录；配置 <code>AllowUsers</code> 限定必要账户。</li>
<li>如更改 SSH 端口，先确认新端口通讯再关旧端口；保留控制台回滚通道。</li>
<li>限制跳板/转发需求，按用途配置 <code>AllowTcpForwarding</code> 等策略（由实际需求决定）。</li>
<li>关注认证日志，失败失败集中时考虑 fail2ban 等限流，但要处理误封。</li>
</ul>

<pre class="code"><code># 检查 SSH 生效配置（需 root；端口可能随配置变化）
sshd -T | grep -Ei 'permitrootlogin|passwordauthentication|allowusers'

# 检查监听端口
ss -lntup</code></pre>

<h2>Web 服务与数据库</h2>
<ul>
<li>网站使用 HTTPS，证书有效，HTTP 自动跳转；TLS 版本与套件按基线配置。</li>
<li>关闭目录列表，避免意外暴露文件；上传目录只允许必要的上传与访问，不放在可执行路径。</li>
<li>MySQL/MariaDB 默认只接受本地连接；远程数据库需明确业务理由、最小来源 IP 与最小权限。</li>
<li>应用数据库用户只授予本库必要权限，避免使用 root 连接应用；清理匿名用户与测试库。</li>
<li>PHP 生产环境关闭详细错误输出，错误日志保留；按应用需要评估禁用函数，别盲目禁用导致业务故障。</li>
</ul>

<pre class="code"><code># 检查数据库用户的主机与插件（以 MySQL/MariaDB 为例）
SELECT user, host, plugin FROM mysql.user;

# 检查 Nginx 相关配置片段（路径以安装为准）
nginx -T | grep -Ei 'server_tokens|autoindex'</code></pre>

<h2>防火墙与端口</h2>
<table>
<div class="table-wrap">
<table>
<thead><tr><th>层</th><th>作用</th><th>检查/操作</th></tr></thead>
<tbody>
<tr><td>云安全组</td><td>控制云侧网络可达性</td><td>只保留 80/443 与必要管理入口，审查旧规则</td></tr>
<tr><td>主机防火墙</td><td>控制主机端口与来源</td><td><code>ufw status verbose</code> 或 <code>firewall-cmd --list-all</code></td></tr>
<tr><td>应用/面板</td><td>控制应用内部访问</td><td>面板登录策略、应用鉴权、上传限制</td></tr>
</tbody>
</table>
</div>
</table>
<p>多层防火墙不是堆叠而是分工：云侧先拦，主机再收，应用最后校验。规则要可解释、可持久化，改动后用外部端口复测。</p>

<h2>补丁、备份与日志</h2>
<ul>
<li>建立补丁节奏：系统、面板、Web 服务器、数据库、PHP、应用依赖分别视窗口与风险处理。</li>
<li>备份加密并异地，定期验证还原；不能只做“有备份”。</li>
<li>保留认证、Web、数据库与应用日志，时间同步，关键操作可追踪。</li>
<li>关闭不需要的服务与端口，定期对照“应开/不应开”清单。</li>
</ul>

<h2>加固检查表</h2>
<div class="table-wrap">
<table>
<thead><tr><th>项目</th><th>目标</th><th>验证思路</th></tr></thead>
<tbody>
<tr><td>管理入口</td><td>仅可信 IP、强认证</td><td>安全组规则、面板登录策略、失败尝试记录</td></tr>
<tr><td>SSH</td><td>密钥为主、root 受限</td><td><code>sshd -T</code>、新会话测试</td></tr>
<tr><td>Web</td><td>HTTPS、最小暴露</td><td><code>curl -I</code>、证书/重定向、配置审查</td></tr>
<tr><td>数据库</td><td>仅本地、最小权限</td><td>连接参数、用户主机、权限查询</td></tr>
<tr><td>服务</td><td>仅需端口</td><td><code>ss -lntup</code>、防火墙规则</td></tr>
<tr><td>补丁/备份</td><td>有节奏、有验证</td><td>更新记录、备份与还原演练记录</td></tr>
</tbody>
</table>
</div>

<div class="callout warn">
  <div class="callout-title">不要为了“更安全”把自己锁出去</div>
  <p>改 SSH、防火墙与面板端口时，先准备第二会话/控制台；在旧规则仍可用时再移除旧规则。生产变更留下可回滚点。</p>
</div>
`
  },
  {
    id: "bt-site",
    title: "网站创建、PHP/MySQL 与 HTTPS",
    cat: "bt",
    summary: "从域名解析、站点根目录、数据库用户到 HTTPS 跳转，理清新站上线的常见依赖与坑。",
    tags: ["宝塔", "网站", "PHP", "MySQL", "HTTPS"],
    updated: "2026-12-05",
    read: 10,
    body: `
<h2>适用场景</h2>
<p>在宝塔面板上新建一个网站，选择 Web 服务器、PHP 版本与数据库，并配置 HTTPS。这里讲的是上线前的协调与检查，不是某个特定 CMS 的安装教程。</p>

<h2>上线前先确认</h2>
<ul>
<li>域名已解析到服务器（A/AAAA 记录正确，含 www 与非 www 的策略）。</li>
<li>服务器 80/443 端口可访问，云安全组与主机防火墙允许。</li>
<li>应用依赖的 PHP 版本/扩展、Web 服务器、数据库版本已确认。</li>
<li>有站点根目录、数据库与数据库用户；不要用 root 给应用用。</li>
<li>备份与日志已经可找，便于上线后排查。</li>
</ul>

<h2>创建站点与配置</h2>
<ol>
<li><strong>添加站点。</strong> 在面板网站管理中新建站点，填写域名、选择 Web 服务器（Nginx/Apache 按环境）、站点根目录与默认文档。</li>
<li><strong>绑定数据库。</strong> 创建业务数据库与专用用户；数据库用户主机限制在本地/应用服务器，授权仅限该库所需表与操作。</li>
<li><strong>配置 PHP。</strong> 选择与应用匹配的 PHP 版本与扩展；不要为了兼容旧应用随意降级，先评估安全与维护影响。</li>
<li><strong>写入/调整站点配置。</strong> 确保根目录、重写规则、日志路径、上传大小与静态资源策略符合应用。</li>
<li><strong>申请 HTTPS。</strong> 确认域名解析后申请证书；安装成功后开启 HTTP 到 HTTPS 跳转。</li>
<li><strong>验证。</strong> 用外部方式检查首页、关键页面、静态资源、表单提交与 HTTPS 证书链。</li>
</ol>

<pre class="code"><code># 检查 HTTP/HTTPS 响应与跳转（替换域名）
curl -I http://example.com
curl -I https://example.com

# 检查 TLS 连接与证书（可选）
openssl s_client -connect example.com:443 -servername example.com &lt;/dev/null</code></pre>

<h2>数据库与权限</h2>
<ul>
<li>字符集/排序规则按应用需求选择，涉及中文/emoji 时通常需要合适的 utf8 系列配置；具体以应用与数据库版本为准。</li>
<li>文件权限：目录通常 755、文件通常 644，所有权为 Web 运行用户；不要把整个站点设成 777。应用可能需要特定目录写权限，按文档最小化。</li>
<li>上传/缓存/会话目录只开必要权限；上传内容不要直接执行脚本。</li>
<li>数据库备份用户与应用用户分离；备份账户只给需要的 dump 权限。</li>
</ul>

<h2>HTTPS 细节</h2>
<ul>
<li>证书覆盖使用的所有域名/主机名；避免只配一个跳转到另一个证书不足的域名。</li>
<li>检查混合内容：页面引用的 HTTP 资源会被浏览器阻断或降级。</li>
<li>HSTS 只在确认所有相关子域/HTTP 兼容后再开，错误上线可能让设备难以访问。</li>
<li>证书到期监控与续期自动化；续期后验证真实生效，而不是只看状态。</li>
</ul>

<h2>常见问题</h2>
<div class="table-wrap">
<table>
<thead><tr><th>问题</th><th>常见原因</th><th>先查什么</th></tr></thead>
<tbody>
<tr><td>网站打不开</td><td>DNS/防火墙/服务未启动/端口冲突</td><td>解析、<code>ss</code>、服务状态、日志</td></tr>
<tr><td>502/504</td><td>PHP-FPM/Web 服务异常、超时、资源不足</td><td>应用日志、FPM 状态、错误日志</td></tr>
<tr><td>上传失败</td><td>大小限制、权限、扩展/目录不可写</td><td>配置、目录权限、错误日志</td></tr>
<tr><td>HTTPS 警告</td><td>证书未覆盖域名/过期/链不完整</td><td>证书、域名、链与主机名</td></tr>
</tbody>
</table>
</div>

<div class="callout tip">
  <div class="callout-title">上线后第一时间做三件事</div>
  <p>确认关键路径可用；给站点/数据库做首个可验证备份；确认日志能正常写入并看到访问记录。</p>
</div>
`
  },
  {
    id: "bt-logs",
    title: "宝塔日志、审计与异常排查",
    cat: "bt",
    summary: "认清日志来源与时间基线，按“登录、Web、数据库、系统”四条线排查异常，而不是只看一个接口。",
    tags: ["宝塔", "日志", "审计", "排查", "应急"],
    updated: "2026-12-08",
    read: 11,
    body: `
<h2>日志不能只看“面板日志”</h2>
<p>面板日志通常只能回答面板自身问题。服务器是否被尝试、网站是否被扫描、数据库是否异常，还需要系统、SSH、Web 服务器、数据库与应用日志。先建立“时间 + 主体 + 动作”的视角。</p>

<h2>常见日志来源</h2>
<div class="table-wrap">
<table>
<thead><tr><th>对象</th><th>典型内容</th><th>位置/获取</th></tr></thead>
<tbody>
<tr><td>面板</td><td>登录、操作、插件/站点变更</td><td>面板自身日志/安全页（路径随版本）</td></tr>
<tr><td>系统/SSH</td><td>认证、sudo、服务与内核事件</td><td><code>/var/log/auth.log</code> 或 <code>/var/log/secure</code> 等，发行版不同</td></tr>
<tr><td>Web 服务器</td><td>访问状态、UA、IP、错误</td><td>Nginx/Apache access/error 日志，路径可配置</td></tr>
<tr><td>数据库</td><td>连接、慢查询、错误、审计（若启用）</td><td>数据库错误/慢查询日志，配置决定</td></tr>
<tr><td>应用</td><td>业务错误、异常登录、业务审计</td><td>应用日志/框架日志，需设计与保留</td></tr>
</tbody>
</table>
</div>
<div class="callout info">
  <div class="callout-title">路径不是恒定值</div>
  <p>发行版、包来源、容器化与面板自定义配置都会改变日志路径。以当前配置与 <code>journalctl</code>/服务状态为准，不要死记一条路径。</p>
</div>

<h2>时间同步与保留</h2>
<ul>
<li>确认 NTP/chrony 工作，跨主机/跨服务的时间差会毁掉关联。</li>
<li>决定保留期限与存储位置；日志可能包含敏感信息，访问受限。</li>
<li>关键日志防止被应用/运维误删；轮转与备份要可解释。</li>
<li>能集中收集时，建立统一时间戳、格式与检索方式；没有 SIEM 也可以先做规范化与定期抽查。</li>
</ul>

<h2>异常排查顺序</h2>
<ol>
<li><strong>确定时间窗与事件。</strong> 用户报告/告警发生在什么时间？先对齐时区与时间。</li>
<li><strong>看认证。</strong> 登录成功/失败、来源 IP/账号、是否异常时间/地点、是否有新账户或密钥。</li>
<li><strong>看 Web 请求。</strong> 异常 401/403/5xx、扫描路径、参数异常、上传文件、频率突增。</li>
<li><strong>看数据库/应用。</strong> 连接数、慢查询、错误、意外写入/删除、数据导出。</li>
<li><strong>看系统。</strong> 新进程/服务/计划任务/端口/文件变更、资源异常、配置被改。</li>
<li><strong>形成证据与假设。</strong> 记录命令、时间、结果；区分“可疑”与“已确认”，不要下结论太快。</li>
</ol>

<pre class="code"><code># 示例：查看认证相关日志与最近登录（发行版差异较大）
tail -n 200 /var/log/auth.log
last -n 20

# 查看 Web 访问中的 401/403/5xx（路径按配置调整）
grep -E ' (401|403|500|502|503|504) ' /var/log/nginx/access.log | tail -n 100</code></pre>

<h2>需要提醒</h2>
<ul>
<li>扫描/探测不等于入侵；大量 404 可能是扫描，也可能正常爬取/业务请求。要结合来源、账号、成功状态与后续动作。</li>
<li>日志缺失不代表“没发生”；可能被覆盖、未开启或被清理。</li>
<li>怀疑入侵时，先保全证据（复制日志、记录时间/命令），再决定隔离与处置；不要在未记录情况下清场。</li>
<li>面板/应用可能有自己的数据库与文件，排查范围要包括应用层，不只系统层。</li>
</ul>

<div class="callout warn">
  <div class="callout-title">应急时先做“止血还是取证”的权衡</div>
  <p>隔离主机/账户可能切断攻击者，也可能破坏证据或影响业务。按应急预案与授权决定，先保全关键日志与现状，再行动。</p>
</div>
`
  },
  {
    id: "bt-backup",
    title: "宝塔备份、恢复与演练",
    cat: "bt",
    summary: "备份的价值来自还原。把网站、数据库、配置与证书纳入范围，并定期做一次真实演练。",
    tags: ["宝塔", "备份", "恢复", "演练", "数据安全"],
    updated: "2026-12-10",
    read: 10,
    body: `
<h2>先定义“备份什么”</h2>
<ul>
<li><strong>网站文件</strong>：代码、上传、配置、模板；区分代码与用户数据。</li>
<li><strong>数据库</strong>：业务数据、结构/示例/例/触发器/事件等（按数据库与需求）。</li>
<li><strong>面板与环境</strong>：面板配置、Web/PHP/数据库配置、cron/任务、证书/密钥（按必要与敏感度）。</li>
<li><strong>应用数据</strong>：对象存储/附件/搜索索引等外部数据，别只备份本地文件。</li>
</ul>

<div class="callout warn">
  <div class="callout-title">证书与密钥单独处理</div>
  <p>证书可通常重新申请，私钥与其他密钥是机密。备份应加密、访问受限，并明确恢复时密钥放在哪里。</p>
</div>

<h2>3-2-1 与恢复指标</h2>
<ul>
<li><strong>3</strong> 份数据副本，<strong>2</strong> 种不同介质，<strong>1</strong> 份异地/离线。</li>
<li>明确 <strong>RPO</strong>（可接受的数据损失）与 <strong>RTO</strong>（可接受的恢复时间），再决定频率与工具。</li>
<li>生产备份与测试/隔离环境分开；备份不能放在和源数据完全相同的磁盘/系统上。</li>
<li>备份要可验证：校验/完整性、可读性、还原演练。</li>
</ul>

<h2>常见备份方式</h2>
<ol>
<li><strong>面板备份</strong>：利用面板的网站/数据库/环境备份功能，适合日常与便捷恢复；理解其包含范围与权限。</li>
<li><strong>数据库转储</strong>：用数据库工具导出逻辑备份，适合版本/迁移与单库恢复。</li>
<li><strong>文件归档</strong>：压缩站点目录/必要数据，注意一致性与排除项。</li>
<li><strong>基础设施/快照</strong>：云平台快照适合整体回滚，但不等于应用层逻辑备份，需理解其限制。</li>
</ol>

<pre class="code"><code># 示例：MySQL/MariaDB 逻辑备份（替换库名/账户）
# --single-transaction 通常适合 InnoDB；涉及 MyISAM 等需评估一致性
mysqldump --single-transaction --routines --triggers --events -u backup_user -p dbname &gt; dbname.sql

# 示例：站点文件归档（替换路径；排除缓存/日志等不必要内容）
tar -czf website.tar.gz -C /path/to/site .

# 示例：加密归档（会提示设置密码）
gpg --symmetric --cipher-algo AES256 website.tar.gz</code></pre>

<h2>恢复演练</h2>
<ol>
<li>在隔离/测试环境准备还原目标，不要直接覆盖生产。</li>
<li>按真实流程还原：配置 → 文件 → 数据库 → 应用启动 → 关键业务检查。</li>
<li>校验数据量/关键记录/索引/权限/上传目录，确认应用可正常读写。</li>
<li>记录耗时、问题与修正；把结果写入备份策略。</li>
<li>至少按预定频率演练；人员变更时重新授权与培训。</li>
</ol>

<h2>常见坑</h2>
<div class="table-wrap">
<table>
<thead><tr><th>坑</th><th>后果</th><th>改进</th></tr></thead>
<tbody>
<tr><td>备份与数据同机/同盘</td><td>机房/磁盘事件同时丢失</td><td>异地/离线/不同介质</td></tr>
<tr><td>从未还原</td><td>备份损坏/不完整才发现</td><td>定期演练与校验</td></tr>
<tr><td>数据库与文件时间不一致</td><td>应用数据不匹配</td><td>一致性窗口/停写或事务化备份</td></tr>
<tr><td>备份含明文凭据</td><td>泄露扩大影响</td><td>加密、权限、最小化、密钥分离</td></tr>
<tr><td>无监控/无失败通知</td><td>静默失败</td><td>任务状态、大小/校验、告警</td></tr>
</tbody>
</table>
</div>

<div class="callout tip">
  <div class="callout-title">最小可用目标</div>
  <p>能明确备份什么、多久、存在哪里、谁负责、如何还原、最近一次演练结果。缺任何一条，都当作未完成。</p>
</div>
`
  },
  {
    id: "sec-basics",
    title: "网络安全基础：CIA、威胁建模与攻击面",
    cat: "fund",
    summary: "用资产、数据流与信任边界理解安全需求，建立从“知道有风险”到“知道先修什么”的基础。",
    tags: ["基础", "威胁建模", "攻击面", "CIA"],
    updated: "2026-11-16",
    read: 8,
    body: `
<h2>安全是需求，不是工具清单</h2>
<p>同样是一台服务器，因数据、用户和业务不同，安全重点也不同。先问：保护什么、从谁来、需要什么程度的机密性/完整性/可用性、失守代价是什么。工具只在控制落地时才有价值。</p>

<h2>CIA 三元组</h2>
<div class="table-wrap">
<table>
<thead><tr><th>需求</th><th>含义</th><th>常见问题</th></tr></thead>
<tbody>
<tr><td>机密性</td><td>未授权者无法获取</td><td>泄露、弱认证、传输/存储加密不足、过度权限</td></tr>
<tr><td>完整性</td><td>数据/代码/配置未被未授权篡改</td><td>注入、文件上传、配置漂移、签名/校验缺失</td></tr>
<tr><td>可用性</td><td>授权用户可按需使用</td><td>DDoS、故障、错误配置、备份不可恢复</td></tr>
</tbody>
</table>
</div>
<p>现实中还常考虑真实性、不可否认、隐私、供应链信任等；具体取决于业务与合规要求。</p>

<h2>威胁建模的基本顺序</h2>
<ol>
<li><strong>资产与数据</strong>：有哪些系统、数据、凭据、备份、对外接口？数据分类与流向。</li>
<li><strong>架构与信任边界</strong>：用户、应用、数据库、网络、云服务、运维通道之间的信任假设。</li>
<li><strong>数据流</strong>：数据从哪里来、经过哪些组件、到哪里去、在哪里存储/处理。</li>
<li><strong>进入点</strong>：公网入口、API、管理接口、文件上传、依赖/供应链、人员、物理/云控制台。</li>
<li><strong>威胁</strong>：谁想做什么（犯罪/竞争/内部/供应链/意外），能利用什么。可按 STRIDE 思考：欺骗、篡改、否认、信息泄露、拒绝服务、权限提升。</li>
<li><strong>控制与残留风险</strong>：已有控制、缺口、缓解措施、剩余风险与负责人/复核。</li>
</ol>

<div class="callout tip">
  <div class="callout-title">一次小范围建模就够用</div>
  <p>不用从零画完整架构。选一个关键业务流程，画数据流与信任边界，列出 5-10 个威胁与控制，比泛泛清单更有用。</p>
</div>

<h2>攻击面 vs 暴露面</h2>
<ul>
<li><strong>攻击面</strong>是可能被利用的入口与功能集合（接口、上传、认证、API、依赖）。</li>
<li><strong>暴露面</strong>是这些入口在当前网络/配置下的可达性与可见性（端口、域名、权限）。</li>
<li>减少攻击面：关掉不需要的功能/端口/账户；减少暴露面：限制可达范围、隐藏不必要细节。两者都不是唯一控制。</li>
</ul>

<h2>安全原则</h2>
<ul>
<li><strong>最小权限</strong>：身份/服务/应用只做必要的事。</li>
<li><strong>默认拒绝</strong>：不显式允许就拒绝，尤其网络与接口。</li>
<li><strong>纵深防御</strong>：多层控制，避免单点失效。</li>
<li><strong>失败关闭/可预测</strong>：异常时按设计拒绝或降级，而不是意外放行。</li>
<li><strong>数据最小化</strong>：不收集、不保存不必要的数据。</li>
<li><strong>可审计与可恢复</strong>：记录关键行为，能恢复与验证。</li>
</ul>

<h2>自查入口</h2>
<ul class="checklist">
<li>能否列出主要资产、数据与对外入口？</li>
<li>认证/授权是否按最小权限，是否有共享账户？</li>
<li>传输/存储加密、密钥与凭据存放是否合理？</li>
<li>补丁、备份、日志、监控是否有节奏与证据？</li>
<li>误删/误配置/供应链变更是否有检测与恢复？</li>
</ul>
`
  },
  {
    id: "sec-risk",
    title: "漏洞与风险：CVSS、攻击路径与修复优先级",
    cat: "fund",
    summary: "漏洞分数不等于业务风险。把暴露、可利用性、数据影响与补丁条件结合起来判断。",
    tags: ["漏洞", "CVSS", "风险", "补丁", "优先级"],
    updated: "2026-11-21",
    read: 7,
    body: `
<h2>漏洞、缺陷与风险</h2>
<p><strong>漏洞</strong>是可被利用的弱点，<strong>风险</strong>是弱点被利用后对资产/业务的可能影响。一个高分漏洞如果不可达、需要复杂条件、数据无价值，实际风险可能较低；反之，低分漏洞在关键路径上也可能很严重。判断要结合上下文。</p>

<h2>CVSS 如何用、如何不用</h2>
<ul>
<li>CVSS 提供一套评分与指标（基础/临时/环境等，版本不同口径不同），便于通信与比较。</li>
<li>它不知道你的业务：数据敏感度、暴露范围、身份要求、补丁可行性、可用性影响都要补充。</li>
<li>不要把“分数高”当作“立刻全局停工”，也不要用“分数低”跳过关键系统。</li>
<li>记录依据：哪些指标来自实测/配置/情报，哪些是假设。</li>
</ul>

<h2>攻击路径比单点漏洞更重要</h2>
<p>漏洞需要链路才能产生业务影响：入口 → 身份/权限 → 目标数据/功能 → 影响。同一漏洞在隔离系统与可达核心系统之间差别很大。</p>
<div class="table-wrap">
<table>
<thead><tr><th>环节</th><th>要问的问题</th><th>可能控制</th></tr></thead>
<tbody>
<tr><td>可达性</td><td>谁能到达？互联网/内网/供应链？</td><td>网络分段、访问控制、WAF/边界（辅助）</td></tr>
<tr><td>利用条件</td><td>需认证/用户交互/特殊配置？</td><td>修复、功能关闭、条件限制</td></tr>
<tr><td>权限影响</td><td>能做什么、能触及什么数据？</td><td>最小权限、隔离、监控</td></tr>
<tr><td>业务影响</td><td>数据/可用性/合规/声誉？</td><td>备份、容险、应急、业务连续性</td></tr>
</tbody>
</table>
</div>

<h2>优先级判断因素</h2>
<ul>
<li>互联网可达性与身份要求（未认证/低权限/需要用户交互）。</li>
<li>是否已知被实际利用/存在野外利用情报。</li>
<li>数据与功能的敏感度与影响范围。</li>
<li>补丁/缓解成熟度、可用性与依赖关系。</li>
<li>是否存在已控制的替代缓解（网络隔离、禁用功能、WAF 规则等）。</li>
</ul>

<div class="callout warn">
  <div class="callout-title">临时缓解不是永久修复</div>
  <p>WAF、禁用功能、网络限制可以降低风险，但可能不完整、会误报且会失效。要记录责任人、到期时间与最终修复计划。</p>
</div>

<h2>修复与验证</h2>
<ol>
<li>确认受影响组件/版本/配置与暴露面，形成清单。</li>
<li>评估修复方案：升级、配置、移除功能、隔离；评估业务影响。</li>
<li>在测试环境验证；生产按变更窗口执行，保留回滚。</li>
<li>验证补丁/配置生效，重新扫描或测试（授权范围内）。</li>
<li>更新资产/风险登记，关闭或转为受控例外。</li>
</ol>

<h2>记录建议</h2>
<p>发现、证据、受影响范围、风险判断、修复、验证、复查时间。只写“已打补丁”不够，要说明版本、范围与验证方式。</p>
`
  },
  {
    id: "sec-compliance",
    title: "等保与合规：从要求到整改证据",
    cat: "fund",
    summary: "等保不是把截图堆在一起。先明确范围与等级，再用可复核证据对应安全要求与整改闭环。",
    tags: ["等保", "合规", "证据", "整改", "测评"],
    updated: "2026-12-11",
    read: 10,
    body: `
<h2>先理解“等保”是什么</h2>
<p>信息安全等级保护（等保）要求按系统重要程度分级，落实安全要求并接受测评/整改/验收与持续运维。常用基本要求标准为 GB/T 22239-2019（等保 2.0），具体等级、范围、适用与测评方式以项目/主管部门/测评机构要求为准。</p>
<p>合规不是一次性“过关”，而是控制持续生效：配置变更、补丁、账号、备份、日志都会影响结论。</p>

<h2>范围与等级先行</h2>
<ul>
<li>哪些系统/数据/服务/供应商在范围内？边界在哪里？</li>
<li>分级依据是什么（业务重要性、数据敏感度、影响范围）？</li>
<li>现有控制、缺口与责任人；谁批准例外/期限？</li>
<li>云/外包/第三方责任与证据如何获取？</li>
</ul>

<h2>要求与证据的对应</h2>
<p>把标准要求拆成“可检查的行为/配置/记录”，再准备证据。证据应能回答：谁做的、什么时候、在哪、怎么验证、是否持续。</p>
<div class="table-wrap">
<table>
<thead><tr><th>关注领域</th><th>常见检查点</th><th>证据示例</th></tr></thead>
<tbody>
<tr><td>账号与权限</td><td>账户生命周期、最小权限、特权管理</td><td>账户清单、权限策略、审批/变更记录</td></tr>
<tr><td>通信与边界</td><td>网络分段、访问控制、传输加密</td><td>网络图、规则、策略、TLS 检查</td></tr>
<tr><td>系统与应用</td><td>基线、补丁、配置、日志</td><td>基线/配置、补丁记录、扫描与整改</td></tr>
<tr><td>数据</td><td>分类、加密、备份、访问控制</td><td>数据清单、加密/备份记录、恢复演练</td></tr>
<tr><td>审计与响应</td><td>日志留存、监控、事件响应</td><td>日志策略、告警/记录、演练/报告</td></tr>
<tr><td>管理与运维</td><td>制度、培训、变更、第三方</td><td>制度、培训/工单、供应商记录</td></tr>
</tbody>
</table>
</div>

<h2>常见推进顺序</h2>
<ol>
<li><strong>范围/等级/基线</strong>：明确边界与当前状态，形成差距清单。</li>
<li><strong>整改计划</strong>：优先级、责任人、期限、所需资源；区分立即整改与受控例外。</li>
<li><strong>实施与证据</strong>：配置/流程落地，保留可复核证据；避免只截图。</li>
<li><strong>自检/复测</strong>：按要求抽查，确认措施持续生效。</li>
<li><strong>验收/整改闭环</strong>：处理退回项，更新风险登记与运维节奏。</li>
</ol>

<h2>高频问题</h2>
<ul>
<li>账号共享/长期不用/特权过大，生命周期不清。</li>
<li>登录保护、默认口令、远程管理暴露过宽。</li>
<li>日志不全/时间不同步/留存不足/无法关联。</li>
<li>补丁与漏洞管理无责任人与验证。</li>
<li>备份没演练，恢复假设不成立。</li>
<li>第三方/云环境责任与证据不清。</li>
</ul>

<div class="callout info">
  <div class="callout-title">证据不是“贴图”</div>
  <p>配置截图可以辅助，但要有上下文：系统/版本、时间、范围、操作人、预期效果与验证方式。能复现、能持续，证据才有用。</p>
</div>

<p>具体等保等级、测评条款与整改要求，应以适用标准、项目合同与测评机构指南为准；本页只给通用方法。</p>
`
  },
  {
    id: "pt-flow",
    title: "渗透测试流程：授权、范围、复现与报告",
    cat: "pt",
    summary: "渗透测试的第一道防线是授权与边界。把方法、证据、沟通与整改闭环串起来，避免“测到了但用不了”。",
    tags: ["渗透测试", "授权", "报告", "复测"],
    updated: "2026-11-30",
    read: 11,
    body: `
<h2>先要什么</h2>
<div class="callout warn">
  <div class="callout-title">未授权访问可能违法</div>
  <p>仅在书面授权/合同明确的目标、时间、范围与方法下进行。授权要写清目标资产、禁止事项、数据处理、联系人、紧急停止条件；测试人员/客户/第三方责任各方清楚。</p>
</div>
<ul>
<li><strong>授权文件</strong>：客户/资产所有者签署，明确目标、IP/域/应用、时间窗口、允许的测试类型。</li>
<li><strong>范围与排除</strong>：排除的系统/数据/业务；生产与测试环境差异；测试账户与数据。</li>
<li><strong>通信计划</strong>：对接人、升级路径、告警/停手条件、进度与证据交接。</li>
<li><strong>合法/隐私</strong>：日志/数据保存、脱敏、留存期限、删除要求。</li>
</ul>

<h2>常见阶段</h2>
<div class="table-wrap">
<table>
<thead><tr><th>阶段</th><th>输出</th><th>注意</th></tr></thead>
<tbody>
<tr><td>范围/授权</td><td>规则、清单、时间窗</td><td>范围外不要“顺手测试”</td></tr>
<tr><td>信息收集</td><td>资产/端口/服务/应用映射</td><td>被动/主动方法需授权；避免过载</td></tr>
<tr><td>分析/漏洞评估</td><td>假设、缺口、测试计划</td><td>区分配置问题与可利用漏洞</td></tr>
<tr><td>验证/利用（必要）</td><td>最小证据、影响说明</td><td>最小必要；避免破坏/数据外泄</td></tr>
<tr><td>报告</td><td>发现、证据、风险、修复建议</td><td>可复现、可验证、可执行</td></tr>
<tr><td>复测/关闭</td><td>修复验证、残留风险</td><td>不是重新整套；清理与交接</td></tr>
</tbody>
</table>
</div>

<h2>执行中的纪律</h2>
<ul>
<li>记录时间、目标、方法/命令/参数、请求/响应、截图/输出；保留可复现性。</li>
<li>控制速率与影响；生产环境谨慎，优先非破坏性验证。</li>
<li>发现严重问题/业务影响时按预案升级/停止，避免“继续冲”。</li>
<li>不保留未授权数据；不建立未经同意的持久化/后门；测试后清理测试账户/文件/配置（按合同与授权）。</li>
<li>工具/脚本自带风险，先理解副作用；不要在生产执行破坏性/耗资源动作。</li>
</ul>

<h2>报告结构</h2>
<ol>
<li>执行摘要：范围、结论、关键风险、总体判断。</li>
<li>范围与方法：资产、时间、限制、假设。</li>
<li>发现逐项：标题、严重度/风险、证据、影响、复现/前提、修复建议、验证方式。</li>
<li>附件：截图/请求响应/日志摘录（脱敏与权限）。</li>
<li>整改路线与复测安排；区分已修复、可接受风险与未完成。</li>
</ol>

<div class="callout tip">
  <div class="callout-title">好的发现 ≠ 夸张的发现</div>
  <p>能说明“谁能利用、在什么条件下、能造成什么、如何修复/验证”，比只贴 payload 更有价值。假设要标清楚，证据要可核对。</p>
</div>

<h2>复测与收尾</h2>
<ul>
<li>按修复项验证，包含回归；确认未引入新问题/新暴露。</li>
<li>清理测试痕迹（按授权）：账户、上传、配置、工具/通道；不要删除审计证据。</li>
<li>交付与交接：报告、证据权限、残留风险、后续监控。</li>
<li>事件/发现若超出范围，暂停并升级，遵守合同与法律。</li>
</ul>
`
  },
  {
    id: "pt-recon",
    title: "信息收集与资产发现",
    cat: "pt",
    summary: "被动与主动信息收集的边界、输出与用途：把“知道有什么”转成可验证的攻击面清单。",
    tags: ["信息收集", "资产发现", "nmap", "DNS", "授权"],
    updated: "2026-12-01",
    read: 9,
    body: `
<h2>目标</h2>
<p>信息收集不是为了收集“有趣的杂项”，而是为了建立目标资产/入口/技术栈/可能入口的可验证清单，用于后续测试优先级与报告。所有主动探测都在授权范围内；被动检索也要遵守服务条款与法律。</p>

<h2>被动与主动</h2>
<div class="table-wrap">
<table>
<thead><tr><th>类型</th><th>示例</th><th>特点</th></tr></thead>
<tbody>
<tr><td>被动</td><td>WHOIS/DNS、证书透明度、公开搜索、公共资产情报</td><td>不直接触目标/很少改变目标；仍注意来源与条款</td></tr>
<tr><td>主动</td><td>端口/服务探测、爬取、参数/路径发现</td><td>更直接，可能触发告警/负载；需授权与节奏</td></tr>
</tbody>
</table>
</div>

<h2>常见步骤</h2>
<ol>
<li><strong>范围确认</strong>：域/IP/应用/云环境/排除项；是否包含 www、子域、API、管理接口。</li>
<li><strong>基础登记</strong>：域名、IP、证书/主机名、服务、归属/云商、已知技术。</li>
<li><strong>资产扩展</strong>：子域/别名/备用端口/API/公开代码/文档（合法范围内）。</li>
<li><strong>端口/服务</strong>：在授权与可接受影响下探测；识别开放端口、服务/版本、是否需要认证。</li>
<li><strong>应用映射</strong>：入口、页面、参数、认点、文件上传、API、技术组件；注意爬取/发现的负载与规则。</li>
<li><strong>形成清单</strong>：资产、暴露、可信度、下一步测试建议；标注未验证/假设。</li>
</ol>

<pre class="code"><code># 示例：DNS/基础信息（替换为授权目标）
whois example.com
dig example.com +short

# 示例：端口/服务探测（需授权；范围/速率按项目执行）
nmap -Pn -sV --top-ports 1000 example.com</code></pre>

<div class="callout warn">
  <div class="callout-title">扫描不是“无害”</div>
  <p>扫描可触发 IDS/WAF/防火墙告警，消耗资源，甚至违反云厂商/网络策略。先确认授权、范围、时间与速率；不要扫描范围外资产。</p>
</div>

<h2>资产清单建议</h2>
<ul>
<li>标识（域/IP/应用/证书）、负责人、环境（生产/测试）、数据/业务重要性。</li>
<li>暴露方式（互联网/内网/VPN/API）、认证要求、已知弱点/待测项。</li>
<li>来源与时间（被动/主动）、可信度（已验证/待验证）。</li>
<li>与业务/运维对齐，避免把测试环境当生产或反之。</li>
</ul>

<h2>输出与下一步</h2>
<ul>
<li>把“开放端口”转成“可能的服务/风险/测试点”，而不是停在端口号。</li>
<li>对高价值/高风险入口优先验证；记录假设与证据。</li>
<li>给运维/客户可操作的清单：需关闭/加固/确认的项。</li>
<li>不要把情报当最终结论；版本/配置会变化，定期更新。</li>
</ul>
`
  },
  {
    id: "pt-exploit",
    title: "漏洞验证、权限与后渗透（授权范围内）",
    cat: "pt",
    summary: "把“发现漏洞”落到影响与行动：最小验证、权限与横向的概念、清理与报告；不提供可直接使用的攻击载荷。",
    tags: ["渗透测试", "提权", "后渗透", "报告", "授权"],
    updated: "2026-12-07",
    read: 10,
    body: `
<h2>边界与目的</h2>
<p>本页讨论方法论与报告思路，不提供可直接用于入侵的载荷/逐步攻击指令。实际利用必须在授权、范围与可接受影响下进行，并由具备能力与授权的人执行。目的是证明风险、帮助修复，而不是造成破坏或数据外泄。</p>

<h2>验证原则</h2>
<ul>
<li><strong>最小证明</strong>：能说明漏洞存在与影响的最小证据/请求，优先非破坏性。</li>
<li><strong>影响可解释</strong>：能访问什么数据/功能、能否提权/横向、会造成什么业务影响。</li>
<li><strong>沟通</strong>：关键发现及时告知；需要特殊操作时先确认。</li>
<li><strong>可回滚/可清理</strong>：了解修改/创建/删除，事后还原或清理（按授权）。</li>
<li><strong>记录</strong>：时间、目标、前提、步骤摘要、结果、截图/输出；敏感数据脱敏/受控。</li>
</ul>

<h2>漏洞类型与验证视角</h2>
<div class="table-wrap">
<table>
<thead><tr><th>方向</th><th>验证关注</th><th>防御/修复重点</th></tr></thead>
<tbody>
<tr><td>注入（SQL/命令等）</td><td>输入是否进入解释器/查询；能否读/写/执行受限操作</td><td>参数化/转义上下文、最小权限、输入/输出控制</td></tr>
<tr><td>认证/会话</td><td>凭据/令牌/会话管理是否可绕过/固定/窃取</td><td>强认证、令牌安全、失效/绑定/监控</td></tr>
<tr><td>访问控制</td><td>越权/水平/垂直、未授权接口</td><td>服务端授权、默认拒绝、对象校验</td></tr>
<tr><td>文件/上传/路径</td><td>能否上传/读取/写入预期外文件/执行</td><td>扩展/MIME/大小/存储位置、执行限制</td></tr>
<tr><td>配置/信息泄露</td><td>错误/默认/暴露管理界面/敏感数据</td><td>基线、隐藏、加密、最小暴露</td></tr>
<tr><td>组件/漏洞</td><td>已知漏洞/过期组件/依赖</td><td>补丁/替换/隔离/缓解</td></tr>
</tbody>
</table>
</div>

<h2>权限与后渗透（概念）</h2>
<ul>
<li><strong>权限提升</strong>：从当前身份获得更高权限；涉及配置、权限、服务、凭据等，具体条件高度环境相关。</li>
<li><strong>横向移动</strong>：从一个系统到另一个系统；关注信任关系、凭据、网络可达性。</li>
<li><strong>持久化</strong>：维持访问的手法；测试中除非明确授权，通常不应建立持久化。</li>
<li><strong>数据访问/影响</strong>：只读取/证明必要范围，避免大规模导出/修改；按合同处理数据。</li>
</ul>

<div class="callout warn">
  <div class="callout-title">不要把“能进”当作“该做什么”</div>
  <p>即使能访问，也要遵守范围/数据最小化/停止条件。发现关键基础设施/生产数据时，优先升级与停止，评估是否继续。</p>
</div>

<h2>清理与交接</h2>
<ul>
<li>按授权清理测试账户/文件/配置/工具通道；确认没有残留权限/密钥/计划任务。</li>
<li>保留必要证据；删除/加密测试数据按合同与法律执行。</li>
<li>记录所有修改，交给运维复核；与修复/复测衔接。</li>
<li>若意外造成影响，立即停止并按应急/合同流程处理。</li>
</ul>

<h2>防御视角</h2>
<ul>
<li>最小权限与身份最小化，限制横向与特权操作。</li>
<li>补丁/配置/依赖管理，减少已知可利用面。</li>
<li>分段/网络策略/应用鉴权，降低入口与传播。</li>
<li>监控/日志/告警，关注异常认证、权限、进程/文件/网络。</li>
<li>备份与恢复演练，准备应急响应与事件通讯。</li>
</ul>
`
  },
  {
    id: "web-sqli",
    title: "SQL 注入：成因、参数化与验证",
    cat: "web",
    summary: "把数据和 SQL 指令分开。用参数化查询、最小权限与错误处理降低注入风险，并知道如何验证修复。",
    tags: ["SQL 注入", "参数化", "Web 漏洞", "防御"],
    updated: "2026-11-25",
    read: 8,
    body: `
<h2>为什么会发生</h2>
<p>应用把用户输入直接拼进 SQL 语句，数据库把输入当成语法/指令的一部分。只要输入能改变查询结构，攻击者就可能读取/修改/删除本应受限的数据，或执行数据库允许的其他操作。</p>

<h3>危险示例（概念）</h3>
<pre class="code"><code># 概念性危险写法：输入直接拼进 SQL
$sql = "SELECT id, username FROM users WHERE id = " . $_GET["id"];
$result = $conn-&gt;query($sql);</code></pre>

<h3>更安全的方向（概念）</h3>
<pre class="code"><code>// 参数化：把值当数据交给数据库，不参与SQL语法解析
$stmt = $pdo-&gt;prepare("SELECT id, username FROM users WHERE id = :id");
$stmt-&gt;execute(["id" => $id]);
$row = $stmt-&gt;fetch();</code></pre>

<div class="callout warn">
  <div class="callout-title">“过滤/转义”不是首选结论</div>
  <p>黑名单/简单转义容易漏掉上下文与编码变化。优先参数化/ORM 安全用法；对表名/列名/排序等无法参数化的部分，严格白名单。</p>
</div>

<h2>防御要点</h2>
<ul>
<li><strong>参数化查询/预处理</strong>：所有可变值都绑定；不要用字符串拼接构造 SQL。</li>
<li><strong>ORM/查询构建器</strong>：正确使用参数化接口；注意原生/拼接接口与动态排序。</li>
<li><strong>最小数据库权限</strong>：应用账户只授予必要库/表/操作，避免 DB 级破坏扩大。</li>
<li><strong>输入验证</strong>：按业务校验类型/格式/范围（辅助，不替代参数化）。</li>
<li><strong>错误处理</strong>：生产不向用户泄露 SQL/数据库错误；日志受控。</li>
<li><strong>WAF/边界</strong>：可缓解已知模式，但不是补丁/代码修复的替代。</li>
</ul>

<h2>不能参数化的部分</h2>
<ul>
<li>表名、列名、排序方向、SQL 关键字等通常由代码/配置决定，不能当绑定值。</li>
<li>用严格白名单映射；拒绝未知输入；避免用户直接传入完整片段。</li>
<li>动态功能（如多条件搜索）要逐项设计，避免“拼接剩余部分”。</li>
</ul>

<h2>验证与修复检查</h2>
<ol>
<li>定位所有拼接/原生查询：代码审查、搜索模式、依赖/历史代码。</li>
<li>确认输入来源与能否影响查询结构；列出入口与参数。</li>
<li>修复后用授权/自有环境测试正常功能与边界输入；不要对生产未授权注入。</li>
<li>检查日志/错误是否泄露；确认 DB 账户权限与备份/审计。</li>
<li>回归测试：分页、排序、筛选、导出等可能拼 SQL 的场景。</li>
</ol>

<div class="callout tip">
  <div class="callout-title">别只修一个入口</div>
  <p>同一代码模式可能出现在 API、导出、报表、后台/管理员接口。按“查询拼接”全局排查，而不是只修被报告的参数。</p>
</div>
`
  },
  {
    id: "web-xss",
    title: "XSS、CSRF 与输出编码/令牌",
    cat: "web",
    summary: "XSS 看上下文，CSRF 看请求是否需要用户同意。用输出编码、CSP、Cookie 标志与 CSRF 令牌构成组合防御。",
    tags: ["XSS", "CSRF", "CSP", "Cookie", "Web 防御"],
    updated: "2026-12-04",
    read: 10,
    body: `
<h2>XSS 的核心</h2>
<p>攻击者把可执行脚本/代码带到受害者页面，浏览器在受害者上下文中执行。影响包括会话/令牌滥用、页面伪装、钓鱼、操作冒充、数据读取（受限于同源/策略）。按来源分：反射型、存储型、DOM 型；根因都与“不可信数据进入执行上下文”有关。</p>

<h2>按上下文编码</h2>
<div class="table-wrap">
<table>
<thead><tr><th>输出位置</th><th>关键</th><th>常见错误</th></tr></thead>
<tbody>
<tr><td>HTML 正文/属性</td><td>HTML 编码/合法属性校验</td><td>只转义 &lt; 但留下引号/事件上下文</td></tr>
<tr><td>JavaScript 代码片段</td><td>JS 安全编码/JSON 编码</td><td>把用户数据嵌入 script/字符串</td></tr>
<tr><td>URL/链接</td><td>URL 编码/白名单协议</td><td>允许 javascript/data 等危险协议</td></tr>
<tr><td>CSS/样式</td><td>避免用户控制样式/严格白名单</td><td>拼进 style/expression 类上下文</td></tr>
</tbody>
</table>
</div>
<ul>
<li>使用成熟框架的自动转义/安全 API；不要为了“显示”绕过转义。</li>
<li>避免危险 sink（如 innerHTML/插入 HTML 的 API）处理不可信数据；富文本用可配置的白名单/净化库。</li>
<li>CSP 是纵深防御：限制脚本来源/内联，减少成功执行影响；从报告模式开始，别盲目上线严格策略导致业务故障。</li>
<li>Cookie：HttpOnly 限制 JS 读取（非 XSS 全部防御），Secure 传输，SameSite 按需求；Token 存储方式需结合风险。</li>
</ul>

<h2>CSRF 的核心</h2>
<p>攻击者诱使用户的浏览器向目标站点发送带用户凭据的请求（如改密/转账/删帖），服务端误认为用户本人。防御不是“看来源”这么简单，而是让状态修改请求需要服务器校验的、用户特定的令牌，并结合 SameSite/同源策略与敏感操作二次确认。</p>
<ul>
<li><strong>CSRF 令牌</strong>：会话/请求绑定，服务器校验；确保令牌不可预测、不泄露、正确失效。</li>
<li><strong>SameSite Cookie</strong>：限制跨站发送；按业务与浏览器支持权衡，不当作唯一防线。</li>
<li><strong>Origin/Referer 检查</strong>：可作为辅助，注意空值/代理/配置；不要替代令牌。</li>
<li><strong>敏感操作</strong>：二次确认/重新认证/权限校验；API 用自定义头/令牌时注意 CORS 与 CSRF 关系。</li>
<li>CORS 不是 CSRF 防线；允许宽泛来源可能带来其他风险。</li>
</ul>

<pre class="code"><code># 概念：表单包含服务端签发/绑定的 CSRF 令牌
# &lt;input type="hidden" name="csrf_token" value="..."&gt;
# 服务端：校验令牌是否与会话/请求匹配，失败则拒绝状态修改</code></pre>

<h2>验证与修复</h2>
<ul>
<li>自有/授权环境测试：不同上下文（HTML/属性/JS/URL）、存储/反射/DOM 入口；检查输出点。</li>
<li>检查所有“插入用户数据的地方”：列表、搜索、头像、评论、日志视图、错误页、富文本。</li>
<li>CSRF：验证状态修改接口是否要求令牌/同源/策略；测试跨站场景与未带令牌请求。</li>
<li>修复后回归：正常表单/批量/导出/多标签/超时/登出等场景；确认令牌生命周期。</li>
<li>统一编码/安全工具/CSP 策略，避免逐点修补带来的遗漏。</li>
</ul>

<div class="callout warn">
  <div class="callout-title">输入验证不是 XSS 修复</div>
  <p>校验可以降低风险，但输出编码/上下文处理才是“数据进入 HTML/JS/URL 时不变成代码”的关键。富文本需要更细的白名单与净化。</p>
</div>
`
  },
  {
    id: "web-hardening",
    title: "Web 服务器与应用配置加固",
    cat: "web",
    summary: "从安全响应头、TLS、上传与错误处理，到权限与依赖，建立一份可检查的 Web 运行基线。",
    tags: ["Web 安全", "基线", "HTTPS", "Headers", "配置"],
    updated: "2026-12-12",
    read: 11,
    body: `
<h2>基线思路</h2>
<p>加固不是“加一堆头”，而是减少可利用行为、明确信任边界、让异常可见。先建立基线（应有的配置与端口），再记录差异与变更；版本/架构不同，具体配置需调整并在测试环境验证。</p>

<h2>响应头与 TLS</h2>
<div class="table-wrap">
<table>
<thead><tr><th>控制</th><th>目的</th><th>注意</th></tr></thead>
<tbody>
<tr><td><code>X-Content-Type-Options: nosniff</code></td><td>减少 MIME 推断/内容类型误判</td><td>与静态/上传类型策略配合</td></tr>
<tr><td><code>Referrer-Policy</code></td><td>控制 Referer 外泄</td><td>按业务需要选择严格/平衡策略</td></tr>
<tr><td><code>X-Frame-Options</code> / <code>frame-ancestors</code></td><td>限制嵌套/点击劫持</td><td>CSP 现代方式优先，旧浏览器兼容</td></tr>
<tr><td><code>Content-Security-Policy</code></td><td>限制资源/脚本来源</td><td>应用特定；先报告模式/测试，避免内联脚本失效</td></tr>
<tr><td><code>Permissions-Policy</code></td><td>限制摄像头/麦克风/定位等</td><td>按功能需要，默认收敛</td></tr>
<tr><td>HSTS</td><td>强制 HTTPS</td><td>仅确认 HTTPS 完整/子域兼容后开；预加载需谨慎</td></tr>
</tbody>
</table>
</div>
<ul>
<li>HTTPS：有效证书、覆盖全部主机名、TLS 1.2+ 按基线，HTTP 跳转；检查证书链与过期。</li>
<li>不要为了“看起来安全”加入会破坏功能的头；CSP/WAF 规则要可回滚。</li>
</ul>

<pre class="code"><code># 示例：检查响应头（替换域名）
curl -sSI https://example.com | grep -Ei 'content-security|x-content-type|strict-transport|referrer-policy|permissions-policy'

# 示例：检查 TLS 信息（可选）
openssl s_client -connect example.com:443 -servername example.com &lt;/dev/null</code></pre>

<h2>应用与服务器配置</h2>
<ul>
<li><strong>目录列表</strong>：关闭；避免暴露文件/备份/配置。</li>
<li><strong>上传</strong>：限制类型/大小/数量，存储在非执行目录或对象存储；校验真实内容/来源；文件名/路径规范化；防止覆盖/绕过。</li>
<li><strong>方法与端口</strong>：按需限制 HTTP 方法；关闭不用的服务/端口；管理接口限制访问。</li>
<li><strong>错误页</strong>：统一友好错误，避免堆栈/路径/数据库/配置泄露。</li>
<li><strong>权限</strong>：Web 运行用户最小化；文件/目录权限符合需求；不要 777；配置/密钥不可被 Web 访问。</li>
<li><strong>会话/认证</strong>：安全 Cookie、会话生命周期、登录限流/锁定（注意误伤）、密码策略与 MFA 按风险。</li>
<li><strong>输入/输出</strong>：服务端校验、输出编码、安全的反序列化/文件解析；不信任客户端“隐藏”字段。</li>
<li><strong>依赖</strong>：跟踪组件/版本，定期扫描/更新，移除不用依赖；注意容器/镜像基础。</li>
<li><strong>秘密</strong>：不放在前端/代码/版本库；用安全配置/密钥管理；权限与轮换。</li>
<li><strong>日志/监控</strong>：访问/错误/安全事件，注意脱敏；告警与留存。</li>
</ul>

<h2>WAF 与边界</h2>
<ul>
<li>WAF 可缓解已知攻击/误报控制，但需规则维护、性能与绕过关注；不是补丁/代码修复。</li>
<li>云边界/安全组/主机防火墙分工明确；不要只依赖一个层。</li>
<li>速率/连接限制要考虑正常业务（爬虫/移动网络/重试），避免误伤。</li>
</ul>

<h2>检查清单</h2>
<ul class="checklist">
<li>HTTPS 强制、证书/链/过期监控到位。</li>
<li>关键响应头按业务上线并验证；CSP 有回滚。</li>
<li>目录列表/上传执行/敏感文件不可访问。</li>
<li>错误页不泄露；日志与告警可用。</li>
<li>应用/服务器/依赖补丁与配置基线可解释。</li>
<li>备份与恢复覆盖 Web 配置/文件/数据库。</li>
</ul>

<div class="callout tip">
  <div class="callout-title">变更纪律</div>
  <p>每个加固都记录目的、范围、预期副作用、回滚方式；先测试后上线。“全局改”容易把业务与安全同时弄坏。</p>
</div>
`
  },
  {
    id: "ops-patch",
    title: "补丁、配置基线与变更管理",
    cat: "ops",
    summary: "补丁不是“装上就完了”：资产、评估、测试、部署、验证与回滚，配合配置基线与变更记录。",
    tags: ["补丁", "基线", "变更管理", "运维"],
    updated: "2026-12-09",
    read: 9,
    body: `
<h2>为什么需要节奏</h2>
<p>漏洞/配置问题随时间变化，单次整改很快会过时。建立“发现 → 评估 → 测试 → 部署 → 验证 → 记录”的循环，能让补丁与基线持续生效，并在紧急与常规之间保持可控。</p>

<h2>资产与可见性</h2>
<ul>
<li>维护资产清单：主机/容器/应用/依赖/版本/负责人/暴露/数据重要性。</li>
<li>识别补丁来源：OS、面板、Web/DB、运行时、应用依赖、容器镜像/基础镜像。</li>
<li>知道“什么在运行、从哪来、能否回滚”；不可见资产是最大风险之一。</li>
</ul>

<h2>补丁流程</h2>
<ol>
<li><strong>发现/情报</strong>：更新/漏洞/配置建议；区分紧急与常规。</li>
<li><strong>评估</strong>：影响、可利用性、暴露、业务依赖、替代缓解。</li>
<li><strong>测试</strong>：在测试/可回滚环境验证兼容性与性能；特别是数据库/PHP/应用扩展。</li>
<li><strong>部署</strong>：按窗口/批次/优先级执行；记录版本与变更。</li>
<li><strong>验证</strong>：服务/功能/日志/性能/安全检查；确认补丁生效而非“任务完成”。</li>
<li><strong>回滚/跟进</strong>：失败时回滚；残留问题升级与关闭。</li>
</ol>

<pre class="code"><code># 示例：查看可更新包（Debian/Ubuntu 系）
apt update
apt list --upgradable

# RHEL 系示例（命令/输出随版本与发行版变化）
dnf check-update</code></pre>

<div class="callout warn">
  <div class="callout-title">紧急补丁也要“可回滚”</div>
  <p>紧急不等于无记录。至少记录原因、范围、时间、执行人、验证结果；有条件时快照/备份。盲目升级可能造成更大停机。</p>
</div>

<h2>配置基线</h2>
<ul>
<li>定义应有的账户/权限、服务/端口、文件/目录权限、TLS/加密、日志、补丁、备份策略。</li>
<li>用配置管理/自动检查维护；手工改动要记录并纳入基线（或被视为漂移）。</li>
<li>定期对照：监听端口、SSH/面板策略、Web 配置、数据库连接与用户、文件完整性（如适用）。</li>
<li>容器/编排：镜像版本、配置/密钥、网络/权限、资源与日志；基线要包含编排层。</li>
</ul>

<pre class="code"><code># 示例：检查监听端口与关键配置（需按系统调整）
ss -lntup
# sshd -T | grep -Ei 'permitrootlogin|passwordauthentication'
# nginx -T | grep -Ei 'server_tokens|autoindex'</code></pre>

<h2>变更管理</h2>
<ul>
<li>变更请求/审批：范围、原因、风险、窗口、回滚、通信。</li>
<li>预检查：备份/快照、依赖、监控、回滚条件；生产与测试差异。</li>
<li>执行与验证：按步骤，记录时间/结果；业务/安全/性能检查。</li>
<li>发布/收尾：更新文档/资产/工单；告知相关方；复盘问题。</li>
<li>例外：有期限/负责人/补偿控制/复审；不设“永久例外”。</li>
</ul>

<h2>高频问题</h2>
<div class="table-wrap">
<table>
<thead><tr><th>问题</th><th>后果</th><th>改进</th></tr></thead>
<tbody>
<tr><td>无资产/版本可见性</td><td>补丁不到位/误升级</td><td>清单、扫描、配置管理</td></tr>
<tr><td>只看漏洞数量</td><td>优先级误判</td><td>结合暴露/影响/可利用性</td></tr>
<tr><td>未测试/无回滚</td><td>业务停机/数据问题</td><td>测试、备份/快照、回滚计划</td></tr>
<tr><td>配置漂移</td><td>基线失效/安全下降</td><td>自动检查、变更记录、审计</td></tr>
<tr><td>跳过验证</td><td>“已补丁”实际未生效</td><td>版本/配置/功能/日志验证</td></tr>
</tbody>
</table>
</div>

<div class="callout tip">
  <div class="callout-title">最小有效节奏</div>
  <p>关键系统：定期评估+紧急通道；记录/验证/回滚。小系统也要有“知道版本、知道能不能回”的最低限度。</p>
</div>
`
  },
  {
    id: "ops-ir",
    title: "日志审计与应急响应",
    cat: "ops",
    summary: "从日志/监控到分级响应：证据保全、遏制、根除、恢复与复盘；让“发现异常”变成可执行的处置流程。",
    tags: ["应急", "日志", "审计", "响应", "取证"],
    updated: "2026-12-13",
    read: 12,
    body: `
<h2>目标</h2>
<p>应急响应不是“赶紧关机/断网”，而是在业务、证据、安全与沟通之间做可重复的决策。先建立监控与日志，再定义严重度/角色/联系人/升级/证据保全/恢复标准；事后复盘改进。</p>

<h2>日志与监控基础</h2>
<ul>
<li>覆盖身份/认证、主机/系统、网络边界、Web/应用、数据库、云/容器、备份/变更。</li>
<li>时间同步、统一格式/时区、留存与访问控制；关键日志防篡改/防误删（可行时）。</li>
<li>告警要可解释且可操作：避免纯噪声；设置阈值/上下文/责任人。</li>
<li>能检索/关联：IP/账号/主机/会话/请求/时间；日志缺失时记录“不可用”。</li>
</ul>

<h2>响应阶段</h2>
<div class="table-wrap">
<table>
<thead><tr><th>阶段</th><th>目标</th><th>关键动作</th></tr></thead>
<tbody>
<tr><td>准备</td><td>可响应</td><td>预案、角色、联系人、工具、演练、日志/备份</td></tr>
<tr><td>检测</td><td>发现可疑</td><td>告警/举报/监控；确认真实性与初步范围</td></tr>
<tr><td>分析</td><td>理解事件</td><td>时间线、影响/数据/账户/路径、证据保全</td></tr>
<tr><td>遏制</td><td>止损</td><td>隔离/禁用/限流/阻断（按预案与影响）；凭据轮换</td></tr>
<tr><td>根除</td><td>清除原因</td><td>补丁/清理后门/配置/账户/持久化；验证</td></tr>
<tr><td>恢复</td><td>重启服务</td><td>干净备份/重建/验证；监控回归</td></tr>
<tr><td>复盘</td><td>改进</td><td>时间线、原因、效果、整改/演练</td></tr>
</tbody>
</table>
</div>

<h2>初步分诊问题</h2>
<ol>
<li>什么事件/告警？何时开始？是否已确认/误报？</li>
<li>影响哪些系统/数据/用户/业务？是否有数据访问/修改/加密？</li>
<li>可疑账户/主机/网络/配置？是否有新建/改动/异常登录/外连？</li>
<li>现有控制/缓解？能否隔离而不破坏关键证据/业务？</li>
<li>谁批准行动？通信/法律/监管/客户要求？</li>
</ol>

<div class="callout warn">
  <div class="callout-title">证据与“止血”的权衡</div>
  <p>断网/关服务可能切断攻击者，也可能破坏内存/日志/业务。按预案：保全关键日志/状态，记录操作时间与结果；必要时隔离，避免不必要的大规模断联。</p>
</div>

<h2>证据保全与操作记录</h2>
<ul>
<li>复制/封存关键日志、配置、镜像/磁盘（按需与合规），记录哈希/时间/保管链（如适用）。</li>
<li>记录每个操作：时间、执行人、命令/动作、目的、结果；不要为了“清理”覆盖证据。</li>
<li>保留原始与处理副本；访问受限；敏感数据脱敏/加密/按政策留存。</li>
<li>不要删除日志/文件来“隐藏痕迹”；也不要未经授权对攻击者回击。</li>
</ul>

<h2>遏制、根除与恢复</h2>
<ul>
<li>遏制：主机/账户/会话/网络/服务限制；轮换凭据/密钥；评估是否阻断/隔离；注意业务影响与误伤。</li>
<li>根除：识别并移除初始入口/后门/恶意任务/配置/账户；补丁/重建；验证未留存。</li>
<li>恢复：优先干净/可验证来源；恢复后分阶段、监控、测试；不要直接还原带后门的备份。</li>
<li>回归：异常登录/进程/端口/文件/配置/外连/数据库变化；持续观察一段时间。</li>
</ul>

<h2>事后复盘</h2>
<ul>
<li>时间线、原因、检测点/滞留时间、影响、处置有效性、沟通/法律/客户。</li>
<li>整改项：日志/监控、配置/权限、补丁、备份/恢复、流程/培训，明确责任/期限/验证。</li>
<li>更新应急预案/演练；复盘后若发现新资产/依赖，补进清单。</li>
</ul>

<h2>应急检查清单</h2>
<ul class="checklist">
<li>日志/时间同步/留存/访问/告警是否可用？</li>
<li>严重度与升级路径清楚？联系人/批准/沟通？</li>
<li>证据保全/操作记录方式？隔离与回滚选项？</li>
<li>凭据/密钥轮换范围？备份是否干净/可恢复？</li>
<li>恢复验证与回归监控？整改与复盘闭环？</li>
</ul>

<div class="callout tip">
  <div class="callout-title">授权场景</div>
  <p>若是在授权测试/项目中发现可利用问题或超出范围的影响，立即按合同/客户流程报告与停手，必要时升级；不要自行扩展行动。</p>
</div>
`
  },
  {
    id: "net-basics",
    title: "网络与协议基础：端口、DNS 与 HTTP",
    cat: "fund",
    summary: "把“连不上”拆成可达性、解析、端口与服务四步；理解 TCP/UDP、DNS 与 HTTPS 的常见坑。",
    tags: ["网络", "TCP", "DNS", "HTTP", "排查"],
    updated: "2026-12-14",
    read: 9,
    body: `
<h2>为什么先看网络</h2>
<p>多数安全问题沿着网络路径发生：入口、转发、解析与传输。能画清“请求从哪来、经过谁、落到哪”，排查与加固才有依据。</p>

<h2>TCP/UDP 与端口</h2>
<ul>
<li>TCP 面向连接，有三次握手与连接状态；UDP 无连接，适合低延迟、可容忍丢失的场景。</li>
<li>端口是服务在主机上的门牌，如 22 SSH、80/443 HTTP(S)、3306 MySQL 等；实际端口可以修改，不要只背默认值。</li>
<li>“在监听”不等于“对外可达”：本机回环、内网、公网是三个层次，逐层确认。</li>
</ul>
<pre class="code"><code># 看谁在监听、监听在哪个地址与进程
ss -lntup</code></pre>

<h2>DNS 与解析</h2>
<ul>
<li>解析依次经过本地缓存、系统配置的解析器与权威服务器；任何一环配置错误或遭篡改，流量去向都会变。</li>
<li>先验证解析结果，再谈“网站打不开”；不要把 DNS 问题当服务器问题。</li>
</ul>
<pre class="code"><code># 查询解析结果与记录类型（Windows 可用 nslookup）
dig example.com +short
dig example.com MX +short</code></pre>

<h2>HTTP 与 HTTPS</h2>
<ul>
<li>HTTPS = HTTP + TLS，提供机密性、完整性与身份校验；证书要覆盖主机名、未过期、链可信。</li>
<li>响应头决定浏览器行为（缓存、内容类型、安全策略）；状态码是排查的第一手信息（4xx 客户端/权限，5xx 服务端）。</li>
</ul>
<pre class="code"><code># 只看响应头与状态码
curl -sSI https://example.com</code></pre>

<h2>连通性排查顺序</h2>
<ol>
<li>本机接口与地址（<code>ip -br a</code>、<code>ss</code>）</li>
<li>域名解析（<code>dig</code>/<code>nslookup</code>）</li>
<li>基础可达性（<code>ping</code>；注意 ICMP 可能被禁止）</li>
<li>端口与服务（<code>curl</code>、<code>nc</code>/<code>telnet</code> 按环境）</li>
<li>应用与服务日志</li>
</ol>

<div class="callout tip">
  <div class="callout-title">ping 不通 ≠ 服务不通</div>
  <p>很多环境禁 ICMP。端口与应用层面的验证（curl/ss）比 ping 更接近真相。</p>
</div>

<h2>检查清单</h2>
<ul class="checklist">
<li>接口/地址符合预期，监听地址范围最小化。</li>
<li>域名解析与证书覆盖一致，无过期/不匹配。</li>
<li>只开放业务需要的端口，来源受限。</li>
<li>状态码/日志能解释“谁、什么时间、访问了什么”。</li>
<li>排查顺序固定（网络 → 解析 → 端口 → 应用），减少来回试。</li>
</ul>
`
  },
  {
    id: "crypto-basics",
    title: "密码学基础：哈希、签名、TLS 与密钥",
    cat: "fund",
    summary: "分清哈希与加密、对称与非对称、签名与证书；知道什么场景用什么，以及别把密钥硬编码。",
    tags: ["密码学", "哈希", "TLS", "证书", "密钥管理"],
    updated: "2026-12-13",
    read: 10,
    body: `
<h2>哈希 ≠ 加密</h2>
<p>哈希是单向摘要，常用于完整性校验；加密是可逆的。密码存储用加盐的专用慢哈希/派生函数（如 argon2/bcrypt/scrypt 等，按环境与标准选择），不要用 MD5/SHA-1 存密码。</p>
<pre class="code"><code># 完整性摘要
sha256sum file.tar.gz
openssl dgst -sha256 file.tar.gz</code></pre>

<h2>对称与非对称</h2>
<ul>
<li>对称：同一把密钥加解密，快，适合数据加密；难在密钥分发。</li>
<li>非对称：公钥/私钥成对，用于密钥协商与数字签名；计算成本高。</li>
<li>TLS 用非对称做身份与密钥协商，用对称加密会话数据，两者结合。</li>
</ul>

<h2>数字签名与证书</h2>
<ul>
<li>私钥签名、公钥验证：确认来源与完整性。</li>
<li>证书链：CA 用自己的密钥签发下级证书，逐级验证到受信任的根。</li>
<li>自签证书适合内部/测试；公网站点用受信任 CA 签发的证书。</li>
</ul>
<pre class="code"><code># 查看证书主体与有效期
openssl x509 -in cert.pem -noout -subject -dates

# 查看远端握手与证书链（输出较长，可配合管道过滤）
openssl s_client -connect example.com:443 -servername example.com &lt;/dev/null</code></pre>

<h2>密码与令牌存储</h2>
<ul>
<li>密码：加盐 + 慢哈希，不存明文/可逆密文；遗留弱哈希要有迁移方案。</li>
<li>令牌/密钥：随机、足够长、分级存放（环境变量/密钥管理/专用硬件），并支持轮换与撤销。</li>
</ul>
<pre class="code"><code># 生成随机秘密（示例；生产使用密钥管理方案）
openssl rand -base64 32</code></pre>

<h2>密钥管理比算法更重要</h2>
<ul>
<li>覆盖生成、存储、分发、轮换、吊销与审计全流程。</li>
<li>高频事故：硬编码密钥、密钥进代码仓库/日志/前端、无轮换、无权限控制。</li>
<li>TLS 私钥、数据库口令、API 令牌、备份加密口令分别管理，最小化访问。</li>
</ul>

<h2>检查清单</h2>
<ul class="checklist">
<li>密码使用加盐慢哈希存储，无明文/可逆存储。</li>
<li>令牌/密钥随机生成、受限存放、可轮换。</li>
<li>证书覆盖主机名、未过期、链可信。</li>
<li>传输与备份加密，口令/私钥不写进仓库与日志。</li>
<li>算法选择依据当前标准，遗留算法有计划迁移。</li>
</ul>
`
  },
  {
    id: "web-auth",
    title: "认证与会话管理",
    cat: "web",
    summary: "从密码存储、登录风控、会话与令牌到 OAuth 概念，把“登录”这一环做成可审计的流程。",
    tags: ["认证", "会话", "令牌", "MFA", "OAuth"],
    updated: "2026-12-15",
    read: 10,
    body: `
<h2>认证 ≠ 授权</h2>
<p>认证回答“你是谁”，授权回答“能做什么”。账号体系要覆盖：注册与生命周期、登录、会话、重置、注销与风控。</p>

<h2>密码与凭据</h2>
<ul>
<li>密码存储：加盐慢哈希；强度策略按业务与标准，别教条；支持长度与唯一性检查。</li>
<li>登录失败响应统一，不泄露“账号是否存在”；限流/锁定防暴力（注意误伤与锁定滥用）。</li>
<li>重置流程：一次性、限时、绑定的令牌/链接；重置后处理旧会话并通知用户。</li>
<li>MFA 按风险分级启用；恢复码安全存放。</li>
</ul>

<h2>会话与令牌</h2>
<ul>
<li>会话 ID 随机不可预测，服务端存储/校验，登出/过期后彻底失效。</li>
<li>Cookie 按需求设置 Secure/HttpOnly/SameSite；不要把敏感数据直接放进前端本地存储当会话。</li>
<li>JWT 是“编码+签名”不是加密：不放敏感字段；校验签名、有效期、受众、签发者；密钥保管与轮换。</li>
</ul>
<pre class="code"><code># 生成不可预测的会话/令牌秘密（示例）
openssl rand -base64 32</code></pre>

<h2>OAuth/OIDC 概念</h2>
<ul>
<li>授权码流程：回调校验、state 防 CSRF、PKCE（移动/SPA 场景）、令牌最小权限与及时撤销。</li>
<li>不要自行实现协议/加密细节；用成熟库并跟踪其安全公告。</li>
<li>第三方登录不等于免维护：账号绑定、注销、数据范围都要设计。</li>
</ul>

<h2>登录风控与审计</h2>
<ul>
<li>记录登录成功/失败、来源、时间、设备；异常（异地/异常时间/高频失败）触发告警或二次验证。</li>
<li>账号生命周期：离岗/权限变更/共享账户治理；特权账户单独策略。</li>
<li>凭据泄露处理：轮换、会话失效、通知、根因分析。</li>
</ul>

<h2>检查清单</h2>
<ul class="checklist">
<li>密码/令牌按标准存储，无明文/日志泄露。</li>
<li>会话安全（随机、绑定、失效、Cookie 标志）完整。</li>
<li>登录失败与异常登录有审计与告警。</li>
<li>重置/找回流程防枚举与劫持。</li>
<li>MFA/二次验证按风险启用，恢复方案可用。</li>
</ul>
`
  },
  {
    id: "sec-supply",
    title: "供应链与依赖安全",
    cat: "ops",
    summary: "依赖、镜像、仓库与供应商都可能成为入口。用清单、锁定、校验与审计把供应链风险纳入运维。",
    tags: ["供应链", "依赖", "镜像", "SBOM", "供应商"],
    updated: "2026-12-15",
    read: 9,
    body: `
<h2>为什么供应链值得单独管</h2>
<p>代码之外还有依赖、基础镜像、构建工具、部署通道与第三方服务。它们出问题时，影响常常超出单一系统，且难以从业务日志直接看出。</p>

<h2>依赖与组件</h2>
<ul>
<li>锁定版本、来源可信（官方源/受控镜像源），定期检查已知漏洞与过时依赖。</li>
<li>最小依赖：移除不用的包/插件；传递依赖同样登记。</li>
<li>许可证与维护状态也是风险面，影响合规与后续修复。</li>
</ul>
<pre class="code"><code># 示例：常见依赖健康检查（按语言/环境调整）
npm audit
python -m pip check
trivy image nginx:latest</code></pre>

<h2>镜像与制品</h2>
<ul>
<li>基础镜像来源与更新节奏；尽量最小化镜像，减少攻击面。</li>
<li>镜像签名/摘要校验；仓库权限、推送审计与访问控制。</li>
<li>生产不运行“来源不明”的镜像；SBOM（软件物料清单）帮助追踪成分。</li>
</ul>

<h2>仓库与部署通道</h2>
<ul>
<li>仓库权限与代码评审；密钥不进仓库/日志/前端（用密钥管理与扫描）。</li>
<li>发布通道：谁能发布、发布物校验（签名/哈希）、回滚方案、审计记录。</li>
<li>构建环境/缓存也可能被投毒，构建过程同样纳入信任边界。</li>
</ul>
<pre class="code"><code># 校验下载/发布物完整性（示例）
sha256sum package.tar.gz</code></pre>

<h2>供应商与第三方</h2>
<ul>
<li>明确责任、数据/权限边界、漏洞通知渠道与退出方案。</li>
<li>云/外包/开源组件分别管理，证据留存；合同里写清安全责任与响应时限。</li>
</ul>

<h2>检查清单</h2>
<ul class="checklist">
<li>依赖/镜像有清单与版本锁定，来源可信。</li>
<li>已知漏洞与过时组件有定期检查与修复节奏。</li>
<li>发布物有完整性校验，发布通道有权限与审计。</li>
<li>密钥不在仓库/日志/前端，轮换机制可用。</li>
<li>第三方责任、通知与退出方案清晰。</li>
</ul>
`
  },
{
  "id": "net-wifi",
  "title": "Wi-Fi 无线安全：WPA2/WPA3 与常见攻击",
  "cat": "fund",
  "summary": "对比 WPA2 与 WPA3 认证机制，梳理抓包、欺骗、降级攻击面与加固要点。",
  "tags": [
    "无线",
    "WPA3",
    "加密",
    "认证"
  ],
  "updated": "2026-12-16",
  "read": 7,
  "body": "<h2>WPA2 与 WPA3 的核心差异</h2><p>WPA2 通过四次握手（4-Way Handshake）完成认证，数据面使用 CCMP/AES 加密。其主要短板有三：一是 PSK 模式下，攻击者只要捕获握手包或 PMKID，就能离线暴力猜解口令；二是 KRACK 等密钥重装漏洞曾动摇协议信心；三是管理帧默认不加密（802.11w 为可选项），伪造去认证帧（Deauth）几乎零成本。</p><p>WPA3 引入 SAE（对等同时认证）替代 PSK，单次抓包不再携带可直接离线破解的密钥材料；同时强制启用 PMF（802.11w）保护管理帧，WPA3-Enterprise 还支持 192 位安全级别。但 WPA3 存在实现层问题（如 Dragonblood 系列），且为兼容旧设备普遍开启过渡模式，攻击者可通过降级把网络拉回 WPA2 再走老路。</p><h2>PSK 与企业认证</h2><ul><li><strong>PSK 模式：</strong>全体用户共享同一口令，口令泄露即全网失守，也无法区分连接者身份。适合家庭与小规模场景，口令使用 12 位以上随机字符并定期更换。</li><li><strong>WPA2/WPA3-Enterprise：</strong>基于 802.1X 与 RADIUS 做账户级认证，常见 EAP-PEAP（服务器证书加口令）与 EAP-TLS（双向证书）。企业优先选 EAP-TLS：口令不出现在无线链路上，抗钓鱼与离线爆破能力最强。</li><li>无论何种模式，AP 管理接口都应与业务 SSID 分离，并限制管理来源 IP。</li></ul><h2>常见攻击面</h2><ul><li><strong>抓包与离线破解：</strong>监听模式下捕获握手或 PMKID，再用 hashcat 跑字典，是 PSK 网络最典型的攻击路径。</li><li><strong>去认证与重连：</strong>伪造 Deauth 帧踢掉合法客户端，逼迫其重连以捕获握手，或直接用于干扰业务。</li><li><strong>欺骗 AP：</strong>Evil Twin 架设同名同参数热点，诱骗客户端接入后嗅探流量或弹伪造认证页；KARMA 类攻击则响应任意探测请求。</li><li><strong>降级与配置弱点：</strong>WPA3 过渡模式降级、PMF 未启用、弱口令、WPS PIN 漏洞（老设备）、默认管理口令。</li></ul><pre class=\"code\"><code># 开启监听模式并抓包（网卡与驱动需支持）sudo airmon-ng start wlan0sudo airodump-ng wlan0mon --band abg --write cap# 捕获 PMKID（无需等待客户端重连）sudo hcxdumptool -i wlan0mon -o pmkid.pcapng --enable_status=1hcxpcapngtool -o pmkid.22000 pmkid.pcapng# 离线爆破（字典自备，仅用于授权测试）hashcat -m 22000 pmkid.22000 wordlist.txt</code></pre><div class=\"callout warn\">  <div class=\"callout-title\">无线攻击必须先拿到授权</div>  <p>抓包、去认证与 Evil Twin 都会影响第三方网络。以上工具仅限自有环境或书面授权的渗透测试，未经授权监听与干扰他人无线网络违法。</p></div><h2>审计与加固</h2><ol><li><strong>网络侧：</strong>统一启用 WPA3 或 WPA2-Enterprise 并强制 PMF；仍用 WPA2-PSK 时优先保证口令长度与随机性，关闭 WPS。</li><li><strong>AP 侧：</strong>及时升级固件，客户端全兼容后关闭过渡模式；管理接口走带外 VLAN 并限定来源 IP，下线多余 SSID。</li><li><strong>客户端侧：</strong>禁止自动连接开放网络；在企业网络推送 CA 证书并要求校验服务器证书，防中间人。</li><li><strong>监测侧：</strong>部署 WIDS/WIPS 定期扫描 Rogue AP、异常 Deauth 与伪造 SSID，并关联交换机端口溯源。</li></ol>"
},
{
  "id": "dns-security",
  "title": "DNS 安全：劫持、隧道与 DNSSEC",
  "cat": "fund",
  "summary": "解析链路风险、劫持投毒与隧道检测，以及 DNSSEC/DoH/DoT 落地。",
  "tags": [
    "DNS",
    "劫持",
    "DNSSEC",
    "DoH"
  ],
  "updated": "2026-12-16",
  "read": 7,
  "body": "<h2>解析链路与风险点</h2><p>一次域名解析依次经过客户端存根解析器、本机 hosts 文件、递归解析器与权威服务器，中间还可能被运营商设备介入。每一段都可能被影响：hosts 文件被篡改、递归解析器被投毒、权威服务器记录被修改、路径上的中间设备劫持 53 端口流量。排查 DNS 异常的第一步，是确认“当前到底是谁在应答”。</p><h2>缓存投毒与劫持</h2><ul><li><strong>缓存投毒：</strong>经典 Kaminsky 攻击通过猜测事务 ID 向递归解析器注入伪造应答，把域名指向攻击者 IP。现代解析器已启用源端口随机化与 DNSSEC 验证，风险显著降低，但配置错误的旧解析器仍是目标。</li><li><strong>劫持：</strong>包括本机 hosts 与解析配置被改、路由器 DNS 被篡改、运营商劫持 NXDOMAIN 弹广告页，以及仿冒递归服务器的中间人攻击。内网场景中，控制 DHCP 即可向全网分发恶意 DNS 服务器。</li><li><strong>判定方法：</strong>用多个独立通道对比解析结果（公共解析器、DoH、权威服务器直查），并核对应答来源与 TTL 是否异常。</li></ul><pre class=\"code\"><code># 对比不同解析器的结果，判断是否存在劫持dig example.com A +short @223.5.5.5dig example.com A +short @8.8.8.8# 直查权威服务器并附带 DNSSEC 记录dig example.com A +dnssec +trace</code></pre><h2>DNS 隧道识别思路</h2><p>隧道把其他协议的数据编码进 DNS 查询，以绕过防火墙外传数据或实现远程控制。常见特征：子域名异常长且随机（熵值高）、TXT/NULL 记录频繁且体量大、查询量低但持续不断、流量集中在极少数域名、NXDOMAIN 比例异常。检测思路：对解析日志统计子域长度、熵值与每域名查询频率，与历史基线比对；发现可疑域名后再用流量侧数据验证其上下行行为。企业出口应把 53 端口流量强制收敛到内部解析器，切断隧道的直连通道。</p><h2>DNSSEC、DoH 与 DoT 落地</h2><div class=\"table-wrap\"><table><thead><tr><th>方案</th><th>作用</th><th>落地注意</th></tr></thead><tbody><tr><td>DNSSEC</td><td>验证应答完整性，防篡改与投毒</td><td>递归侧开启验证；权威域做好签名与密钥轮换，防止签名过期</td></tr><tr><td>DoT</td><td>853 端口加密解析，防窃听</td><td>端口独立便于出口管控，中间设备需放行</td></tr><tr><td>DoH</td><td>HTTPS 承载解析，防窃听与干扰</td><td>与网页流量同形，浏览器自建 DoH 可能绕过企业策略，需统一管控</td></tr></tbody></table></div><p>建议落地顺序：先收敛出口，让内部解析器统一对外递归，53 与 853 端口只允许解析器使用；再按域启用 DNSSEC 验证；对隐私敏感的对外查询启用 DoT 或 DoH，并在终端统一配置解析策略，避免浏览器各自为政绕过审计。</p><div class=\"callout info\">  <div class=\"callout-title\">DNSSEC 防篡改，不防偷看</div>  <p>DNSSEC 保证应答未被修改，但解析内容仍是明文传输；需要隐私保护时应叠加 DoT 或 DoH。两者解决的问题不同，通常组合使用而非二选一。</p></div>"
},
{
  "id": "net-segmentation",
  "title": "网络分段与纵深防御：VLAN、ACL 与零信任",
  "cat": "ops",
  "summary": "从 VLAN 隔离与 ACL 策略到最小权限分段，谈纵深防御与零信任落地要点。",
  "tags": [
    "网络架构",
    "VLAN",
    "ACL",
    "零信任"
  ],
  "updated": "2026-12-16",
  "read": 7,
  "body": "<h2>为什么要分段</h2><p>平网结构下，一台终端被攻破即可横向直达全网。分段把网络按信任级别切成多个区域，缩小单点失陷后的活动范围，也让 ACL、入侵检测与审计策略可以按段细化。分段不是一次性配置，而是伴随业务变化的持续工程。</p><h2>VLAN 隔离</h2><ul><li><strong>按角色划分：</strong>典型分法为服务器区、办公区、访客区、管理区与 DMZ，必要时按部门或合规域再细分，并为每段规划独立网段。</li><li><strong>配置要点：</strong>接入端口设为 access 并绑定单一 VLAN；管理流量走独立管理 VLAN 并限制来源；本征 VLAN 不与业务 VLAN 复用；未使用端口 shutdown 或放入黑洞 VLAN。</li><li><strong>边界认知：</strong>VLAN 只做二层隔离，跨段互通依靠路由与 ACL 控制，两者缺一不可。</li></ul><pre class=\"code\"><code># 交换机示例：创建 VLAN 并划分接入端口（命令因厂商而异）vlan 20 name IT-Officeexitinterface GigabitEthernet1/0/10 switchport mode access switchport access vlan 20 spanning-tree portfast</code></pre><h2>ACL 与防火墙策略设计</h2><ol><li><strong>默认拒绝：</strong>采用白名单思路，只放行明确业务，末尾默认丢弃并记日志。</li><li><strong>最小放行：</strong>五元组精确到源与目的 IP、端口、协议，避免大段 any-any 放行；服务器出方向流量同样收敛，防止失陷后反向出网。</li><li><strong>分层落地：</strong>核心防火墙管区域间流量，交换机 ACL 管段内东西向流量，主机防火墙做最后防线，三层规则各司其职。</li><li><strong>变更管理：</strong>规则带编号与备注，上线前在测试路径验证，定期审查并清理僵尸规则。</li></ol><pre class=\"code\"><code># 主机侧默认拒绝示例（Linux iptables）iptables -P INPUT DROPiptables -A INPUT -m state --state ESTABLISHED,RELATED -j ACCEPTiptables -A INPUT -p tcp --dport 22 -s 10.0.2.0/24 -j ACCEPT</code></pre><h2>最小权限与零信任</h2><p>零信任不把“内网”本身当作信任凭证：任何访问都先验证身份、设备与上下文，再按策略放行最小资源。落地常见路径：先梳理资产与访问关系，明确谁需要访问谁；再用微隔离让同段主机互不直接通信，策略跟随工作负载而非网段；管理面（交换机、堡垒机、带外口）单独成区并强制多因素认证。零信任与分段并不互斥：分段提供粗粒度边界，零信任在边界内做细粒度控制。</p><h2>运维注意</h2><ul><li><strong>基线文档：</strong>VLAN 编号、网段、网关、ACL 规则与责任人全部入档，变更留痕。</li><li><strong>回滚预案：</strong>调整 VLAN 或防火墙前先确认管理通道可用，保留带外访问，避免把自己锁在网外。</li><li><strong>持续验证：</strong>周期性比对“应开端口”与规则命中日志，防止规则写了却没生效。</li><li><strong>监控告警：</strong>对跨区访问尝试、ACL 拒绝高频事件、新设备入网设置告警，异常即排查。</li></ul><div class=\"callout warn\">  <div class=\"callout-title\">改网络前先保住管理通道</div>  <p>调整 VLAN、ACL 或路由前，先验证管理网段可达性并保留带外管理口；在非关键时段操作，准备好回滚命令，避免把运维自己隔离在网外。</p></div>"
},
{
  "id": "vuln-fileupload",
  "title": "文件上传与命令注入：检测与修复",
  "cat": "web",
  "summary": "梳理文件上传与命令注入的成因、绕过与检测思路，给出从校验到隔离的修复清单。",
  "tags": [
    "文件上传",
    "命令注入",
    "RCE",
    "WAF"
  ],
  "updated": "2026-12-16",
  "read": 8,
  "body": "<h2>为什么放一起讲</h2>\n<p>文件上传与命令注入常常是一条攻击链的两端：攻击者先利用上传点落地脚本，再通过参数注入执行命令，最终拿到服务器权限。两者成因相似——都是把用户输入当成了可执行内容——因此检测与修复的思路可以统一：默认不信任、最小化执行、全程留痕。</p>\n\n<h2>上传点的四类风险</h2>\n<ul>\n<li><strong>类型校验。</strong> 只检查 Content-Type 或扩展名黑名单容易被绕过；应做服务端白名单，同时校验扩展名与文件头。</li>\n<li><strong>大小与频率。</strong> 不限制大小会耗尽磁盘，不限制频率会被当作中转站；按业务设定上限与频控。</li>\n<li><strong>路径与命名。</strong> 文件名可控可引发路径穿越与覆盖；服务端随机重命名，落盘路径放在 Web 根目录之外。</li>\n<li><strong>解析与执行。</strong> 上传目录被当作可执行目录、旧解析漏洞与双扩展名，都会让图片被当成脚本执行；上传内容应静态化。</li>\n</ul>\n\n<div class=\"table-wrap\">\n<table>\n<thead><tr><th>风险点</th><th>常见问题</th><th>基线要求</th></tr></thead>\n<tbody>\n<tr><td>类型</td><td>黑名单、只认 MIME</td><td>扩展名与文件头双重白名单</td></tr>\n<tr><td>大小</td><td>无上限、可断点续传</td><td>设定上限与单位时间频控</td></tr>\n<tr><td>路径</td><td>文件名可控、穿越</td><td>随机重命名、目录与解析隔离</td></tr>\n<tr><td>解析</td><td>目录可执行、解析漏洞</td><td>静态化、禁止脚本执行</td></tr>\n</tbody>\n</table>\n</div>\n\n<h2>命令注入的成因与修复</h2>\n<p>应用把用户输入拼接进 shell 命令，或传给 <code>system</code>、<code>exec</code> 一类函数时，分号、管道、与或符等元字符就能截断原命令并追加新命令。修复顺序是：先消除拼接，再谈过滤。</p>\n\n<pre class=\"code\"><code># 不安全：直接拼接用户输入（禁止）\nsystem(\"ping -c 1 \" . $host);\n\n# 修复一：白名单，只允许域名与 IP 字符\nif (!preg_match(\"/^[a-zA-Z0-9.-]+$/\", $host)) { exit(\"invalid host\"); }\n\n# 修复二：转义后拼接，仅作补充而非替代\n$host = escapeshellarg($host);\nsystem(\"ping -c 1 \" . $host);</code></pre>\n\n<p>更彻底的方案是改用不经过 shell 的接口（例如参数数组方式启动进程），并在应用层实现功能白名单：需要哪些命令、参数范围是什么，事先定义清楚。</p>\n\n<h2>绕过与检测思路</h2>\n<ul>\n<li><strong>常见绕过。</strong> 大小写与双扩展名、伪造 Content-Type、图片马配合解析漏洞、畸形编码与分块上传绕过 WAF。</li>\n<li><strong>检测信号。</strong> 上传接口出现脚本类扩展名、上传后短时间内同一路径被请求、响应出现命令执行特征，都应触发告警。</li>\n<li><strong>落地扫描。</strong> 定期用静态特征与行为特征扫描 Web 目录，重点看可写目录中的新增文件与异常修改时间。</li>\n<li><strong>命令侧监控。</strong> 记录高危函数调用与参数，对 Web 进程拉起 shell、下载执行类进程的行为做基线比对。</li>\n</ul>\n\n<h2>防御清单</h2>\n<ul class=\"checklist\">\n<li>类型用扩展名加文件头双重白名单，校验在服务端完成。</li>\n<li>限制大小与频率；文件名随机生成，保存路径与解析入口隔离。</li>\n<li>上传目录禁止执行脚本，静态资源走独立域名或对象存储。</li>\n<li>命令执行收口到统一函数，禁止散落的 system/exec 拼接。</li>\n<li>开启 WAF 与 RASP 作为补偿控制，规则针对上传与注入特征持续更新。</li>\n<li>保留上传、访问与命令执行日志，时间同步，异常可回溯。</li>\n</ul>\n\n<div class=\"callout warn\">\n  <div class=\"callout-title\">先止血再优化</div>\n  <p>发现疑似 webshell 时，第一步是隔离与阻断：下线入口、禁止该目录执行、保留现场日志，再启动根因排查。不要未取证就删除文件。</p>\n</div>"
},
{
  "id": "sec-data",
  "title": "数据安全落地：分级、加密与生命周期",
  "cat": "fund",
  "summary": "从分级到加密选型、密钥管理、备份销毁与合规证据，给出数据安全落地顺序。",
  "tags": [
    "数据安全",
    "加密",
    "分级",
    "合规"
  ],
  "updated": "2026-12-16",
  "read": 7,
  "body": "<h2>先分级，再谈保护</h2>\n<p>数据安全的第一步不是加密，而是弄清自己有什么数据、在哪里、有多敏感。分级让资源投向与风险匹配：公开数据只需完整性与可用性，核心数据则需要全链路加密与访问审计。分级粒度建议到字段级，而不是只到库表级。</p>\n\n<div class=\"table-wrap\">\n<table>\n<thead><tr><th>级别</th><th>示例</th><th>典型保护要求</th></tr></thead>\n<tbody>\n<tr><td>公开</td><td>产品介绍、公开报告</td><td>防篡改、可追溯</td></tr>\n<tr><td>内部</td><td>组织架构、内部流程</td><td>访问控制、操作审计</td></tr>\n<tr><td>敏感</td><td>手机号、地址、交易记录</td><td>加密存储、最小权限、脱敏</td></tr>\n<tr><td>核心</td><td>密钥、身份凭证、商业机密</td><td>全链路加密、强审计、双人复核</td></tr>\n</tbody>\n</table>\n</div>\n\n<p>分级结果要落到访问控制矩阵：谁能读、谁能改、谁能导出，逐级收敛；字段级敏感数据在展示、导出与日志中同步脱敏，避免分级只停留在文档里。</p>\n\n<h2>静态与传输加密选型</h2>\n<ul>\n<li><strong>静态加密。</strong> 磁盘或卷加密解决介质丢失问题，字段级加密解决越权访问问题，数据库透明加密作为纵深补充。应用层优先选带认证的加密（如 AES-GCM），只加密不校验等于留了篡改口子。</li>\n<li><strong>传输加密。</strong> 全站启用 TLS 1.2 及以上，证书有效并定期轮换；内网与备份链路同样加密，不因可信网络而明文传输。</li>\n<li><strong>选型权衡。</strong> 加密带来密钥依赖、性能损耗与检索困难：高基数字段不追求可查询，常用检索字段可用带密钥哈希或可搜索加密方案替代。</li>\n</ul>\n\n<h2>密钥管理</h2>\n<p>密钥是加密体系的支点，管理要求高于数据本身：集中托管在 KMS 或专用密钥服务，应用不落盘；定期轮换并保留旧版本以解密历史数据；访问密钥走最小权限与审计。</p>\n\n<pre class=\"code\"><code># 生成 256 位随机密钥并保存到受限路径\nopenssl rand -base64 32\n\n# 以环境变量注入密钥，禁止写死在代码或仓库里\nDB_ENC_KEY=rotate-every-90-days python app.py</code></pre>\n\n<h2>备份与销毁</h2>\n<ul>\n<li><strong>备份。</strong> 按多副本、异地、离线思路（如 3-2-1）执行，备份按同级数据加密；定期恢复演练，未验证过的备份不算备份。</li>\n<li><strong>销毁。</strong> 到期数据按留存策略删除；介质销毁用覆盖或物理销毁，逻辑删除要确认云侧副本与备份一并处置。</li>\n<li><strong>匿名化。</strong> 需要保留统计价值时用脱敏或匿名化替代明文留存，降低泄露影响。</li>\n</ul>\n\n<h2>合规证据留存</h2>\n<ul>\n<li>保留访问、导出、授权与变更日志，时间同步，防篡改存储。</li>\n<li>按监管要求确定留存周期，能回答谁在何时访问了什么。</li>\n<li>定期输出分级清单、权限矩阵与加密覆盖报告，作为审计与检查证据。</li>\n</ul>\n\n<div class=\"callout warn\">\n  <div class=\"callout-title\">加密不等于安全</div>\n  <p>密钥明文化、备份未加密、日志无留存时，加密只是形式。数据安全是分级、加密、权限、审计与销毁共同构成的生命周期管理。</p>\n</div>"
},
{
  "id": "cloud-security",
  "title": "云安全基础：责任共担与基线",
  "cat": "ops",
  "summary": "从责任共担到身份权限、存储网络、日志监控与误配置审计，给出云上安全基线清单。",
  "tags": [
    "云安全",
    "IAM",
    "基线",
    "CSPM"
  ],
  "updated": "2026-12-16",
  "read": 7,
  "body": "<h2>责任共担模型</h2>\n<p>云安全既不是“上了云就安全”，也不是“厂商全兜底”。责任边界按服务形态划分：厂商负责物理机房、虚拟化与云平台本身，客户负责自己配置的部分——操作系统、应用、数据与身份。服务越偏托管，厂商承担越多，但配置与数据安全永远在客户一侧。</p>\n\n<div class=\"table-wrap\">\n<table>\n<thead><tr><th>服务形态</th><th>厂商负责</th><th>客户负责</th></tr></thead>\n<tbody>\n<tr><td>IaaS 虚机</td><td>机房、网络、虚拟化</td><td>系统补丁、应用、数据、身份</td></tr>\n<tr><td>PaaS 托管服务</td><td>平台与运行时</td><td>应用代码、数据、访问策略</td></tr>\n<tr><td>SaaS 成品软件</td><td>全部技术栈</td><td>账号、权限、数据内容</td></tr>\n</tbody>\n</table>\n</div>\n\n<h2>身份与权限（IAM）</h2>\n<ul>\n<li><strong>最小权限。</strong> 按角色与场景授权，用临时凭证替代长期密钥；根账号只做一次性初始化并妥善保管。</li>\n<li><strong>强制 MFA。</strong> 所有人类账号开启多因素认证，运维跳板同样适用，不设例外账号。</li>\n<li><strong>密钥治理。</strong> 访问密钥定期轮换、禁止写入代码仓库；用密钥管理服务承载服务间凭证。</li>\n<li><strong>定期复核。</strong> 每月审查权限与闲置账号，权限变更走审批并留痕。</li>\n</ul>\n\n<h2>存储与网络基线</h2>\n<ul>\n<li><strong>存储。</strong> 对象存储默认私有，禁止公开读写桶；开启版本控制与加密；跨账号授权逐一复核。</li>\n<li><strong>网络。</strong> 管理端口不向 0.0.0.0/0 开放；安全组按最小端口与来源设计；数据库放私有子网，应用经负载均衡暴露。</li>\n<li><strong>纵深。</strong> Web 入口挂 WAF，主机层用防火墙与安全组双重控制，内网服务不绑定公网 IP。</li>\n</ul>\n\n<h2>监控与日志</h2>\n<ul>\n<li>开启云审计日志并集中留存，覆盖管理操作、数据访问与权限变更。</li>\n<li>对登录异常、权限变更、存储公开化等关键事件设置告警，接入统一安全运营流程。</li>\n<li>日志时间同步、防篡改，保留周期满足合规要求。</li>\n</ul>\n\n<pre class=\"code\"><code># 示例：列出对象存储桶并逐个检查公开状态（命令以云厂商为准）\naws s3api list-buckets --query \"Buckets[].Name\"\n\n# 示例：查询安全组中面向公网开放的入站规则\naws ec2 describe-security-groups --query \"SecurityGroups[].GroupName\"</code></pre>\n\n<h2>误配置审计</h2>\n<p>云上多数事件源于误配置而非零日漏洞：公开桶、过宽的安全组、缺失 MFA。用 CSPM 类工具按 CIS 等基线持续扫描，并把检查前移到 IaC 阶段——模板不合规就不允许部署，形成发现、修复、复测的闭环。</p>\n\n<div class=\"callout warn\">\n  <div class=\"callout-title\">配置漂移比想象中普遍</div>\n  <p>一次临时开端口、一个测试桶都可能成为突破口。基线扫描要持续运行，而不是只在项目验收时跑一次。</p>\n</div>"
}
];

window.KB_ARTICLES_A = KB_ARTICLES_A;

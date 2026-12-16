const KB_META = {
  name: "BT-SEC",
  title: "BT-SEC 网络安全知识库",
  description: "等保合规、服务器加固、Web 防御、渗透测试与应急响应的实战知识库。",
  version: "1.4"
};

const KB_CATEGORIES = [
  {
    id: "db",
    name: "等保合规",
    en: "MLPS / EQUAL PROTECTION",
    desc: "定级备案、标准要求、测评流程与整改证据。",
    color: "#2ee6c6"
  },
  {
    id: "fund",
    name: "安全基础",
    en: "FOUNDATIONS",
    desc: "网络与密码学基础、威胁建模、风险评估与合规。",
    color: "#6ba8ff"
  },
  {
    id: "pt",
    name: "渗透测试",
    en: "PENTEST",
    desc: "授权、范围、信息收集与报告方法。",
    color: "#b18cff"
  },
  {
    id: "web",
    name: "漏洞与防御",
    en: "WEB DEFENSE",
    desc: "常见 Web 漏洞、认证会话与配置基线。",
    color: "#f5bd4f"
  },
  {
    id: "ops",
    name: "运维与应急",
    en: "OPS & IR",
    desc: "补丁基线、供应链、日志审计与响应。",
    color: "#4ade80"
  }
];

const KB_TOOLS = [
  {
    name: "nmap",
    kind: "端口与服务",
    use: "主动发现主机、端口与服务版本，建立资产与暴露面清单。",
    note: "必须在授权范围内使用；扫描可能触发告警或影响服务，先确认窗口与速率。",
    cmds: [
      { cmd: "nmap -Pn -sV --top-ports 1000 example.com", desc: "常用端口与服务版本探测（授权范围内）" },
      { cmd: "nmap -sn 192.168.1.0/24", desc: "网段存活主机发现（注意范围）" }
    ]
  },
  {
    name: "masscan",
    kind: "大范围端口",
    use: "在非常大范围内快速探测端口，适合粗略的暴露面调查。",
    note: "速度极快，可能造成显著网络负载；仅用于授权且经过评估的场景。",
    cmds: [
      { cmd: "masscan -p22,80,443,8080 --rate 200 192.0.2.0/24", desc: "指定端口低速率探测（先低后高）" }
    ]
  },
  {
    name: "nuclei",
    kind: "模板检测",
    use: "用可复核的检测模板快速检查已知漏洞、错误配置与暴露。",
    note: "模板可能误报或漏报；结果要人工验证，不要把命中当作最终结论。",
    cmds: [
      { cmd: "nuclei -u https://example.com -severity medium,high,critical", desc: "按严重度执行检测" },
      { cmd: "nuclei -l targets.txt -t cves/ -rl 20", desc: "批量检测并限制速率" }
    ]
  },
  {
    name: "Burp Suite",
    kind: "Web 测试",
    use: "抓包、修改请求、检查参数与响应，辅助 Web 应用测试。",
    note: "仅用于授权目标；测试可能改变应用状态，提前说明与回滚方案。",
    cmds: [
      { cmd: "burpsuite", desc: "启动后把浏览器代理指向 127.0.0.1:8080" }
    ]
  },
  {
    name: "sqlmap",
    kind: "SQL 注入",
    use: "检测并验证 SQL 注入的可行性，辅助确认数据库访问边界。",
    note: "可能对数据库造成负载或写入；仅在授权、低风险且明确范围下使用。",
    cmds: [
      { cmd: "sqlmap -u \"https://example.com/item?id=1\" --batch", desc: "单点检测（授权范围内）" }
    ]
  },
  {
    name: "ffuf",
    kind: "内容发现",
    use: "用词表发现目录、文件、参数与隐藏接口。",
    note: "请求量大，需控制速率和范围；不要把发现的接口当作可公开访问。",
    cmds: [
      { cmd: "ffuf -u https://example.com/FUZZ -w wordlist.txt -mc 200,301,403", desc: "按状态码筛选发现的路径" }
    ]
  },
  {
    name: "gobuster",
    kind: "内容发现",
    use: "通过暴力/单词表方式发现可访问路径与资源。",
    note: "可能产生大量请求；与应用负载和安全策略协调后使用。",
    cmds: [
      { cmd: "gobuster dir -u https://example.com -w wordlist.txt -t 20", desc: "目录发现，控制并发线程" }
    ]
  },
  {
    name: "Wireshark",
    kind: "流量分析",
    use: "抓取与分析网络包，理解协议、连接与异常行为。",
    note: "抓包可能包含敏感数据；受控保存、限时取证并注意隐私与合规。",
    cmds: [
      { cmd: "wireshark", desc: "选择接口抓包；先用显示过滤器缩小范围" }
    ]
  },
  {
    name: "tcpdump",
    kind: "命令行抓包",
    use: "在服务器上快速捕获指定流量，配合 Wireshark 分析。",
    note: "输出可能很大；限制过滤与文件权限，避免长时间无差别抓包。",
    cmds: [
      { cmd: "tcpdump -i any -n 'tcp port 443' -c 100", desc: "抓取 443 端口前 100 个包" }
    ]
  },
  {
    name: "OpenSSH",
    kind: "远程访问",
    use: "安全远程登录、密钥管理与端口转发等运维操作。",
    note: "关注认证方式、权限与日志；生产环境变更前保留可用回滚通道。",
    cmds: [
      { cmd: "ssh-keygen -t ed25519 -C \"comment\"", desc: "生成 ed25519 密钥对（私钥权限 600）" },
      { cmd: "ssh -i ~/.ssh/id_ed25519 user@host", desc: "使用密钥登录远程主机" }
    ]
  },
  {
    name: "fail2ban",
    kind: "登录防护",
    use: "根据日志拦截重复认证失败的 IP，降低暴力破解压力。",
    note: "可能误封办公/监控 IP；配置白名单与通知，并保留手动解封方式。",
    cmds: [
      { cmd: "fail2ban-client status sshd", desc: "查看 sshd jail 状态与封禁情况" },
      { cmd: "fail2ban-client set sshd unbanip 203.0.113.9", desc: "手动解封误封 IP" }
    ]
  },
  {
    name: "ufw / firewalld",
    kind: "主机防火墙",
    use: "在主机层控制入站/出站端口与服务。",
    note: "规则需持久化并验证；先测试再锁屏，避免自己断连。",
    cmds: [
      { cmd: "ufw status verbose", desc: "查看规则与默认策略" },
      { cmd: "ufw allow 443/tcp", desc: "放行 HTTPS（改前先确认 SSH 通道可用）" }
    ]
  },
  {
    name: "OpenSSL",
    kind: "TLS 与证书",
    use: "检查证书链、协议/加密套件、生成与转换密钥材料。",
    note: "密钥与证书属于机密；命令与文件权限需谨慎，生产操作前备份。",
    cmds: [
      { cmd: "openssl s_client -connect example.com:443 -servername example.com &lt;/dev/null", desc: "查看握手与证书链（输出较长）" },
      { cmd: "openssl x509 -in cert.pem -noout -subject -dates", desc: "查看证书主体与有效期" }
    ]
  },
  {
    name: "jq",
    kind: "数据处理",
    use: "快速解析、过滤与转换 JSON 输出，便于检查 API 与日志。",
    note: "本身不是安全工具；处理含凭据的响应时注意脱敏与存储。",
    cmds: [
      { cmd: "curl -s https://api.example.com/data | jq '.items[].id'", desc: "提取 JSON 中的字段" }
    ]
  },
  {
    name: "Trivy",
    kind: "依赖与镜像",
    use: "扫描容器镜像与依赖中的已知漏洞与配置问题。",
    note: "扫描结果需结合可利用性与暴露面判断；不要只看漏洞数量。",
    cmds: [
      { cmd: "trivy image nginx:latest", desc: "扫描镜像已知漏洞" }
    ]
  },
  {
    name: "AIDE",
    kind: "完整性检测",
    use: "建立系统文件基线，检测关键文件的变更。",
    note: "初始基线与规则需维护；误报常见，变更要可解释。",
    cmds: [
      { cmd: "aide --init", desc: "初始化基线数据库（首次）" },
      { cmd: "aide --check", desc: "与基线对比检测变更" }
    ]
  }
];

const KB_GLOSSARY = [
  { term: "SQL 注入", def: "攻击者把 SQL 语法混入输入，被应用拼进查询执行。防御核心是参数化查询与最小数据库权限。" },
  { term: "XSS（跨站脚本）", def: "攻击者将脚本注入页面，其他用户浏览时被执行。按来源可分反射型、存储型和 DOM 型。" },
  { term: "CSRF（跨站请求伪造）", def: "利用用户已建立的会话，让用户在受害页面触发非预期的状态修改。" },
  { term: "RCE（远程代码执行）", def: "攻击者在目标系统上执行任意代码，影响通常很严重。" },
  { term: "SSRF（服务端请求伪造）", def: "应用代攻击者发起请求，可能访问内部网络或元数据服务。" },
  { term: "XXE（外部实体注入）", def: "在解析 XML 时利用外部实体读取文件或发起请求，需限制实体与解析配置。" },
  { term: "反序列化", def: "把数据还原为程序对象时，恶意数据可能触发代码路径或逻辑问题。" },
  { term: "提权（Privilege Escalation）", def: "获得更高权限的过程，可分垂直提权和水平提权。" },
  { term: "横向移动", def: "攻击者在目标网络中从一个系统移动到另一个系统。" },
  { term: "持久化", def: "攻击者维持访问的手法，如账户、计划任务、服务或配置驻留。" },
  { term: "暴露面（Attack Surface）", def: "可被攻击者接触的入口与资产总和，包括端口、接口、功能与供应链。" },
  { term: "威胁建模", def: "围绕资产、数据流、信任边界与进入点，系统化识别威胁与控制的过程。" },
  { term: "CIA 三元组", def: "机密性、完整性、可用性，是安全需求的常见基线。" },
  { term: "CVE", def: "通用漏洞标识，用于公开漏洞的统一引用，不等于严重度结论。" },
  { term: "CVSS", def: "通用漏洞评分系统，提供基础/临时/环境等分数维度，需结合上下文解释。" },
  { term: "补丁管理", def: "发现、评估、测试、部署与验证软件更新的持续流程。" },
  { term: "最小权限", def: "只授予完成任务所需的最小身份与权限，减少失效后的影响范围。" },
  { term: "纵深防御", def: "用多层控制降低单点失效导致全面失守的可能性。" },
  { term: "零信任", def: "不默认信任内部网络，持续验证身份、设备与上下文。" },
  { term: "DDoS", def: "分布式拒绝服务，借助多源资源让目标无法正常提供服务。" },
  { term: "钓鱼", def: "以伪装的消息/页面诱导用户提交凭据、点击或付款。" },
  { term: "勒索软件", def: "加密或阻断数据并要求赎金的恶意软件，备份与隔离是关键准备。" },
  { term: "数据泄露", def: "受控数据被未授权获取、暴露或外传。" },
  { term: "日志审计", def: "记录、保存与核查关键行为，用于追踪、合规与事件响应。" },
  { term: "SIEM", def: "安全信息与事件管理，用于聚合日志、关联告警与监控。" },
  { term: "WAF", def: "Web 应用防火墙，位于应用前的一层筛选与缓解手段，不是补丁的替代。" },
  { term: "IDS/IPS", def: "入侵检测/防御系统，识别或阻断可疑网络行为。" },
  { term: "TLS", def: "传输层安全协议，提供机密性、完整性与身份校验，常以 HTTPS 出现。" },
  { term: "CA", def: "证书颁发机构，签发并验证数字证书的机构。" },
  { term: "哈希", def: "把数据映射为固定长度摘要，适合完整性校验；密码存储应用专用慢哈希/派生函数。" },
  { term: "数字签名", def: "用私钥生成签名、用公钥验证，辅助确认来源与完整性。" },
  { term: "密钥管理", def: "生成、存储、轮换、授予与销毁密钥的全过程，通常比算法选择更关键。" },
  { term: "纵深/分段", def: "通过网络与信任边界分段，限制一个节点被攻破后的传播范围。" },
  { term: "RPO/RTO", def: "恢复点目标（可接受数据损失）与恢复时间目标（可接受中断时间），备份与演练的设计依据。" },
  { term: "等级保护（MLPS）", def: "网络安全等级保护制度：按重要程度分五级，实行定级、备案、建设整改、等级测评与监督检查的闭环管理。" },
  { term: "定级备案", def: "确定系统等级（一至五级）并向公安机关备案；三级及以上需专家评审，备案后取得备案证明。" },
  { term: "等级测评", def: "测评机构依据 GB/T 28448 对已备案系统开展测评，对控制项给出符合/部分符合/不符合/不适用判定并出具测评报告。" },
  { term: "GB/T 22239-2019", def: "等保2.0《网络安全等级保护基本要求》：安全通用要求加云计算、移动互联、物联网、工控四类扩展要求。" },
  { term: "四值判定", def: "测评结果记录中单项控制点的判定口径：符合、部分符合、不符合、不适用。" },
  { term: "安全责任主体", def: "对系统安全负首要责任的运营使用单位，负责定级、备案、整改与配合检查。" }
];

const KB_COMMANDS = [
  {
    group: "系统与进程",
    items: [
      { cmd: "ss -lntup", desc: "查看监听端口与对应进程", note: "优先用 ss；netstat 是旧替代。" },
      { cmd: "ps aux --sort=-%mem | head", desc: "按内存占用排序查看进程", note: "head 控制输出行数。" },
      { cmd: "top -b -n1 | head -n 20", desc: "非交互式抓取一次负载/进程", note: "适合脚本与取证记录。" },
      { cmd: "free -h", desc: "内存与 Swap 概况", note: "关注 available 与 swap 使用。" },
      { cmd: "df -h", desc: "磁盘占用", note: "重点看根分区、日志目录与备份目录。" },
      { cmd: "systemctl list-units --state=running", desc: "列出运行中的服务", note: "对照基线排查多余服务。" },
      { cmd: "crontab -l", desc: "查看当前用户定时任务", note: "应急必查；系统级任务再看 /etc/cron*。" },
      { cmd: "uptime", desc: "1/5/15 分钟负载均值", note: "结合 CPU 核数判断负载。" }
    ]
  },
  {
    group: "网络与连通",
    items: [
      { cmd: "ip -br a", desc: "接口与 IP 一览", note: "对比预期地址与网卡。" },
      { cmd: "dig example.com +short", desc: "查询 DNS 解析结果", note: "Windows 可用 nslookup。" },
      { cmd: "ping -c 4 example.com", desc: "基础可达性测试", note: "ICMP 可能被防火墙禁止，不通不等于服务挂。" },
      { cmd: "curl -sSI https://example.com", desc: "只看响应头与状态码", note: "排查跳转、证书与安全头。" },
      { cmd: "traceroute example.com", desc: "探测网络路径", note: "Windows 用 tracert；仅授权网络。" }
    ]
  },
  {
    group: "防火墙",
    items: [
      { cmd: "ufw status verbose", desc: "查看 UFW 规则与默认策略", note: "Debian/Ubuntu 常用。" },
      { cmd: "ufw allow 443/tcp", desc: "放行 HTTPS 端口", note: "改规则前先确认 SSH 通道。" },
      { cmd: "firewall-cmd --list-all", desc: "查看 firewalld 规则", note: "RHEL 系常用。" },
      { cmd: "iptables -L -n -v", desc: "查看旧版 iptables 规则", note: "新系统多用 nftables。" },
      { cmd: "nft list ruleset", desc: "查看 nftables 规则集", note: "现代发行版默认。" }
    ]
  },
  {
    group: "SSH 与远程",
    items: [
      { cmd: "sshd -T | grep -Ei 'permitrootlogin|passwordauthentication'", desc: "查看实际生效的 SSH 策略", note: "sshd -T 输出的是合并后的生效值。" },
      { cmd: "ssh-keygen -t ed25519 -C \"comment\"", desc: "生成 ed25519 密钥对", note: "私钥文件权限保持 600。" },
      { cmd: "ssh -i ~/.ssh/id_ed25519 user@host", desc: "使用密钥登录", note: "首次连接核对指纹。" },
      { cmd: "last -n 20", desc: "查看最近登录记录", note: "lastb 看失败记录（需要相应权限）。" },
      { cmd: "scp file user@host:/path", desc: "通过 SSH 传输文件", note: "批量/增量同步用 rsync。" },
      { cmd: "rsync -avz --delete src/ user@host:/dst/", desc: "增量同步目录", note: "--delete 会删除目标多余文件，先 --dry-run。" }
    ]
  },
  {
    group: "Web 与 Nginx",
    items: [
      { cmd: "nginx -t", desc: "校验配置语法", note: "改配置先 -t 再 reload。" },
      { cmd: "nginx -T | grep -Ei 'server_tokens|autoindex'", desc: "检查版本泄露与目录列表配置", note: "-T 打印全部生效配置。" },
      { cmd: "systemctl reload nginx", desc: "平滑重载配置", note: "避免 restart 造成短暂断连。" },
      { cmd: "curl -sSI https://example.com | grep -Ei 'strict-transport|content-security|x-content-type|referrer-policy'", desc: "检查关键安全响应头", note: "结合业务验证 CSP。" },
      { cmd: "tail -f /var/log/nginx/error.log", desc: "实时查看错误日志", note: "access.log 同理。" }
    ]
  },
  {
    group: "数据库",
    items: [
      { cmd: "mysqldump --single-transaction --routines --triggers --events -u user -p db > db.sql", desc: "逻辑备份单个数据库", note: "--single-transaction 通常适合 InnoDB。" },
      { cmd: "mysql -u root -p -e \"SELECT user, host, plugin FROM mysql.user;\"", desc: "审计数据库用户与来源主机", note: "只读查询，注意输出脱敏。" },
      { cmd: "mysql -u root -p -e \"SHOW PROCESSLIST;\"", desc: "查看当前连接与查询", note: "排查锁、慢查询与异常连接。" },
      { cmd: "mysql --version", desc: "查看数据库版本", note: "版本要与已知漏洞对照。" }
    ]
  },
  {
    group: "日志与审计",
    items: [
      { cmd: "journalctl -u nginx --since \"1 hour ago\" -n 100", desc: "按时间查看服务日志", note: "时间范围可调整。" },
      { cmd: "tail -f /var/log/auth.log", desc: "实时查看认证日志", note: "RHEL 系通常为 /var/log/secure。" },
      { cmd: "grep -E ' (401|403|500) ' /var/log/nginx/access.log | tail -n 50", desc: "筛出异常状态码的访问", note: "结合 IP、UA、路径与频率。" },
      { cmd: "find /var/www -type f -mtime -1", desc: "查找近 1 天修改过的文件", note: "应急排查高频命令。" },
      { cmd: "sha256sum file", desc: "计算文件摘要", note: "用于完整性对比与证据固定。" },
      { cmd: "timedatectl", desc: "查看时间与时区", note: "时间同步是日志关联的前提。" }
    ]
  },
  {
    group: "加密与证书",
    items: [
      { cmd: "openssl s_client -connect example.com:443 -servername example.com &lt;/dev/null", desc: "查看握手与证书链", note: "输出较长，可配合管道过滤。" },
      { cmd: "openssl x509 -in cert.pem -noout -subject -dates", desc: "查看证书主体与有效期", note: "批量检查用循环。" },
      { cmd: "openssl req -new -newkey rsa:4096 -nodes -keyout key.pem -out req.csr", desc: "生成私钥与证书请求", note: "-nodes 表示私钥不加密；生产密钥应走密钥管理。" },
      { cmd: "openssl rand -base64 32", desc: "生成随机秘密", note: "令牌/密钥类材料的生成示例。" },
      { cmd: "openssl dgst -sha256 file", desc: "计算 SHA-256 摘要", note: "等价于 sha256sum。" },
      { cmd: "gpg --symmetric --cipher-algo AES256 file", desc: "对称加密文件", note: "会提示设置口令；口令丢失无法恢复。" }
    ]
  },
  {
    group: "备份与传输",
    items: [
      { cmd: "tar -czf site.tar.gz -C /path .", desc: "打包并压缩目录", note: "排除缓存/日志等不必要内容。" },
      { cmd: "tar -tzf site.tar.gz", desc: "列出压缩包内容", note: "还原前先确认结构。" },
      { cmd: "rsync -avz --delete src/ user@host:/dst/", desc: "增量同步到远程", note: "--delete 危险，先 --dry-run。" },
      { cmd: "scp -r dir user@host:/path", desc: "递归传输目录", note: "走 SSH 加密通道。" },
      { cmd: "zip -r site.zip dir", desc: "打包为 zip", note: "Windows 环境常见格式。" }
    ]
  },
  {
    group: "等保核查",
    items: [
      { cmd: "grep -E \"PASS_MAX_DAYS|PASS_MIN_DAYS|PASS_MIN_LEN|PASS_WARN_AGE\" /etc/login.defs", desc: "口令策略基线核查", note: "核查口令最长使用期限、最短长度与到期提醒四项。" },
      { cmd: "grep -E \"^(PermitRootLogin|PasswordAuthentication|MaxAuthTries)\" /etc/ssh/sshd_config", desc: "SSH 登录基线核查", note: "PermitRootLogin 建议为 no，配合 sudo 使用。" },
      { cmd: "systemctl is-active auditd && auditctl -s", desc: "审计服务与规则状态", note: "审计未开启或未转存是高频不符合项。" },
      { cmd: "timedatectl status | grep -iE \"synchronized|NTP\"", desc: "时间同步核查", note: "日志关联与证书有效期依赖准确时间。" },
      { cmd: "last -10; lastb -10", desc: "登录成功/失败记录", note: "核查登录失败处理策略是否生效。" },
      { cmd: "crontab -l 2>/dev/null; cat /etc/crontab", desc: "备份/更新计划任务", note: "确认备份计划存在且最近执行成功。" },
      { cmd: "ss -lntup", desc: "监听端口盘点", note: "对照业务清单核查是否有非必要端口开放。" },
      { cmd: "find /var/log -type f -mtime -30 | wc -l", desc: "日志留存粗查", note: "日志留存期限按等级要求，一般不少于六个月。" }
    ]
  }
];

window.KB_CATEGORIES = KB_CATEGORIES;
window.KB_TOOLS = KB_TOOLS;
window.KB_GLOSSARY = KB_GLOSSARY;
window.KB_COMMANDS = KB_COMMANDS;

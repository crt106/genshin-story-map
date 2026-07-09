# 访问统计接入方案

站点部署在 GitHub Pages 上，本身没有服务端写入能力。访问量、停留时长这类指标需要接第三方或自托管统计后台；站点只保留可配置的脚本入口，后台账号权限由服务商控制。

## 当前推荐

推荐先用 Umami。

- 后台默认需要登录，适合“只给自己看”。
- 可用 Umami Cloud，也可以后自托管迁移。
- 无需在仓库里提交统计 ID；通过 GitHub Actions repository variables 注入。
- 可看 views、visitors、visits、bounce rate、visit duration 等基础指标。

注意：Umami 的 visit duration 按一次访问中首尾事件时间差估算，单页停留且没有后续事件时不会很精确。如果后续非常在意单页阅读时长，优先改用 GA4，或给 Umami 增加自定义心跳事件。

## 已支持的变量

在 GitHub 仓库 `Settings -> Secrets and variables -> Actions -> Variables` 添加变量后，下一次部署会自动生效。

### Umami

```text
PUBLIC_ANALYTICS_PROVIDER=umami
PUBLIC_UMAMI_SCRIPT_URL=https://cloud.umami.is/script.js
PUBLIC_UMAMI_WEBSITE_ID=<你的 website id>
PUBLIC_ANALYTICS_DOMAINS=crt106.github.io
```

自托管时可额外设置：

```text
PUBLIC_UMAMI_HOST_URL=https://stats.example.com
```

### GA4

```text
PUBLIC_ANALYTICS_PROVIDER=ga4
PUBLIC_GA_MEASUREMENT_ID=G-XXXXXXXXXX
```

GA4 对平均互动时长更成熟，但脚本更重，后台也更复杂。

### Cloudflare Web Analytics

```text
PUBLIC_ANALYTICS_PROVIDER=cloudflare
PUBLIC_CLOUDFLARE_TOKEN=<Cloudflare beacon token>
```

Cloudflare Web Analytics 免费且简单，基础指标包括 visits、page views、page load time 和 Core Web Vitals；如果停留时长是核心指标，它不如 Umami 或 GA4 合适。

## 本地验证

默认本地开发不注入统计脚本。需要临时验证时可加：

```powershell
$env:PUBLIC_ANALYTICS_ENABLE_DEV='true'
$env:PUBLIC_ANALYTICS_PROVIDER='umami'
$env:PUBLIC_UMAMI_SCRIPT_URL='https://cloud.umami.is/script.js'
$env:PUBLIC_UMAMI_WEBSITE_ID='<你的 website id>'
npm run build
```

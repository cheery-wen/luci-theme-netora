# Netora LuCI Theme (`luci-theme-netora`)

面向官方 **OpenWrt 25.12** 及后续兼容版本的现代响应式 LuCI 主题，基于 LuCI Ucode 模板与原生前端架构构建。

## 核心特性

- **独立品牌与零第三方字体依赖**：原创网络节点与路由器几何品牌标识、浅色/深色 Logo、多分辨率 `favicon.ico` 及统一规范的 SVG 图标集；移除旧版图标字体与未核实授权字体，采用轻量系统原生字体栈与等宽数字对齐（`tabular-nums`）。
- **全尺寸响应式布局**：适配桌面、平板与手机；顶部导航、可折叠深蓝侧边栏、内容卡片、表单与标签页自适应缩放，宽表格使用独立横向滚动容器（`.netora-table-scroll`），避免页面级横向溢出。
- **物理端口与网络接口交互**：
  - 物理端口采用响应式网格，默认展示名称与连接状态，点击或使用键盘 `Enter` / `Space` 展开/收起上传下载统计，并在 LuCI 定时刷新时保持展开状态。
  - 逻辑网络接口卡片按接口标识独立关联 DOM，默认展示协议、状态、设备与 IPv4/IPv6 地址，按需展开 TX/RX 与数据包统计。
- **官方 LuCI 25.12 完整兼容**：
  - 适配 `status_leases`、`status_leases4`、`status_leases6`、`status_self_generated`、`lease4_status_table`、`lease6_status_table`、`self_generated_status_table`、`wifi_assoclist_table` 等表格。
  - 修复系统设置页与备份/升级页（`admin/system/system`、`admin/system/flash`）标签面板同时堆叠显示的问题，严格遵循 `[data-tab-active]` 显示规范。
  - 内存与存储进度条统一 `16px` 高度，不覆盖官方动态计算的宽度比例。

## 目录结构

```text
luci-theme-netora/
├── .github/workflows/build.yml
├── htdocs/luci-static/
│   ├── netora/
│   │   ├── icons/*.svg
│   │   ├── cascade.css
│   │   └── favicon.ico
│   └── resources/menu-netora.js
├── root/etc/uci-defaults/30_luci-theme-netora
├── ucode/template/themes/netora/
│   ├── header.ut
│   └── footer.ut
├── LICENSE
├── Makefile
├── NOTICE
└── README.md
```

## 构建与安装

### 1. 使用 OpenWrt 25.12 SDK 编译

```sh
# 在 OpenWrt 25.12 SDK 根目录执行
./scripts/feeds update -a
./scripts/feeds install -a
cp -r /path/to/luci-theme-netora package/luci-theme-netora
make defconfig
make package/luci-theme-netora/compile V=s
```

也可直接推送到 GitHub 仓库后使用 `.github/workflows/build.yml` 自动触发 **OpenWrt 25.12.6 x86_64 SDK** 构建并下载编译产物 `luci-theme-netora-openwrt-25.12.6-x86_64`。

### 2. 安装与旧主题迁移

- **OpenWrt 25.12（apk）**：
  ```sh
  apk add --allow-untrusted luci-theme-netora*.apk
  ```
- **兼容 opkg**：
  ```sh
  opkg install luci-theme-netora*.ipk
  ```
- 安装脚本会自动注册 `luci.themes.Netora='/luci-static/netora'`；若系统此前使用已移除的旧主题导致 `luci.main.mediaurlbase` 指向无效路径，安装阶段会自动安全迁移至 `/luci-static/netora` 并清理 LuCI 缓存，避免无法进入 Web 界面。
- 卸载时若当前主题为 Netora，将自动回退至 `bootstrap` 或系统内其他可用主题。

## 版权与许可证

本项目采用 **Apache License 2.0** 开源，详细版权与组件归属说明请参阅 `LICENSE` 与 `NOTICE`。

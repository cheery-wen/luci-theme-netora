# Netora LuCI Theme (`luci-theme-netora`)

面向官方 OpenWrt 25.12 及后续兼容版本的现代响应式 LuCI 主题，基于 LuCI Ucode 模板与原生前端架构构建。

## 核心特性

- **独立品牌与零第三方字体依赖**：原创网络节点与路由器几何品牌标识（`logo.svg`、`logo-mark.svg`）、多分辨率 `favicon.ico` 及统一规范的 SVG 图标集；移除旧版图标字体与未核实授权字体，采用轻量系统原生字体栈与等宽数字对齐（`tabular-nums`）。支持亮色、暗色和自动三种主题模式，可手动切换，也可选择跟随系统外观设置自动切换，并保存用户选择。
- **全尺寸响应式布局**：适配桌面、平板与手机；顶部导航、可折叠深蓝侧边栏、内容卡片、表单与标签页自适应缩放；桌面与平板端保留标准多列表格及横向滚动容器（`.netora-table-scroll`），手机端（`<= 640px`）将 DHCP 租约、无线客户端等宽表格自动排布为双列卡片，避免页面级横向溢出。
- **物理端口与网络接口交互**：
  - 物理端口采用响应式网格，默认展示名称、速率与连接状态，点击或使用键盘 `Enter` / `Space` 展开或收起详细统计浮层，并在 LuCI 定时刷新时保持展开状态。
  - 网络接口页在移动端自动转为双列卡片与底部对齐操作按钮，兼容长 IPv6 地址与 MAC 地址折行显示。
- **官方 LuCI 25.12 完整兼容**：
  - 适配 `status_leases`、`status_leases4`、`status_leases6`、`status_self_generated`、`lease4_status_table`、`lease6_status_table`、`self_generated_status_table`、`wifi_assoclist_table` 等表格。
  - 修复系统设置页与备份/升级页（`admin/system/system`、`admin/system/flash`）标签面板同时堆叠显示的问题，严格遵循 `[data-tab-active]` 显示规范。
  - 内存与存储进度条统一 `16px` 高度，不覆盖官方动态计算的宽度比例；支持「保存并应用」下拉菜单与 `#modal_overlay` 进度提示弹窗。

## 目录结构

    luci-theme-netora/
    ├── .github/
    │   └── workflows/
    │       └── build.yml
    ├── htdocs/
    │   └── luci-static/
    │       ├── netora/
    │       │   ├── icons/
    │       │   │   └── *.svg
    │       │   ├── cascade.css
    │       │   └── favicon.ico
    │       └── resources/
    │           └── menu-netora.js
    ├── root/
    │   └── etc/
    │       └── uci-defaults/
    │           └── 30_luci-theme-netora
    ├── ucode/
    │   └── template/
    │       └── themes/
    │           └── netora/
    │               ├── header.ut
    │               └── footer.ut
    ├── LICENSE
    ├── Makefile
    ├── NOTICE
    └── README.md

## 构建与安装

### 1. 使用 OpenWrt 25.12 SDK 编译

在 OpenWrt 25.12 SDK 根目录执行：

    ./scripts/feeds update -a
    ./scripts/feeds install -a

    cp -r /path/to/luci-theme-netora package/luci-theme-netora

    echo "CONFIG_PACKAGE_luci-theme-netora=m" >> .config

    make defconfig
    make package/luci-theme-netora/compile V=s

也可以通过 GitHub Actions 手动触发 `.github/workflows/build.yml`，使用官方 OpenWrt 25.12.6 x86_64 SDK 编译，并产出 `luci-theme-netora-openwrt-25.12.6-x86_64` 构建产物。

### 2. 安装与卸载回退

**OpenWrt 25.12（APK）：**

    apk add --allow-untrusted luci-theme-netora*.apk

**兼容 opkg 的系统：**

    opkg install luci-theme-netora*.ipk

**安装说明：**

- 安装脚本会自动注册 `luci.themes.Netora='/luci-static/netora'`。
- 若系统此前使用已移除的旧主题，导致 `luci.main.mediaurlbase` 指向无效路径，安装阶段会自动安全迁移至 `/luci-static/netora` 并清理 LuCI 缓存。
- 卸载时若当前主题为 Netora，将自动校验并回退至 `bootstrap` 或系统内其他有效可用主题。

## 版权与许可证

本项目采用 Apache License 2.0 开源，详细版权与组件归属说明请参阅 `LICENSE` 与 `NOTICE`。


# Netora — OpenWrt LuCI 主题

Netora 是一款面向 OpenWrt 25.12 的现代化 LuCI 主题，采用简洁的界面设计和响应式布局，让路由器管理更加直观、舒适。

## 主要功能

- 独立品牌标识及配套 SVG 图标。
- 支持桌面、平板和手机自适应布局。
- 支持浅色与深色界面。
- 可折叠侧边菜单。
- 优化网络接口、物理端口及 DHCP 信息展示。
- 优化系统状态、内存和存储信息展示。
- 适配 OpenWrt 25.12 官方 LuCI。

## 安装

下载对应的安装包：

**APK：**

```sh
apk add --allow-untrusted luci-theme-netora*.apk
```

**IPK：**

```sh
opkg install luci-theme-netora*.ipk
```

安装后，在 LuCI 的「系统 → 系统 → 语言和界面」中选择 Netora。

## 编译

项目提供 GitHub Actions 自动构建流程，可在仓库 Actions 页面手动触发构建。

## 许可证

本项目采用 Apache-2.0 许可证，详细信息请参阅 [LICENSE](LICENSE) 和 [NOTICE](NOTICE)。

## 项目地址

[Netora GitHub](https://github.com/cheery-wen/luci-theme-netora)

**Netora — A clearer view of your network.**

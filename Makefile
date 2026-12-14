#
# Netora LuCI Theme
# Modern responsive LuCI theme for official OpenWrt 25.12+
#
# Copyright (C) 2026 Netora Theme Contributors
# Licensed under the Apache License, Version 2.0
#

include $(TOPDIR)/rules.mk

LUCI_TITLE:=Netora Theme
LUCI_DEPENDS:=+luci-base

PKG_LICENSE:=Apache-2.0
PKG_LICENSE_FILES:=LICENSE NOTICE
LUCI_URL:=https://github.com/cheery-wen/luci-theme-netora

# Register the theme when installed on an already running system.
# Safely migrate mediaurlbase if it points to a removed legacy theme.
# Firmware image installations use the uci-defaults script on first boot.
define Package/luci-theme-netora/postinst
#!/bin/sh

[ -n "$${IPKG_INSTROOT}" ] || {
	uci set luci.themes.Netora='/luci-static/netora'

	current_theme="$$(uci -q get luci.main.mediaurlbase)"
	case "$$current_theme" in
		""|"/luci-static/opentomato")
			if [ ! -d /www/luci-static/opentomato ] || \
				[ ! -f /usr/share/ucode/luci/template/themes/opentomato/header.ut ]; then
				uci -q delete luci.themes.OpenTomato
				uci set luci.main.mediaurlbase='/luci-static/netora'
			fi
			;;
		*)
			theme_dir="$${current_theme#/luci-static/}"
			if [ -n "$$theme_dir" ] && [ "$$theme_dir" != "$$current_theme" ] && \
				[ ! -f "/usr/share/ucode/luci/template/themes/$$theme_dir/header.ut" ]; then
				uci set luci.main.mediaurlbase='/luci-static/netora'
			fi
			;;
	esac

	uci commit luci

	rm -f /tmp/luci-indexcache.*
	rm -rf /tmp/luci-modulecache/
	/etc/init.d/rpcd reload 2>/dev/null || true
}

exit 0
endef

define Package/luci-theme-netora/postrm
#!/bin/sh

case "$$1" in
	*upgrade*) exit 0 ;;
esac

[ -n "$${IPKG_INSTROOT}" ] || {
	uci -q delete luci.themes.Netora

	if [ "$$(uci -q get luci.main.mediaurlbase)" = "/luci-static/netora" ]; then
		if [ -d /www/luci-static/bootstrap ] &&
			[ -f /usr/share/ucode/luci/template/themes/bootstrap/header.ut ]; then
			uci set luci.main.mediaurlbase='/luci-static/bootstrap'
		else
			fallback_theme="$$(uci -q show luci.themes | sed -n "s/^luci\.themes\.[^=]*='\([^']*\)'$$/\1/p" | head -n 1)"
			if [ -n "$$fallback_theme" ]; then
				uci set luci.main.mediaurlbase="$$fallback_theme"
			fi
		fi
	fi

	uci commit luci

	rm -f /tmp/luci-indexcache* /tmp/luci-modulecache/* >/dev/null 2>&1 || true
	/etc/init.d/rpcd reload 2>/dev/null || true
}

exit 0
endef

include $(TOPDIR)/feeds/luci/luci.mk

# call BuildPackage - OpenWrt buildroot signature

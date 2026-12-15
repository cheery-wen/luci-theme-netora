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

PKG_VERSION:=1.0.0
PKG_RELEASE:=10

PKG_LICENSE:=Apache-2.0
PKG_LICENSE_FILES:=LICENSE NOTICE
LUCI_URL:=https://github.com/cheery-wen/luci-theme-netora

# Register the theme when installed on an already running system.
# Safely migrate mediaurlbase if it points to a removed or missing theme.
# Firmware image installations use the uci-defaults script on first boot.
define Package/luci-theme-netora/postinst
#!/bin/sh

[ -n "$${IPKG_INSTROOT}" ] || {
	uci set luci.themes.Netora='/luci-static/netora'

	current_theme="$$(uci -q get luci.main.mediaurlbase)"
	if [ -z "$$current_theme" ]; then
		uci set luci.main.mediaurlbase='/luci-static/netora'
	else
		theme_dir="$${current_theme#/luci-static/}"
		if [ -n "$$theme_dir" ] && [ "$$theme_dir" != "$$current_theme" ]; then
			if [ ! -d "/www/luci-static/$$theme_dir" ] || \
				[ ! -f "/usr/share/ucode/luci/template/themes/$$theme_dir/header.ut" ]; then
				uci set luci.main.mediaurlbase='/luci-static/netora'
			fi
		fi
	fi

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
	# Keep registration intact if Netora files still exist (e.g. during upgrade)
	if [ -f /usr/share/ucode/luci/template/themes/netora/header.ut ] && \
		[ -d /www/luci-static/netora ]; then
		exit 0
	fi

	uci -q delete luci.themes.Netora

	if [ "$$(uci -q get luci.main.mediaurlbase)" = "/luci-static/netora" ]; then
		if [ -d /www/luci-static/bootstrap ] && \
			[ -f /usr/share/ucode/luci/template/themes/bootstrap/header.ut ]; then
			uci set luci.main.mediaurlbase='/luci-static/bootstrap'
		else
			fallback_theme=""
			for candidate in $$(uci -q show luci.themes | sed -n "s/^luci\.themes\.[^=]*='\([^']*\)'$$/\1/p"); do
				[ "$$candidate" = "/luci-static/netora" ] && continue
				tdir="$${candidate#/luci-static/}"
				if [ -n "$$tdir" ] && [ "$$tdir" != "$$candidate" ] && \
					[ -d "/www/luci-static/$$tdir" ] && \
					[ -f "/usr/share/ucode/luci/template/themes/$$tdir/header.ut" ]; then
					fallback_theme="$$candidate"
					break
				fi
			done

			if [ -n "$$fallback_theme" ]; then
				uci set luci.main.mediaurlbase="$$fallback_theme"
			else
				uci -q delete luci.main.mediaurlbase
			fi
		fi
	fi

	uci commit luci

	rm -f /tmp/luci-indexcache*
	rm -rf /tmp/luci-modulecache/
	/etc/init.d/rpcd reload 2>/dev/null || true
}

exit 0
endef

define Build/Prepare/luci-theme-netora
	$(SED) 's/@PKG_VERSION@/$(PKG_VERSION)/g; s/@PKG_RELEASE@/$(PKG_RELEASE)/g' \
		$(PKG_BUILD_DIR)/ucode/template/themes/netora/header.ut \
		$(PKG_BUILD_DIR)/ucode/template/themes/netora/footer.ut
endef

LUCI_MINIFY_CSS:=0
CONFIG_LUCI_CSSTIDY:=

include $(TOPDIR)/feeds/luci/luci.mk

# call BuildPackage - OpenWrt buildroot signature

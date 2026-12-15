'use strict';
'require baseclass';
'require ui';

/*
 * Netora LuCI Theme — Menu & Responsive UI Controller
 * Copyright (C) 2026 Netora Theme Contributors
 * Licensed under the Apache License, Version 2.0
 */

return baseclass.extend({
	__init__() {
		this._openTooltipKey = null;
		this._pendingNodes = new Set();
		this._rafId = null;
		this.initThemeSwitcher();

		ui.menu.load().then((tree) => {
			this.render(tree);
			this.initSidebar();
			this.initKeyboardShortcuts();
			this.initResponsiveLayout();
		}).catch((err) => {
			console.error('Netora menu loading failed:', err);
		}).then(() => {
			const loading = document.querySelector('.main > .loading');
			if (loading)
				loading.style.display = 'none';
		});

		window.addEventListener('pageshow', () => {
			const loading = document.querySelector('.main > .loading');
			if (loading)
				loading.style.display = 'none';

			if (this._syncBreakpoint)
				this._syncBreakpoint();

			if (this.isMobile && this.sidebarOpen && this.setSidebarState)
				this.setSidebarState(false);
		});
	},

	render(tree) {
		const dispatchpath = L.env.dispatchpath || [];

		this.renderModeMenu(tree);

		if (dispatchpath.length >= 3) {
			let node = tree;
			let url = '';

			for (let i = 0; i < 3 && node; i++) {
				const children = node.children;

				if (!children || !children[dispatchpath[i]]) {
					node = null;
					break;
				}

				node = children[dispatchpath[i]];
				url += (url ? '/' : '') + dispatchpath[i];
			}

			if (node)
				this.renderTabMenu(node, url, dispatchpath, 0);
		}
	},

	renderModeMenu(tree) {
		const container = document.querySelector('#modemenu');
		const wrapper = document.querySelector('.modemenu-buttons');
		const mainmenu = document.querySelector('#mainmenu');
		const requestpath = L.env.requestpath || [];
		const children = ui.menu.getChildren(tree);

		if (!container || !mainmenu)
			return;

		container.textContent = '';
		mainmenu.textContent = '';

		children.forEach((child, index) => {
			const isActive = requestpath.length
				? child.name === requestpath[0]
				: index === 0;

			container.appendChild(E('li', {
				'class': isActive ? 'active' : ''
			}, [
				E('a', {
					'href': L.url(child.name),
					'data-name': child.name
				}, [ _(child.title) ])
			]));

			if (isActive)
				this.renderMainMenu(child, child.name, requestpath);
		});

		if (container.children.length > 1) {
			container.style.display = '';
			if (wrapper)
				wrapper.style.display = '';
		}

		if (mainmenu.children.length > 0)
			mainmenu.style.display = '';
	},

	renderMainMenu(tree, url, requestpath) {
		const container = document.querySelector('#mainmenu');
		const ul = E('ul', { 'class': 'nav' });
		const children = ui.menu.getChildren(tree);

		children.forEach((child) => {
			const childUrl = url + '/' + child.name;
			const submenu = ui.menu.getChildren(child);

			if (submenu.length > 0) {
				const isExpanded = requestpath[1] === child.name;
				const li = E('li', {
					'class': 'slide' + (isExpanded ? ' active' : '')
				});

				const link = E('a', {
					'class': 'menu' + (isExpanded ? ' active' : ''),
					'href': '#',
					'data-title': child.title,
					'data-name': child.name,
					'aria-expanded': isExpanded ? 'true' : 'false'
				}, [ _(child.title) ]);

				const sublist = E('ul', {
					'class': 'slide-menu',
					'style': isExpanded ? 'display:block' : 'display:none'
				});

				submenu.forEach((item) => {
					const itemUrl = childUrl + '/' + item.name;
					const isActive = requestpath[1] === child.name &&
						requestpath[2] === item.name;

					const subLink = E('a', {
						'href': L.url(itemUrl),
						'data-title': item.title,
						'data-name': item.name
					}, [ _(item.title) ]);

					subLink.addEventListener('click', () => {
						if (this.isMobile && this.sidebarOpen && this.setSidebarState)
							this.setSidebarState(false);
					});

					sublist.appendChild(E('li', {
						'class': isActive ? 'active' : ''
					}, [ subLink ]));
				});

				link.addEventListener('click', (ev) => {
					ev.preventDefault();

					const expanded = sublist.style.display !== 'none';

					if (!expanded) {
						ul.querySelectorAll(':scope > li.slide').forEach((otherLi) => {
							if (otherLi === li)
								return;

							const otherLink = otherLi.querySelector(':scope > a.menu');
							const otherSub = otherLi.querySelector(':scope > ul.slide-menu');

							if (otherSub)
								otherSub.style.display = 'none';
							if (otherLink) {
								otherLink.classList.remove('active');
								otherLink.setAttribute('aria-expanded', 'false');
							}
							otherLi.classList.remove('active');
						});
					}

					sublist.style.display = expanded ? 'none' : 'block';
					link.classList.toggle('active', !expanded);
					li.classList.toggle('active', !expanded);
					link.setAttribute('aria-expanded', expanded ? 'false' : 'true');
				});

				li.appendChild(link);
				li.appendChild(sublist);
				ul.appendChild(li);
			}
			else {
				const isActive = requestpath[1] === child.name;
				const leafLink = E('a', {
					'href': L.url(childUrl),
					'data-title': child.title,
					'data-name': child.name
				}, [ _(child.title) ]);

				leafLink.addEventListener('click', () => {
					if (this.isMobile && this.sidebarOpen && this.setSidebarState)
						this.setSidebarState(false);
				});

				ul.appendChild(E('li', {
					'class': isActive ? 'active' : ''
				}, [ leafLink ]));
			}
		});

		container.appendChild(ul);
	},

	renderTabMenu(tree, url, dispatchpath, level) {
		const container = document.querySelector('#tabmenu');

		if (!container)
			return;

		if (level === 0)
			container.textContent = '';

		const ul = E('ul', { 'class': 'tabs' });
		const children = ui.menu.getChildren(tree);
		let activeNode = null;
		let activeName = null;

		children.forEach((child) => {
			const isActive = dispatchpath[3 + level] === child.name;

			ul.appendChild(E('li', {
				'class': 'tabmenu-item-%s %s'.format(
					child.name,
					isActive ? 'active' : ''
				)
			}, [
				E('a', {
					'href': L.url(url, child.name),
					'data-name': child.name
				}, [ _(child.title) ])
			]));

			if (isActive) {
				activeNode = child;
				activeName = child.name;
			}
		});

		if (ul.children.length === 0)
			return;

		container.appendChild(ul);
		container.style.display = '';

		if (activeNode)
			this.renderTabMenu(
				activeNode,
				url + '/' + activeName,
				dispatchpath,
				level + 1
			);
	},


	initThemeSwitcher() {
		const switcher = document.getElementById('netora-theme-switcher');
		const btn = document.getElementById('netora-theme-btn');
		const menu = document.getElementById('netora-theme-menu');

		if (!switcher || !btn || !menu || this._themeSwitcherBound)
			return;

		this._themeSwitcherBound = true;
		const mediaQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

		const applyTheme = (mode, persist) => {
			const validMode = (mode === 'light' || mode === 'dark' || mode === 'auto') ? mode : 'auto';
			const isDark = validMode === 'dark' || (validMode === 'auto' && Boolean(mediaQuery && mediaQuery.matches));
			const root = document.documentElement;

			root.setAttribute('data-theme-mode', validMode);
			root.setAttribute('data-theme', isDark ? 'dark' : 'light');
			root.style.colorScheme = isDark ? 'dark' : 'light';

			const meta = document.getElementById('netora-theme-color');
			if (meta)
				meta.setAttribute('content', isDark ? '#0f172a' : '#1e40af');

			menu.querySelectorAll('.netora-theme-option').forEach((opt) => {
				const active = opt.getAttribute('data-mode') === validMode;
				opt.classList.toggle('active', active);
				opt.setAttribute('aria-checked', active ? 'true' : 'false');
			});

			if (persist) {
				try {
					localStorage.setItem('netora-theme-mode', validMode);
				} catch (e) {}
			}
		};

		const closeMenu = () => {
			switcher.classList.remove('open');
			btn.setAttribute('aria-expanded', 'false');
		};

		let savedMode = 'auto';
		try {
			savedMode = localStorage.getItem('netora-theme-mode') || 'auto';
		} catch (e) {}
		applyTheme(savedMode, false);

		btn.addEventListener('click', (ev) => {
			ev.stopPropagation();
			const willOpen = !switcher.classList.contains('open');
			switcher.classList.toggle('open', willOpen);
			btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
		});

		menu.addEventListener('click', (ev) => {
			const option = ev.target.closest('.netora-theme-option');
			if (!option)
				return;

			ev.stopPropagation();
			applyTheme(option.getAttribute('data-mode'), true);
			closeMenu();
		});

		document.addEventListener('click', (ev) => {
			if (!switcher.contains(ev.target))
				closeMenu();
		});

		document.addEventListener('keydown', (ev) => {
			if (ev.key === 'Escape' && switcher.classList.contains('open')) {
				closeMenu();
				btn.focus();
			}
		});

		if (mediaQuery) {
			const onSystemChange = () => {
				if (document.documentElement.getAttribute('data-theme-mode') === 'auto')
					applyTheme('auto', false);
			};
			if (typeof mediaQuery.addEventListener === 'function')
				mediaQuery.addEventListener('change', onSystemChange);
			else if (typeof mediaQuery.addListener === 'function')
				mediaQuery.addListener(onSystemChange);
		}
	},

	initSidebar() {
		const toggle = document.querySelector('.showSide');
		const mask = document.querySelector('.darkMask');
		const mainLeft = document.querySelector('.main-left');
		const mainRight = document.querySelector('.main-right');

		if (!toggle || !mask || !mainLeft || !mainRight)
			return;

		this.sidebarOpen = false;
		this.isMobile = window.innerWidth <= 992;

		this.setSidebarState = (open) => {
			if (!this.isMobile)
				return;

			this.sidebarOpen = Boolean(open);

			mainLeft.style.width = this.sidebarOpen ? '16.5rem' : '0';
			mainLeft.style.visibility = this.sidebarOpen ? 'visible' : 'hidden';

			mask.style.display = this.sidebarOpen ? 'block' : 'none';
			mainRight.style.overflowY = this.sidebarOpen ? 'hidden' : '';
			toggle.setAttribute('aria-expanded', this.sidebarOpen ? 'true' : 'false');
		};

		const syncBreakpoint = this._syncBreakpoint = () => {
			const isMobile = window.innerWidth <= 992;

			if (isMobile === this.isMobile)
				return;

			this.isMobile = isMobile;
			this.sidebarOpen = false;

			mask.style.display = 'none';
			mainRight.style.overflowY = '';
			toggle.setAttribute('aria-expanded', 'false');

			if (isMobile) {
				mainLeft.style.width = '0';
				mainLeft.style.visibility = 'hidden';
			}
			else {
				mainLeft.style.width = '';
				mainLeft.style.visibility = '';
			}
		};

		toggle.addEventListener('click', () => {
			if (!this.isMobile)
				return;

			this.setSidebarState(!this.sidebarOpen);
		});

		mask.addEventListener('click', () => {
			this.setSidebarState(false);
		});

		document.addEventListener('keydown', (ev) => {
			if (ev.key === 'Escape' && this.isMobile && this.sidebarOpen)
				this.setSidebarState(false);
		});

		window.addEventListener('resize', syncBreakpoint);
		window.addEventListener('orientationchange', () => {
			window.setTimeout(syncBreakpoint, 100);
		});

		if (this.isMobile)
			this.setSidebarState(false);
		else {
			mainLeft.style.width = '';
			mainLeft.style.visibility = '';
			mask.style.display = 'none';
		}
	},

	initKeyboardShortcuts() {
		const pollStatus = document.getElementById('xhr_poll_status');
		if (!pollStatus || pollStatus.dataset.netoraKeyReady === 'true')
			return;

		pollStatus.dataset.netoraKeyReady = 'true';
		pollStatus.addEventListener('keydown', (ev) => {
			if (ev.key !== 'Enter' && ev.key !== ' ')
				return;

			ev.preventDefault();
			if (typeof XHR !== 'undefined')
				XHR.running() ? XHR.halt() : XHR.run();
		});
	},

	initResponsiveLayout() {
		const root = document.getElementById('maincontent');

		if (!root || this.contentObserver)
			return;

		const closeAllTooltips = (exceptEl) => {
			document.querySelectorAll('.cbi-tooltip-container.netora-tooltip-open').forEach((el) => {
				if (el !== exceptEl)
					el.classList.remove('netora-tooltip-open');
			});
			document.querySelectorAll('.netora-port-card[aria-expanded="true"]').forEach((card) => {
				if (!exceptEl || !card.contains(exceptEl))
					card.setAttribute('aria-expanded', 'false');
			});
			if (!exceptEl)
				this._openTooltipKey = null;
		};

		if (!this._tooltipDocBound) {
			this._tooltipDocBound = true;
			document.addEventListener('click', (ev) => {
				if (!ev.target.closest('.cbi-tooltip-container, .netora-port-card'))
					closeAllTooltips(null);
			});
			document.addEventListener('keydown', (ev) => {
				if (ev.key === 'Escape')
					closeAllTooltips(null);
			});
		}

		const isNestedTable = (el) => {
			let p = el.parentElement;
			while (p && p !== root) {
				if (p.matches('table, .table, .cbi-value-field'))
					return true;
				p = p.parentElement;
			}
			return false;
		};

		const mobileCardSelector = [
			'#status_leases',
			'#status_leases4',
			'#status_leases6',
			'#status_self_generated',
			'#lease_status_table',
			'#lease4_status_table',
			'#lease6_status_table',
			'#self_generated_status_table',
			'#wifi_assoclist_table',
			'.cbi-section-table'
		].join(', ');

		const markActionCells = (row) => {
			const cells = Array.from(row.children);
			cells.forEach((cell, idx) => {
				const isLast = idx === cells.length - 1;
				const hasAction = cell.classList.contains('cbi-section-actions') ||
					(isLast && Boolean(cell.querySelector('.cbi-button, .btn')));
				cell.classList.toggle('netora-actions-cell', hasAction);

				const colspan = parseInt(cell.getAttribute('colspan') || '1', 10);
				const barParent = Array.from(cell.querySelectorAll('div, span, p')).find((el) => {
					const styledKids = Array.from(el.children).filter((c) => {
						const st = c.getAttribute('style') || '';
						return st.includes('width') && st.includes('background');
					});
					return styledKids.length >= 2;
				});
				const directStyledKids = Array.from(cell.children).filter((c) => {
					const st = c.getAttribute('style') || '';
					return st.includes('width') && st.includes('background');
				});

				if (colspan > 1 || barParent || directStyledKids.length >= 2) {
					cell.classList.add('netora-full-row');
					(barParent || cell).classList.add('netora-bar-container');
				}
			});
		};

		const applyTableLabels = (table) => {
			let headerRow = table.querySelector(
				':scope > .thead > .tr, :scope > thead > tr, :scope > .tr.table-titles, :scope > .tr.cbi-section-table-titles, :scope > .tbody > .tr.table-titles, :scope > .tbody > .tr.cbi-section-table-titles'
			);

			if (!headerRow) {
				const firstRow = table.querySelector(':scope > .tr:first-child, :scope > .tbody > .tr:first-child, :scope > tbody > tr:first-child');
				if (firstRow && firstRow.querySelector(':scope > .th, :scope > th'))
					headerRow = firstRow;
			}

			const headers = headerRow
				? Array.from(headerRow.children).map((cell) => (cell.textContent || '').trim())
				: [];

			if (headerRow)
				headerRow.classList.add('netora-header-row');

			const hasHeaders = headers.some((h) => Boolean(h));
			const rows = table.querySelectorAll(':scope > .tbody > .tr, :scope > tbody > tr, :scope > .tr');

			rows.forEach((row) => {
				if (row === headerRow || row.classList.contains('netora-header-row') || row.classList.contains('table-titles') || row.classList.contains('cbi-section-table-titles') || row.classList.contains('placeholder'))
					return;

				markActionCells(row);

				if (!hasHeaders)
					return;

				Array.from(row.children).forEach((cell, idx) => {
					const label = headers[idx] || '';
					if (label && !cell.classList.contains('netora-actions-cell'))
						cell.setAttribute('data-label', label);
					else
						cell.removeAttribute('data-label');
				});
			});
		};

		const hasHeaderRow = (table) => {
			let headerRow = table.querySelector(
				':scope > .thead > .tr, :scope > thead > tr, :scope > .tr.table-titles, :scope > .tr.cbi-section-table-titles, :scope > .tbody > .tr.table-titles, :scope > .tbody > .tr.cbi-section-table-titles'
			);

			if (!headerRow) {
				const firstRow = table.querySelector(':scope > .tr:first-child, :scope > .tbody > .tr:first-child, :scope > tbody > tr:first-child');
				if (firstRow && firstRow.querySelector(':scope > .th, :scope > th'))
					headerRow = firstRow;
			}

			if (!headerRow)
				return false;

			return Array.from(headerRow.children).some((cell) => Boolean((cell.textContent || '').trim()));
		};

		const wrapTable = (table) => {
			if (!table || !table.parentElement)
				return;

			if (table.classList.contains('network-status-table'))
				return;

			if (isNestedTable(table))
				return;

			const isIfaceTable = table.classList.contains('cbi-section-table') && Boolean(table.querySelector('.ifacebox'));
			const isMobileCardTable = !isIfaceTable && (table.matches(mobileCardSelector) || hasHeaderRow(table));

			if (isIfaceTable)
				table.classList.add('netora-iface-table');
			else if (isMobileCardTable) {
				table.classList.add('netora-mobile-cards');
				applyTableLabels(table);
			}

			if (table.parentElement.classList.contains('netora-table-scroll')) {
				if (isIfaceTable)
					table.parentElement.classList.add('netora-iface-table-scroll');
				if (isMobileCardTable)
					table.parentElement.classList.add('netora-mobile-cards-scroll');
				return;
			}

			const wrapper = document.createElement('div');
			wrapper.className = 'netora-table-scroll';

			if (isIfaceTable)
				wrapper.classList.add('netora-iface-table-scroll');
			if (isMobileCardTable)
				wrapper.classList.add('netora-mobile-cards-scroll');

			table.before(wrapper);
			wrapper.appendChild(table);
		};

		const getPortKey = (card) => {
			const head = card.querySelector('.ifacebox-head');
			const label = head ? head.textContent.trim() : '';
			return label || card.getAttribute('data-port') || '';
		};

		/*
		 * Bootstrap-style compact port card:
		 * Keep TX/RX packet/byte stats tooltip on tap/hover while suppressing
		 * the "Part of network" tooltip attached to the port icon.
		 */
		const enhancePortCard = (card) => {
			if (card.dataset.netoraPortReady === 'true')
				return;

			const icon = card.querySelector('.ifacebox-body img[src*="/icons/port_"]');
			if (!icon)
				return;

			const tooltipBoxes = Array.from(card.querySelectorAll('.cbi-tooltip-container'));
			let statsTooltipBox = null;

			tooltipBoxes.forEach((box) => {
				if (box.querySelector('img[src*="/icons/port_"]') || box.querySelector('.cbi-tooltip .ifacebadge')) {
					box.classList.add('netora-hide-tooltip');
					box.classList.remove('netora-tooltip-open');
				}
				else if (!statsTooltipBox && box.querySelector('.cbi-tooltip')) {
					statsTooltipBox = box;
				}
			});

			card.classList.add('netora-port-card');
			card.dataset.netoraPortReady = 'true';

			if (!statsTooltipBox)
				return;

			const portKey = getPortKey(card);
			const isOpen = Boolean(portKey && this._openTooltipKey === portKey);

			card.setAttribute('tabindex', '0');
			card.setAttribute('role', 'button');
			card.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
			statsTooltipBox.classList.toggle('netora-tooltip-open', isOpen);

			const toggleDetails = () => {
				const willOpen = !statsTooltipBox.classList.contains('netora-tooltip-open');
				closeAllTooltips(willOpen ? statsTooltipBox : null);
				statsTooltipBox.classList.toggle('netora-tooltip-open', willOpen);
				card.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
				this._openTooltipKey = willOpen ? portKey : null;
			};

			card.addEventListener('click', (ev) => {
				if (ev.target.closest('a, button, input, select, textarea, .cbi-tooltip'))
					return;

				ev.stopPropagation();
				toggleDetails();
			});

			card.addEventListener('keydown', (ev) => {
				if (ev.key !== 'Enter' && ev.key !== ' ')
					return;

				if (ev.target.closest('a, button, input, select, textarea, .cbi-tooltip'))
					return;

				ev.preventDefault();
				toggleDetails();
			});
		};

		const enhanceTooltipContainer = (box) => {
			if (box.dataset.netoraTooltipReady === 'true')
				return;

			if (box.closest('.netora-port-card'))
				return;

			if (!box.querySelector('.cbi-tooltip'))
				return;

			box.dataset.netoraTooltipReady = 'true';
			box.addEventListener('click', (ev) => {
				if (ev.target.closest('.cbi-tooltip'))
					return;

				ev.stopPropagation();
				const willOpen = !box.classList.contains('netora-tooltip-open');
				closeAllTooltips(willOpen ? box : null);
				box.classList.toggle('netora-tooltip-open', willOpen);
			});
		};

		const processNode = (node) => {
			if (!node || node.nodeType !== Node.ELEMENT_NODE)
				return;

			const legends = node.matches('fieldset > legend')
				? [ node ]
				: Array.from(node.querySelectorAll('fieldset > legend'));

			legends.forEach((legend) => {
				if (legend.nextElementSibling?.classList.contains('panel-title'))
					return;

				const text = (legend.textContent || '').trim();
				if (!text)
					return;

				const title = document.createElement('span');
				title.className = 'panel-title';
				title.textContent = text;
				legend.after(title);
			});

			const allTables = node.matches('table, .table')
				? [ node ]
				: Array.from(node.querySelectorAll('table, .table'));
			allTables.forEach(wrapTable);

			const parentCardTable = node.closest?.('.netora-mobile-cards');
			if (parentCardTable)
				applyTableLabels(parentCardTable);

			const portCards = Array.from(node.querySelectorAll('.ifacebox')).filter((box) =>
				box.querySelector('.ifacebox-body img[src*="/icons/port_"]')
			);

			if (node.matches('.ifacebox') && node.querySelector('.ifacebox-body img[src*="/icons/port_"]'))
				portCards.push(node);

			const portParents = new Set(portCards.map((card) => card.parentElement).filter(Boolean));
			portParents.forEach((parent) => {
				const cards = Array.from(parent.children).filter((child) =>
					child.matches('.ifacebox') &&
					child.querySelector('.ifacebox-body img[src*="/icons/port_"]')
				);

				if (cards.length === 0)
					return;

				parent.classList.add('netora-port-grid');
				cards.forEach(enhancePortCard);
			});

			const tooltips = node.matches('.cbi-tooltip-container')
				? [ node ]
				: Array.from(node.querySelectorAll('.cbi-tooltip-container'));
			tooltips.forEach(enhanceTooltipContainer);
		};

		const flushPending = () => {
			this._rafId = null;
			const rawNodes = Array.from(this._pendingNodes);
			this._pendingNodes.clear();

			const nodes = rawNodes.filter((el) => {
				if (!el.isConnected)
					return false;
				let p = el.parentElement;
				while (p && p !== root) {
					if (this._pendingNodes.has(p) || rawNodes.includes(p))
						return false;
					p = p.parentElement;
				}
				return true;
			});

			nodes.forEach(processNode);
		};

		processNode(root);

		this.contentObserver = new MutationObserver((records) => {
			let hasWork = false;
			records.forEach((record) => {
				if (record.type === 'childList') {
					record.addedNodes.forEach((added) => {
						if (added.nodeType === Node.ELEMENT_NODE) {
							this._pendingNodes.add(added);
							hasWork = true;
						}
					});
					if (record.target && record.target.nodeType === Node.ELEMENT_NODE) {
						const cardTable = record.target.closest?.('.netora-mobile-cards');
						if (cardTable) {
							this._pendingNodes.add(cardTable);
							hasWork = true;
						}
					}
				}
				else if (record.type === 'attributes' && record.target && record.target.nodeType === Node.ELEMENT_NODE) {
					const target = record.target;
					if (record.attributeName === 'class') {
						const cardTable = target.closest?.('.netora-mobile-cards');
						if (cardTable && (target.matches('.tr, tr, .table, table'))) {
							this._pendingNodes.add(cardTable);
							hasWork = true;
						}
					}
					else if (record.attributeName === 'src' && target.matches('img[src*="/icons/port_"]')) {
						const ifaceBox = target.closest?.('.ifacebox');
						if (ifaceBox && ifaceBox.dataset.netoraPortReady !== 'true') {
							this._pendingNodes.add(ifaceBox);
							hasWork = true;
						}
					}
				}
				else if (record.type === 'characterData') {
					const parentEl = record.target?.parentElement;
					if (parentEl && parentEl.closest('.thead, thead, .table-titles, .cbi-section-table-titles, .netora-header-row, .th, th')) {
						const cardTable = parentEl.closest('.netora-mobile-cards');
						if (cardTable) {
							this._pendingNodes.add(cardTable);
							hasWork = true;
						}
					}
				}
			});

			if (hasWork && !this._rafId)
				this._rafId = window.requestAnimationFrame(flushPending);
		});

		this.contentObserver.observe(root, {
			childList: true,
			subtree: true,
			attributes: true,
			attributeFilter: ['class', 'src'],
			characterData: true
		});
	}
});

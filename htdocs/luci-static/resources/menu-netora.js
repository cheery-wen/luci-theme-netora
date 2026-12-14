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

					sublist.appendChild(E('li', {
						'class': isActive ? 'active' : ''
					}, [
						E('a', {
							'href': L.url(itemUrl),
							'data-title': item.title,
							'data-name': item.name
						}, [ _(item.title) ])
					]));
				});

				link.addEventListener('click', (ev) => {
					ev.preventDefault();

					const expanded = sublist.style.display !== 'none';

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

				ul.appendChild(E('li', {
					'class': isActive ? 'active' : ''
				}, [
					E('a', {
						'href': L.url(childUrl),
						'data-title': child.title,
						'data-name': child.name
					}, [ _(child.title) ])
				]));
			}
		});

		container.appendChild(ul);
	},

	renderTabMenu(tree, url, dispatchpath, level) {
		const container = document.querySelector('#tabmenu');

		if (!container)
			return;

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

			this.sidebarOpen = open;

			mainLeft.style.width = open ? '16.5rem' : '0';
			mainLeft.style.visibility = open ? 'visible' : 'hidden';

			mask.style.display = open ? 'block' : 'none';
			mainRight.style.overflowY = open ? 'hidden' : '';
			toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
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

		window.addEventListener('resize', () => {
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

		const applyTableLabels = (table) => {
			let headerRow = table.querySelector(
				':scope > .thead > .tr, :scope > thead > tr, :scope > .tr.table-titles, :scope > .tr.cbi-section-table-titles, :scope > .tbody > .tr.table-titles, :scope > .tbody > .tr.cbi-section-table-titles'
			);

			if (!headerRow) {
				const firstRow = table.querySelector(':scope > .tr:first-child, :scope > .tbody > .tr:first-child, :scope > tbody > tr:first-child');
				if (firstRow && firstRow.querySelector(':scope > .th, :scope > th'))
					headerRow = firstRow;
			}

			if (!headerRow)
				return;

			headerRow.classList.add('netora-header-row');

			const headers = Array.from(headerRow.children).map((cell) =>
				(cell.textContent || '').trim()
			);

			if (headers.every((h) => !h))
				return;

			const rows = table.querySelectorAll(':scope > .tbody > .tr, :scope > tbody > tr, :scope > .tr');
			rows.forEach((row) => {
				if (row === headerRow || row.classList.contains('netora-header-row') || row.classList.contains('table-titles') || row.classList.contains('cbi-section-table-titles') || row.classList.contains('placeholder'))
					return;

				Array.from(row.children).forEach((cell, idx) => {
					const label = headers[idx] || '';
					if (label && !cell.classList.contains('cbi-section-actions'))
						cell.setAttribute('data-label', label);
				});
			});
		};

		const wrapTable = (table) => {
			if (!table || !table.parentElement)
				return;

			if (table.classList.contains('network-status-table'))
				return;

			if (isNestedTable(table))
				return;

			const isIfaceTable = table.classList.contains('cbi-section-table') && Boolean(table.querySelector('.ifacebox'));
			const isMobileCardTable = !isIfaceTable && table.matches(mobileCardSelector);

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
		 * Argon-style port card:
		 * Keep TX/RX summary visible by default inside the card.
		 * Clicking or pressing Enter/Space toggles the detailed .cbi-tooltip panel.
		 */
		const enhancePortCard = (card) => {
			if (card.dataset.netoraPortReady === 'true')
				return;

			const icon = card.querySelector('.ifacebox-body img[src*="/icons/port_"]');
			const tooltipBox = card.querySelector('.cbi-tooltip-container');

			if (!icon)
				return;

			const portKey = getPortKey(card);
			const isOpen = Boolean(portKey && this._openTooltipKey === portKey);

			card.classList.add('netora-port-card');
			card.dataset.netoraPortReady = 'true';
			card.setAttribute('tabindex', '0');
			card.setAttribute('role', 'button');
			card.setAttribute('aria-expanded', isOpen ? 'true' : 'false');

			if (tooltipBox) {
				tooltipBox.classList.toggle('netora-tooltip-open', isOpen);
			}

			const toggleDetails = () => {
				if (!tooltipBox)
					return;

				const willOpen = !tooltipBox.classList.contains('netora-tooltip-open');
				closeAllTooltips(willOpen ? tooltipBox : null);
				tooltipBox.classList.toggle('netora-tooltip-open', willOpen);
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
			const nodes = Array.from(this._pendingNodes);
			this._pendingNodes.clear();
			nodes.forEach(processNode);
		};

		processNode(root);

		this.contentObserver = new MutationObserver((records) => {
			let hasElements = false;
			records.forEach((record) => {
				record.addedNodes.forEach((added) => {
					if (added.nodeType === Node.ELEMENT_NODE) {
						this._pendingNodes.add(added);
						hasElements = true;
					}
				});
			});

			if (hasElements && !this._rafId)
				this._rafId = window.requestAnimationFrame(flushPending);
		});

		this.contentObserver.observe(root, {
			childList: true,
			subtree: true
		});
	}
});

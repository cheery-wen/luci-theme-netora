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
		this._expandedPorts = new Set();
		this._expandedIfaces = new Set();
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

		const isNestedTable = (el) => {
			let p = el.parentElement;
			while (p && p !== root) {
				if (p.matches('table, .table, .cbi-value-field'))
					return true;
				p = p.parentElement;
			}
			return false;
		};

		const wrapTable = (table) => {
			if (!table || !table.parentElement)
				return;

			if (table.classList.contains('network-status-table'))
				return;

			if (isNestedTable(table))
				return;

			/* Mark interface section tables for Argon-style responsive card layout */
			if (table.classList.contains('cbi-section-table') && table.querySelector('.ifacebox'))
				table.classList.add('netora-iface-table');

			if (table.parentElement.classList.contains('netora-table-scroll')) {
				if (table.classList.contains('netora-iface-table'))
					table.parentElement.classList.add('netora-iface-table-scroll');
				return;
			}

			const wrapper = document.createElement('div');
			wrapper.className = 'netora-table-scroll';

			if (table.classList.contains('netora-iface-table'))
				wrapper.classList.add('netora-iface-table-scroll');

			table.before(wrapper);
			wrapper.appendChild(table);
		};

		const getPortKey = (card) => {
			const head = card.querySelector('.ifacebox-head');
			const label = head ? head.textContent.trim() : '';
			return label || card.getAttribute('data-port') || '';
		};

		const enhancePortCard = (card) => {
			if (card.dataset.netoraPortReady === 'true')
				return;

			const icon = card.querySelector('.ifacebox-body img[src*="/icons/port_"]');
			const statsContainer = card.lastElementChild?.querySelector('.cbi-tooltip-container');

			if (!icon || !statsContainer)
				return;

			const portKey = getPortKey(card);
			const isExpanded = portKey ? this._expandedPorts.has(portKey) : false;

			statsContainer.classList.add('netora-port-stats');
			statsContainer.hidden = !isExpanded;

			card.classList.add('netora-port-card');
			if (isExpanded)
				card.classList.add('netora-port-expanded');

			card.dataset.netoraPortReady = 'true';
			card.setAttribute('tabindex', '0');
			card.setAttribute('role', 'button');
			card.setAttribute('aria-expanded', isExpanded ? 'true' : 'false');

			const toggleDetails = () => {
				const expanded = card.classList.toggle('netora-port-expanded');
				statsContainer.hidden = !expanded;
				card.setAttribute('aria-expanded', expanded ? 'true' : 'false');

				if (portKey) {
					if (expanded)
						this._expandedPorts.add(portKey);
					else
						this._expandedPorts.delete(portKey);
				}
			};

			card.addEventListener('click', (ev) => {
				if (ev.target.closest('a, button, input, select, textarea'))
					return;

				toggleDetails();
			});

			card.addEventListener('keydown', (ev) => {
				if (ev.key !== 'Enter' && ev.key !== ' ')
					return;

				ev.preventDefault();
				toggleDetails();
			});
		};

		const getIfaceKey = (card) => {
			if (card.dataset.interface)
				return card.dataset.interface;

			if (card.id)
				return card.id;

			const strong = card.querySelector('.ifacebox-head strong');
			if (strong && strong.textContent.trim())
				return strong.textContent.trim();

			const head = card.querySelector('.ifacebox-head');
			return head ? head.textContent.trim() : '';
		};

		const enhanceInterfaceCard = (card) => {
			if (card.dataset.netoraIfaceReady === 'true')
				return;

			if (card.querySelector('.ifacebox-body img[src*="/icons/port_"]'))
				return;

			const body = card.querySelector('.ifacebox-body');
			if (!body)
				return;

			const ifaceKey = getIfaceKey(card);
			if (!ifaceKey)
				return;

			const statsNodes = Array.from(body.querySelectorAll('.ifacebadge, .cbi-tooltip-container')).filter((el) => {
				const text = (el.textContent || '').trim();
				return /\b(RX|TX)\b|Pkts|Packets|数据包|已接收|已发送/i.test(text);
			});

			if (statsNodes.length === 0)
				return;

			const isExpanded = this._expandedIfaces.has(ifaceKey);

			statsNodes.forEach((node) => {
				node.classList.add('netora-iface-stats');
				node.hidden = !isExpanded;
			});

			card.classList.add('netora-iface-card');
			if (isExpanded)
				card.classList.add('netora-iface-expanded');

			card.dataset.netoraIfaceReady = 'true';
			card.dataset.netoraIfaceKey = ifaceKey;
			card.setAttribute('tabindex', '0');
			card.setAttribute('role', 'button');
			card.setAttribute('aria-expanded', isExpanded ? 'true' : 'false');

			const toggleIface = () => {
				const expanded = card.classList.toggle('netora-iface-expanded');
				statsNodes.forEach((node) => {
					node.hidden = !expanded;
				});
				card.setAttribute('aria-expanded', expanded ? 'true' : 'false');

				if (expanded)
					this._expandedIfaces.add(ifaceKey);
				else
					this._expandedIfaces.delete(ifaceKey);
			};

			card.addEventListener('click', (ev) => {
				if (ev.target.closest('a, button, input, select, textarea'))
					return;

				toggleIface();
			});

			card.addEventListener('keydown', (ev) => {
				if (ev.key !== 'Enter' && ev.key !== ' ')
					return;

				ev.preventDefault();
				toggleIface();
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

			const ifaceCards = Array.from(node.querySelectorAll('.network-status-table .ifacebox'));
			if (node.matches('.network-status-table .ifacebox'))
				ifaceCards.push(node);
			ifaceCards.forEach(enhanceInterfaceCard);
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

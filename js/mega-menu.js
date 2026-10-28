/**
 * SapCod - Header V2 Scripts
 * Author: SapCod Team
 * Version: 2.0
 * Description: Complete header functionality with 
 * mega menu, theme switcher, and premium interactions
 * Uses 'SapCodV2' namespace to avoid conflicts
 */

(function() {
    'use strict';
    
    const SapCodV2 = {
        
        // Elements cache
        el: {},
        
        // State
        state: {
            isMegaOpen: false,
            activeMegaTab: 'web-development',
            isMobileMenuOpen: false,
            isSearchOpen: false,
            lastScroll: 0,
            isMobile: false,
            mouseOnTrigger: false,
            mouseOnMega: false,
            closeTimer: null
        },
        
        // Config
        config: {
            mobileBreakpoint: 968,
            megaOpenDelay: 200,
            megaCloseDelay: 400,
            scrollThreshold: 80
        },
        
        // Initialize
        init: function() {
            this.cacheElements();
            this.checkMobile();
            this.bindEvents();
            this.setInitialTheme();
            console.log('🚀 SapCod Header V2 Initialized');
        },
        
        // Cache all DOM elements
        cacheElements: function() {
            const d = document;
            this.el = {
                header: d.getElementById('sapcodHeaderV2'),
                topStrip: d.querySelector('.sapcod-top-strip'),
                navMenu: d.getElementById('sapcodNavV2'),
                megaTrigger: d.getElementById('sapcodMegaTriggerV2'),
                megaMenu: d.getElementById('sapcodMegaV2'),
                megaOverlay: d.getElementById('sapcodMegaOverlayV2'),
                megaTabs: d.querySelectorAll('.mega-tab-v2'),
                megaPanels: d.querySelectorAll('.mega-panel-v2'),
                hamburger: d.getElementById('navHamburgerV2'),
                mobileOverlay: d.getElementById('mobileMenuOverlayV2'),
                themeSwitch: d.getElementById('themeSwitchV2'),
                searchBtn: d.getElementById('navSearchBtnV2'),
                searchOverlay: d.getElementById('searchOverlayV2'),
                searchClose: d.getElementById('searchCloseV2'),
                searchInput: d.querySelector('.search-input-v2'),
                navLinks: d.querySelectorAll('.sapcod-nav-link-v2'),
                body: d.body
            };
        },
        
        // Check if mobile
        checkMobile: function() {
            this.state.isMobile = window.innerWidth <= this.config.mobileBreakpoint;
        },
        
        // Set initial theme
        setInitialTheme: function() {
            const saved = localStorage.getItem('sapcod-theme-v2') || 'light';
            document.documentElement.setAttribute('data-theme', saved);
        },
        
        // Bind all events
        bindEvents: function() {
            // Scroll
            window.addEventListener('scroll', this.handleScroll.bind(this), { passive: true });
            
            // Theme switch
            if (this.el.themeSwitch) {
                this.el.themeSwitch.addEventListener('click', this.toggleTheme.bind(this));
            }
            
            // Mega menu - desktop hover
            if (this.el.megaTrigger && this.el.megaMenu) {
                this.el.megaTrigger.addEventListener('mouseenter', this.megaEnter.bind(this));
                this.el.megaTrigger.addEventListener('mouseleave', this.megaLeave.bind(this));
                this.el.megaMenu.addEventListener('mouseenter', this.megaMenuEnter.bind(this));
                this.el.megaMenu.addEventListener('mouseleave', this.megaMenuLeave.bind(this));
                
                // Mobile click
                this.el.megaTrigger.addEventListener('click', this.megaToggleMobile.bind(this));
            }
            
            // Mega overlay
            if (this.el.megaOverlay) {
                this.el.megaOverlay.addEventListener('click', this.closeMega.bind(this));
            }
            
            // Mega tabs
            this.el.megaTabs.forEach(tab => {
                tab.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const panel = tab.getAttribute('data-panel');
                    this.switchMegaTab(panel);
                });
            });
            
            // Hamburger
            if (this.el.hamburger) {
                this.el.hamburger.addEventListener('click', this.toggleMobileMenu.bind(this));
            }
            
            // Mobile overlay
            if (this.el.mobileOverlay) {
                this.el.mobileOverlay.addEventListener('click', this.closeMobileMenu.bind(this));
            }
            
            // Search
            if (this.el.searchBtn) {
                this.el.searchBtn.addEventListener('click', this.openSearch.bind(this));
            }
            if (this.el.searchClose) {
                this.el.searchClose.addEventListener('click', this.closeSearch.bind(this));
            }
            if (this.el.searchOverlay) {
                this.el.searchOverlay.addEventListener('click', function(e) {
                    if (e.target === this) this.closeSearch();
                }.bind(this));
            }
            
            // Nav links - smooth scroll
            this.el.navLinks.forEach(link => {
                link.addEventListener('click', this.handleNavClick.bind(this));
            });
            
            // Keyboard
            document.addEventListener('keydown', this.handleKeyboard.bind(this));
            
            // Resize
            window.addEventListener('resize', this.handleResize.bind(this));
            
            // Click outside mega menu
            document.addEventListener('click', (e) => {
                if (this.state.isMegaOpen && !this.state.isMobile) {
                    const inside = this.el.megaMenu.contains(e.target) || 
                                   this.el.megaTrigger.contains(e.target);
                    if (!inside) this.closeMega();
                }
            });
        },
        
        // ===== Scroll Handler =====
        handleScroll: function() {
            const scrollY = window.pageYOffset;
            
            // Add scrolled class
            if (scrollY > this.config.scrollThreshold) {
                this.el.header.classList.add('scrolled');
            } else {
                this.el.header.classList.remove('scrolled');
            }
            
            // Update active nav link
            this.updateActiveLink();
            
            this.state.lastScroll = scrollY;
        },
        
        // ===== Theme Toggle =====
        toggleTheme: function() {
            const current = document.documentElement.getAttribute('data-theme');
            const next = current === 'dark' ? 'light' : 'dark';
            document.documentElement.setAttribute('data-theme', next);
            localStorage.setItem('sapcod-theme-v2', next);
            
            // Animation
            this.el.themeSwitch.style.transform = 'scale(0.9)';
            setTimeout(() => {
                this.el.themeSwitch.style.transform = 'scale(1)';
            }, 150);
        },
        
        // ===== Mega Menu - Desktop =====
        megaEnter: function() {
            if (this.state.isMobile) return;
            this.state.mouseOnTrigger = true;
            clearTimeout(this.state.closeTimer);
            
            setTimeout(() => {
                if (this.state.mouseOnTrigger) {
                    this.openMega();
                }
            }, this.config.megaOpenDelay);
        },
        
        megaLeave: function() {
            if (this.state.isMobile) return;
            this.state.mouseOnTrigger = false;
            this.scheduleMegaClose();
        },
        
        megaMenuEnter: function() {
            if (this.state.isMobile) return;
            this.state.mouseOnMega = true;
            clearTimeout(this.state.closeTimer);
        },
        
        megaMenuLeave: function() {
            if (this.state.isMobile) return;
            this.state.mouseOnMega = false;
            this.scheduleMegaClose();
        },
        
        scheduleMegaClose: function() {
            clearTimeout(this.state.closeTimer);
            this.state.closeTimer = setTimeout(() => {
                if (!this.state.mouseOnTrigger && !this.state.mouseOnMega) {
                    this.closeMega();
                }
            }, this.config.megaCloseDelay);
        },
        
        // ===== Mega Menu - Mobile =====
        megaToggleMobile: function(e) {
            if (!this.state.isMobile) return;
            e.preventDefault();
            e.stopPropagation();
            
            if (this.state.isMegaOpen) {
                this.closeMega();
            } else {
                this.openMega();
            }
        },
        
        // Open mega menu
        openMega: function() {
            if (this.state.isMegaOpen) return;
            this.state.isMegaOpen = true;
            
            this.el.megaMenu.classList.add('active');
            this.el.megaTrigger.classList.add('active');
            
            if (this.el.megaOverlay && !this.state.isMobile) {
                this.el.megaOverlay.classList.add('active');
            }
            
            // Animate current panel
            const activePanel = this.el.megaMenu.querySelector('.mega-panel-v2.active');
            if (activePanel) {
                activePanel.style.animation = 'none';
                activePanel.offsetHeight;
                activePanel.style.animation = 'panelFadeIn 0.35s ease';
            }
            
            this.emit('megaMenuOpened');
        },
        
        // Close mega menu
        closeMega: function() {
            if (!this.state.isMegaOpen) return;
            this.state.isMegaOpen = false;
            this.state.mouseOnTrigger = false;
            this.state.mouseOnMega = false;
            
            this.el.megaMenu.classList.remove('active');
            this.el.megaTrigger.classList.remove('active');
            
            if (this.el.megaOverlay) {
                this.el.megaOverlay.classList.remove('active');
            }
            
            clearTimeout(this.state.closeTimer);
            this.emit('megaMenuClosed');
        },
        
        // Switch mega tab
        switchMegaTab: function(panelId) {
            this.state.activeMegaTab = panelId;
            
            this.el.megaTabs.forEach(tab => {
                tab.classList.remove('active');
                if (tab.getAttribute('data-panel') === panelId) {
                    tab.classList.add('active');
                }
            });
            
            this.el.megaPanels.forEach(panel => {
                panel.classList.remove('active');
                if (panel.id === 'mega-panel-v2-' + panelId) {
                    panel.classList.add('active');
                    panel.style.animation = 'none';
                    panel.offsetHeight;
                    panel.style.animation = 'panelFadeIn 0.35s ease';
                }
            });
            
            this.emit('megaTabSwitched', { tab: panelId });
        },
        
        // ===== Mobile Menu =====
        toggleMobileMenu: function() {
            if (this.state.isMobileMenuOpen) {
                this.closeMobileMenu();
            } else {
                this.openMobileMenu();
            }
        },
        
        openMobileMenu: function() {
            this.state.isMobileMenuOpen = true;
            this.el.navMenu.classList.add('active');
            this.el.hamburger.classList.add('active');
            if (this.el.mobileOverlay) {
                this.el.mobileOverlay.classList.add('active');
            }
            this.el.body.style.overflow = 'hidden';
        },
        
        closeMobileMenu: function() {
            this.state.isMobileMenuOpen = false;
            this.el.navMenu.classList.remove('active');
            this.el.hamburger.classList.remove('active');
            if (this.el.mobileOverlay) {
                this.el.mobileOverlay.classList.remove('active');
            }
            this.el.body.style.overflow = '';
            this.closeMega();
        },
        
        // ===== Search =====
        openSearch: function() {
            this.state.isSearchOpen = true;
            this.el.searchOverlay.classList.add('active');
            this.el.body.style.overflow = 'hidden';
            setTimeout(() => {
                if (this.el.searchInput) this.el.searchInput.focus();
            }, 400);
        },
        
        closeSearch: function() {
            this.state.isSearchOpen = false;
            this.el.searchOverlay.classList.remove('active');
            this.el.body.style.overflow = '';
            if (this.el.searchInput) this.el.searchInput.value = '';
        },
        
        // ===== Navigation =====
        handleNavClick: function(e) {
            const link = e.currentTarget;
            const href = link.getAttribute('href');
            
            if (href && href.startsWith('#') && href.length > 1) {
                e.preventDefault();
                this.closeMobileMenu();
                
                setTimeout(() => {
                    const target = document.querySelector(href);
                    if (target) {
                        const offset = 90;
                        const position = target.getBoundingClientRect().top + window.pageYOffset - offset;
                        window.scrollTo({ top: position, behavior: 'smooth' });
                    }
                }, 300);
            }
        },
        
        // Update active nav link based on scroll
        updateActiveLink: function() {
            const sections = document.querySelectorAll('section[id]');
            if (!sections.length) return;
            
            let current = '';
            const scrollPos = window.scrollY + 150;
            
            sections.forEach(section => {
                const top = section.offsetTop;
                const height = section.offsetHeight;
                if (scrollPos >= top && scrollPos < top + height) {
                    current = section.getAttribute('id');
                }
            });
            
            this.el.navLinks.forEach(link => {
                link.classList.remove('active');
                const href = link.getAttribute('href');
                if (href && href.substring(1) === current) {
                    link.classList.add('active');
                }
            });
        },
        
        // ===== Keyboard =====
        handleKeyboard: function(e) {
            if (e.key === 'Escape') {
                this.closeMega();
                this.closeMobileMenu();
                this.closeSearch();
            }
        },
        
        // ===== Resize =====
        handleResize: function() {
            const wasMobile = this.state.isMobile;
            this.checkMobile();
            
            if (!wasMobile && this.state.isMobile) {
                this.closeMega();
            }
            
            if (wasMobile && !this.state.isMobile) {
                this.closeMobileMenu();
            }
        },
        
        // ===== Event Emitter =====
        emit: function(name, detail = {}) {
            const event = new CustomEvent('sapcodv2:' + name, {
                detail: detail,
                bubbles: true
            });
            document.dispatchEvent(event);
        },
        
        // ===== Public API =====
        openMegaMenu: function() { this.openMega(); },
        closeMegaMenu: function() { this.closeMega(); },
        toggleMegaMenu: function() {
            if (this.state.isMegaOpen) this.closeMega();
            else this.openMega();
        },
        goToMegaTab: function(tabId) {
            this.switchMegaTab(tabId);
            if (!this.state.isMegaOpen) this.openMega();
        }
    };
    
    // Export
    window.SapCodV2 = SapCodV2;
    
    // Initialize on DOM ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => SapCodV2.init());
    } else {
        SapCodV2.init();
    }
    
})();
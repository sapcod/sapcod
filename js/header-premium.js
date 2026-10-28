/**
 * SapCod - Ultra Premium Header Scripts
 * Author: SapCod Team
 * Version: 2.0
 * Compatible with: script.js (no conflicts, uses 'sapcod' namespace)
 */

// Use IIFE to prevent global scope pollution and conflicts
(function() {
    'use strict';
    
    // SapCod namespace to avoid conflicts
    const SapCod = window.SapCod || {};
    
    // ===== Header Premium Module =====
    SapCod.HeaderPremium = {
        
        // Elements
        elements: {
            header: null,
            topBar: null,
            navbar: null,
            hamburger: null,
            navMenu: null,
            searchToggle: null,
            searchOverlay: null,
            searchClose: null,
            mobileOverlay: null,
            dropdowns: null,
            navLinks: null
        },
        
        // Configuration
        config: {
            scrollThreshold: 50,
            topBarHideOnScroll: true,
            lastScrollTop: 0
        },
        
        // Initialize
        init: function() {
            this.cacheElements();
            if (!this.elements.header) return;
            this.bindEvents();
            this.setActiveNavLink();
            console.log('🚀 SapCod Premium Header Initialized');
        },
        
        // Cache DOM elements
        cacheElements: function() {
            this.elements.header = document.querySelector('.sapcod-header');
            this.elements.topBar = document.querySelector('.sapcod-top-bar');
            this.elements.navbar = document.querySelector('.sapcod-navbar');
            this.elements.hamburger = document.querySelector('.sapcod-hamburger');
            this.elements.navMenu = document.querySelector('.sapcod-nav-menu');
            this.elements.searchToggle = document.querySelector('.sapcod-search-toggle');
            this.elements.searchOverlay = document.querySelector('.sapcod-search-overlay');
            this.elements.searchClose = document.querySelector('.search-close');
            this.elements.mobileOverlay = document.querySelector('.sapcod-mobile-overlay');
            this.elements.dropdowns = document.querySelectorAll('.sapcod-dropdown');
            this.elements.navLinks = document.querySelectorAll('.sapcod-nav-link');
        },
        
        // Bind events
        bindEvents: function() {
            // Scroll handler
            window.addEventListener('scroll', this.handleScroll.bind(this), { passive: true });
            
            // Hamburger menu
            if (this.elements.hamburger) {
                this.elements.hamburger.addEventListener('click', this.toggleMobileMenu.bind(this));
            }
            
            // Mobile overlay
            if (this.elements.mobileOverlay) {
                this.elements.mobileOverlay.addEventListener('click', this.closeMobileMenu.bind(this));
            }
            
            // Search toggle
            if (this.elements.searchToggle) {
                this.elements.searchToggle.addEventListener('click', this.toggleSearch.bind(this));
            }
            
            // Search close
            if (this.elements.searchClose) {
                this.elements.searchClose.addEventListener('click', this.closeSearch.bind(this));
            }
            
            // Close search on Escape key
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') {
                    this.closeSearch();
                    this.closeMobileMenu();
                }
            });
            
            // Mobile dropdowns
            this.elements.dropdowns.forEach(dropdown => {
                const link = dropdown.querySelector('.sapcod-nav-link');
                if (link) {
                    link.addEventListener('click', (e) => {
                        if (window.innerWidth <= 968) {
                            e.preventDefault();
                            dropdown.classList.toggle('active');
                        }
                    });
                }
            });
            
            // Smooth scroll for nav links
            this.elements.navLinks.forEach(link => {
                link.addEventListener('click', (e) => {
                    const href = link.getAttribute('href');
                    if (href && href.startsWith('#') && href.length > 1) {
                        e.preventDefault();
                        const target = document.querySelector(href);
                        if (target) {
                            this.closeMobileMenu();
                            setTimeout(() => {
                                const offset = this.elements.navbar.offsetHeight + 20;
                                const position = target.getBoundingClientRect().top + window.pageYOffset - offset;
                                window.scrollTo({ top: position, behavior: 'smooth' });
                            }, 300);
                        }
                    }
                });
            });
            
            // Resize handler
            window.addEventListener('resize', this.handleResize.bind(this));
        },
        
        // Handle scroll
        handleScroll: function() {
            const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
            const header = this.elements.header;
            
            // Add/remove scrolled class
            if (scrollTop > this.config.scrollThreshold) {
                header.classList.add('scrolled');
            } else {
                header.classList.remove('scrolled');
            }
            
            // Hide/show top bar
            if (this.config.topBarHideOnScroll && this.elements.topBar) {
                if (scrollTop > this.config.lastScrollTop && scrollTop > 200) {
                    this.elements.topBar.classList.add('hidden');
                } else {
                    this.elements.topBar.classList.remove('hidden');
                }
            }
            
            // Update active nav link
            this.setActiveNavLink();
            
            this.config.lastScrollTop = scrollTop;
        },
        
        // Toggle mobile menu
        toggleMobileMenu: function() {
            const isActive = this.elements.navMenu.classList.contains('active');
            
            if (isActive) {
                this.closeMobileMenu();
            } else {
                this.openMobileMenu();
            }
        },
        
        // Open mobile menu
        openMobileMenu: function() {
            this.elements.navMenu.classList.add('active');
            this.elements.hamburger.classList.add('active');
            if (this.elements.mobileOverlay) {
                this.elements.mobileOverlay.classList.add('active');
            }
            document.body.style.overflow = 'hidden';
        },
        
        // Close mobile menu
        closeMobileMenu: function() {
            this.elements.navMenu.classList.remove('active');
            this.elements.hamburger.classList.remove('active');
            if (this.elements.mobileOverlay) {
                this.elements.mobileOverlay.classList.remove('active');
            }
            document.body.style.overflow = '';
            
            // Close all mobile dropdowns
            this.elements.dropdowns.forEach(dropdown => {
                dropdown.classList.remove('active');
            });
        },
        
        // Toggle search overlay
        toggleSearch: function() {
            if (this.elements.searchOverlay.classList.contains('active')) {
                this.closeSearch();
            } else {
                this.openSearch();
            }
        },
        
        // Open search
        openSearch: function() {
            this.elements.searchOverlay.classList.add('active');
            document.body.style.overflow = 'hidden';
            // Focus on input after animation
            setTimeout(() => {
                const input = this.elements.searchOverlay.querySelector('.search-input');
                if (input) input.focus();
            }, 400);
        },
        
        // Close search
        closeSearch: function() {
            this.elements.searchOverlay.classList.remove('active');
            document.body.style.overflow = '';
        },
        
        // Set active navigation link based on scroll position
        setActiveNavLink: function() {
            const sections = document.querySelectorAll('section[id]');
            if (!sections.length) return;
            
            let currentSection = '';
            const scrollPosition = window.scrollY + 150;
            
            sections.forEach(section => {
                const sectionTop = section.offsetTop;
                const sectionHeight = section.offsetHeight;
                
                if (scrollPosition >= sectionTop && scrollPosition < sectionTop + sectionHeight) {
                    currentSection = section.getAttribute('id');
                }
            });
            
            this.elements.navLinks.forEach(link => {
                link.classList.remove('active');
                const href = link.getAttribute('href');
                if (href && href.substring(1) === currentSection) {
                    link.classList.add('active');
                }
            });
        },
        
        // Handle window resize
        handleResize: function() {
            if (window.innerWidth > 968) {
                this.closeMobileMenu();
                this.elements.dropdowns.forEach(dropdown => {
                    dropdown.classList.remove('active');
                });
            }
        }
    };
    
    // Export to global scope
    window.SapCod = SapCod;
    
    // Initialize on DOM ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function() {
            SapCod.HeaderPremium.init();
        });
    } else {
        SapCod.HeaderPremium.init();
    }
    
})();
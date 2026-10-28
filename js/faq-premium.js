/**
 * SapCod - Premium FAQ Scripts
 * Author: SapCod Team
 * Version: 2.0
 * Description: Accordion, search filter, category
 * tabs, scroll reveal, and interactive effects
 * Compatible with: script.js
 * Namespace: SapCodFaqV2
 */

(function() {
    'use strict';
    
    const SapCodFaqV2 = {
        
        el: {},
        state: {
            activeItem: null,
            activeCategory: 'all',
            searchTerm: ''
        },
        
        // Initialize
        init: function() {
            this.cacheElements();
            if (!this.el.section) return;
            this.bindEvents();
            this.initScrollReveal();
            console.log('❓ SapCod FAQ V2 Initialized');
        },
        
        // Cache elements
        cacheElements: function() {
            this.el = {
                section: document.querySelector('.sapcod-faq-v2'),
                items: document.querySelectorAll('.faq-v2-item'),
                questions: document.querySelectorAll('.faq-v2-question'),
                categories: document.querySelectorAll('.faq-v2-cat-pill'),
                searchInput: document.querySelector('.faq-v2-search'),
                noResults: document.querySelector('.faq-v2-no-results'),
                leftColumn: document.querySelector('.faq-v2-list'),
                supportCard: document.querySelector('.faq-v2-support-card')
            };
        },
        
        // Bind events
        bindEvents: function() {
            // Accordion clicks
            this.el.questions.forEach(question => {
                question.addEventListener('click', () => {
                    const item = question.closest('.faq-v2-item');
                    this.toggleItem(item);
                });
            });
            
            // Category pills
            this.el.categories.forEach(pill => {
                pill.addEventListener('click', () => {
                    const category = pill.getAttribute('data-category');
                    this.filterByCategory(category);
                    
                    // Update active pill
                    this.el.categories.forEach(p => p.classList.remove('active'));
                    pill.classList.add('active');
                });
            });
            
            // Search input
            if (this.el.searchInput) {
                this.el.searchInput.addEventListener('input', (e) => {
                    this.state.searchTerm = e.target.value.toLowerCase().trim();
                    this.filterItems();
                });
            }
        },
        
        // Toggle accordion item
        toggleItem: function(item) {
            const isActive = item.classList.contains('active');
            
            // Close all items
            this.el.items.forEach(i => i.classList.remove('active'));
            
            // Open clicked item (if it wasn't already open)
            if (!isActive) {
                item.classList.add('active');
                this.state.activeItem = item;
                
                // Scroll into view if needed
                setTimeout(() => {
                    const rect = item.getBoundingClientRect();
                    if (rect.bottom > window.innerHeight - 20) {
                        item.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    }
                }, 300);
            } else {
                this.state.activeItem = null;
            }
        },
        
        // Filter by category
        filterByCategory: function(category) {
            this.state.activeCategory = category;
            this.filterItems();
        },
        
        // Filter items by both category and search term
        filterItems: function() {
            let visibleCount = 0;
            
            this.el.items.forEach((item, index) => {
                const category = item.getAttribute('data-category');
                const questionText = item.querySelector('.faq-v2-question h3').textContent.toLowerCase();
                const answerText = item.querySelector('.faq-v2-answer-inner').textContent.toLowerCase();
                
                const matchesCategory = this.state.activeCategory === 'all' || category === this.state.activeCategory;
                const matchesSearch = !this.state.searchTerm || 
                    questionText.includes(this.state.searchTerm) || 
                    answerText.includes(this.state.searchTerm);
                
                if (matchesCategory && matchesSearch) {
                    item.style.display = '';
                    // Staggered reveal
                    setTimeout(() => {
                        item.style.opacity = '1';
                        item.style.transform = 'translateY(0)';
                    }, visibleCount * 80);
                    visibleCount++;
                    
                    // Highlight search term
                    if (this.state.searchTerm) {
                        item.classList.add('search-match');
                    } else {
                        item.classList.remove('search-match');
                    }
                } else {
                    item.style.opacity = '0';
                    item.style.transform = 'translateY(10px)';
                    setTimeout(() => {
                        if (item.style.opacity === '0') {
                            item.style.display = 'none';
                        }
                    }, 350);
                }
            });
            
            // Show/hide no results message
            if (this.el.noResults) {
                if (visibleCount === 0) {
                    this.el.noResults.classList.add('show');
                } else {
                    this.el.noResults.classList.remove('show');
                }
            }
            
            // Scroll support card with left column on mobile
            this.syncSupportCardPosition();
        },
        
        // Sync support card position
        syncSupportCardPosition: function() {
            if (window.innerWidth > 1024 && this.el.supportCard && this.el.leftColumn) {
                const leftHeight = this.el.leftColumn.offsetHeight;
                this.el.supportCard.style.maxHeight = leftHeight + 'px';
            }
        },
        
        // Scroll reveal animation
        initScrollReveal: function() {
            const observer = new IntersectionObserver((entries) => {
                entries.forEach((entry, index) => {
                    if (entry.isIntersecting) {
                        setTimeout(() => {
                            entry.target.classList.add('revealed');
                        }, index * 100);
                        observer.unobserve(entry.target);
                    }
                });
            }, { 
                threshold: 0.1,
                rootMargin: '0px 0px -20px 0px'
            });
            
            this.el.items.forEach(item => observer.observe(item));
        },
        
        // Public: Open specific FAQ item by index
        openItem: function(index) {
            if (this.el.items[index]) {
                this.toggleItem(this.el.items[index]);
            }
        },
        
        // Public: Search and open
        searchAndOpen: function(term) {
            if (this.el.searchInput) {
                this.el.searchInput.value = term;
                this.state.searchTerm = term.toLowerCase();
                this.filterItems();
            }
        }
    };
    
    // Export
    window.SapCodFaqV2 = SapCodFaqV2;
    
    // Initialize
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => SapCodFaqV2.init());
    } else {
        SapCodFaqV2.init();
    }
    
})();
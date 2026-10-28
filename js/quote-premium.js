/**
 * SapCod - Premium Quote Form Scripts
 * Author: SapCod Team
 * Version: 2.0
 * Description: Multi-step form with validation,
 * animations, progress tracking, and AJAX submission
 * Compatible with: script.js
 * Namespace: SapCodQuoteV2
 */

(function() {
    'use strict';
    
    const SapCodQuoteV2 = {
        
        el: {},
        state: {
            currentStep: 1,
            totalSteps: 3,
            isSubmitting: false
        },
        
        // Form data cache
        formData: {},
        
        // Initialize
        init: function() {
            this.cacheElements();
            if (!this.el.formWrap) return;
            this.bindEvents();
            this.updateProgress();
            console.log('📝 SapCod Quote V2 Initialized');
        },
        
        // Cache elements
        cacheElements: function() {
            this.el = {
                formWrap: document.querySelector('.quote-v2-form-wrap'),
                steps: document.querySelectorAll('.quote-v2-form-step'),
                progressSteps: document.querySelectorAll('.quote-v2-step'),
                progressLines: document.querySelectorAll('.quote-v2-step-line'),
                btnNext: document.querySelector('.quote-v2-btn-next'),
                btnBack: document.querySelector('.quote-v2-btn-back'),
                btnSubmit: document.querySelector('.quote-v2-btn-submit'),
                formNav: document.querySelector('.quote-v2-form-nav'),
                successMsg: document.querySelector('.quote-v2-success'),
                formMessage: document.querySelector('.quote-v2-message'),
                quoteForm: document.getElementById('quoteFormV2')
            };
        },
        
        // Bind events
        bindEvents: function() {
            // Next button
            if (this.el.btnNext) {
                this.el.btnNext.addEventListener('click', () => this.nextStep());
            }
            
            // Back button
            if (this.el.btnBack) {
                this.el.btnBack.addEventListener('click', () => this.prevStep());
            }
            
            // Submit button
            if (this.el.btnSubmit) {
                this.el.btnSubmit.addEventListener('click', () => this.submitForm());
            }
            
            // Keyboard navigation
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' && this.isFormInViewport()) {
                    if (this.state.currentStep < this.state.totalSteps) {
                        e.preventDefault();
                        this.nextStep();
                    }
                }
            });
            
            // Input validation on blur
            document.querySelectorAll('.quote-v2-form-group input[required], .quote-v2-form-group select[required], .quote-v2-form-group textarea[required]').forEach(input => {
                input.addEventListener('blur', () => this.validateField(input));
                input.addEventListener('input', () => {
                    if (input.classList.contains('error')) {
                        this.validateField(input);
                    }
                });
            });
        },
        
        // Go to next step
        nextStep: function() {
            if (!this.validateCurrentStep()) return;
            
            // Save current step data
            this.saveStepData();
            
            if (this.state.currentStep < this.state.totalSteps) {
                // Hide current
                this.el.steps[this.state.currentStep - 1].classList.remove('active');
                
                // Show next
                this.state.currentStep++;
                this.el.steps[this.state.currentStep - 1].classList.add('active');
                
                this.updateProgress();
                this.scrollToTop();
            }
        },
        
        // Go to previous step
        prevStep: function() {
            if (this.state.currentStep > 1) {
                this.el.steps[this.state.currentStep - 1].classList.remove('active');
                this.state.currentStep--;
                this.el.steps[this.state.currentStep - 1].classList.add('active');
                this.updateProgress();
                this.scrollToTop();
            }
        },
        
        // Validate current step fields
        validateCurrentStep: function() {
            const currentStepEl = this.el.steps[this.state.currentStep - 1];
            const requiredFields = currentStepEl.querySelectorAll('[required]');
            let isValid = true;
            
            requiredFields.forEach(field => {
                if (!this.validateField(field)) {
                    isValid = false;
                }
            });
            
            return isValid;
        },
        
        // Validate single field
        validateField: function(field) {
            const value = field.value.trim();
            const errorEl = field.parentElement.querySelector('.error-text');
            
            // Clear previous error
            field.classList.remove('error');
            if (errorEl) errorEl.classList.remove('show');
            
            if (!value) {
                field.classList.add('error');
                if (errorEl) errorEl.classList.add('show');
                return false;
            }
            
            // Email validation
            if (field.type === 'email' && value) {
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (!emailRegex.test(value)) {
                    field.classList.add('error');
                    if (errorEl) {
                        errorEl.textContent = 'Please enter a valid email address';
                        errorEl.classList.add('show');
                    }
                    return false;
                }
            }
            
            // Phone validation
            if (field.type === 'tel' && value) {
                const phoneRegex = /^[\d\s\-\+\(\)]{7,20}$/;
                if (!phoneRegex.test(value)) {
                    field.classList.add('error');
                    if (errorEl) {
                        errorEl.textContent = 'Please enter a valid phone number';
                        errorEl.classList.add('show');
                    }
                    return false;
                }
            }
            
            return true;
        },
        
        // Save current step data to cache
        saveStepData: function() {
            const currentStepEl = this.el.steps[this.state.currentStep - 1];
            const inputs = currentStepEl.querySelectorAll('input, select, textarea');
            
            inputs.forEach(input => {
                if (input.name) {
                    this.formData[input.name] = input.value.trim();
                }
            });
        },
        
        // Update progress indicators
        updateProgress: function() {
            this.el.progressSteps.forEach((step, index) => {
                const stepNum = index + 1;
                step.classList.remove('active', 'completed');
                
                if (stepNum === this.state.currentStep) {
                    step.classList.add('active');
                } else if (stepNum < this.state.currentStep) {
                    step.classList.add('completed');
                }
            });
            
            // Update lines
            this.el.progressLines.forEach((line, index) => {
                if (index < this.state.currentStep - 1) {
                    line.classList.add('done');
                } else {
                    line.classList.remove('done');
                }
            });
            
            // Show/hide buttons
            if (this.el.btnBack) {
                this.el.btnBack.style.display = this.state.currentStep === 1 ? 'none' : 'flex';
            }
            if (this.el.btnNext) {
                this.el.btnNext.style.display = this.state.currentStep === this.state.totalSteps ? 'none' : 'flex';
            }
            if (this.el.btnSubmit) {
                this.el.btnSubmit.style.display = this.state.currentStep === this.state.totalSteps ? 'flex' : 'none';
            }
        },
        
        // Submit form
        submitForm: function() {
            if (!this.validateCurrentStep()) return;
            if (this.state.isSubmitting) return;
            
            // Save final step data
            this.saveStepData();
            
            this.state.isSubmitting = true;
            this.el.btnSubmit.disabled = true;
            this.el.btnSubmit.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';
            
            // Prepare form data
            const formData = new FormData();
            for (const [key, value] of Object.entries(this.formData)) {
                formData.append(key, value);
            }
            
            // Send to server
            fetch('submit_quote.php', {
                method: 'POST',
                body: formData
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    this.showSuccess();
                } else {
                    this.showMessage(data.message || 'Something went wrong. Please try again.', 'error');
                }
            })
            .catch(() => {
                this.showMessage('Network error. Please check your connection and try again.', 'error');
            })
            .finally(() => {
                this.state.isSubmitting = false;
                this.el.btnSubmit.disabled = false;
                this.el.btnSubmit.innerHTML = '<i class="fas fa-paper-plane"></i> Submit Quote Request';
            });
        },
        
        // Show success message
        showSuccess: function() {
            // Hide form steps
            this.el.steps.forEach(step => step.classList.remove('active'));
            
            // Hide nav
            if (this.el.formNav) this.el.formNav.style.display = 'none';
            
            // Hide progress
            document.querySelector('.quote-v2-progress').style.display = 'none';
            
            // Show success
            if (this.el.successMsg) {
                this.el.successMsg.classList.add('show');
            }
            
            // Scroll to success
            this.scrollToTop();
        },
        
        // Show form message
        showMessage: function(text, type) {
            if (this.el.formMessage) {
                this.el.formMessage.textContent = text;
                this.el.formMessage.className = 'quote-v2-message ' + type + ' show';
                
                setTimeout(() => {
                    this.el.formMessage.classList.remove('show');
                }, 5000);
            }
        },
        
        // Scroll form to top
        scrollToTop: function() {
            if (this.el.formWrap) {
                const rect = this.el.formWrap.getBoundingClientRect();
                if (rect.top < 0 || rect.top > window.innerHeight) {
                    this.el.formWrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            }
        },
        
        // Check if form is in viewport
        isFormInViewport: function() {
            if (!this.el.formWrap) return false;
            const rect = this.el.formWrap.getBoundingClientRect();
            return rect.top < window.innerHeight && rect.bottom > 0;
        },
        
        // Reset form
        resetForm: function() {
            this.state.currentStep = 1;
            this.formData = {};
            
            this.el.steps.forEach((step, i) => {
                step.classList.remove('active');
                if (i === 0) step.classList.add('active');
            });
            
            // Reset all inputs
            document.querySelectorAll('.quote-v2-form-group input, .quote-v2-form-group select, .quote-v2-form-group textarea').forEach(input => {
                input.value = '';
                input.classList.remove('error');
            });
            
            // Reset errors
            document.querySelectorAll('.error-text').forEach(el => el.classList.remove('show'));
            
            // Show elements
            if (this.el.formNav) this.el.formNav.style.display = 'flex';
            document.querySelector('.quote-v2-progress').style.display = 'flex';
            if (this.el.successMsg) this.el.successMsg.classList.remove('show');
            
            this.updateProgress();
            this.scrollToTop();
        }
    };
    
    // Export
    window.SapCodQuoteV2 = SapCodQuoteV2;
    
    // Initialize
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => SapCodQuoteV2.init());
    } else {
        SapCodQuoteV2.init();
    }
    
})();
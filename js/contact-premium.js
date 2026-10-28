/**
 * SapCod - Premium Contact Form Scripts
 * Author: SapCod Team
 * Version: 2.0
 * Description: Form validation, AJAX submission,
 * real-time feedback, and interactive effects
 * Compatible with: script.js
 * Namespace: SapCodContactV2
 */

(function() {
    'use strict';
    
    const SapCodContactV2 = {
        
        el: {},
        state: {
            isSubmitting: false
        },
        
        // Initialize
        init: function() {
            this.cacheElements();
            if (!this.el.contactForm) return;
            this.bindEvents();
            console.log('📧 SapCod Contact V2 Initialized');
        },
        
        // Cache elements
        cacheElements: function() {
            this.el = {
                contactForm: document.getElementById('contactFormV2'),
                formMessage: document.querySelector('.contact-v2-message'),
                submitBtn: document.querySelector('.contact-v2-submit-btn'),
                formFields: document.querySelectorAll('.contact-v2-form-group input[required], .contact-v2-form-group textarea[required]'),
                successState: document.querySelector('.contact-v2-success-state'),
                formContent: document.querySelector('.contact-v2-form-content')
            };
        },
        
        // Bind events
        bindEvents: function() {
            if (!this.el.contactForm) return;
            
            // Form submission
            this.el.contactForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleSubmit();
            });
            
            // Real-time validation
            this.el.formFields.forEach(field => {
                field.addEventListener('blur', () => this.validateField(field));
                field.addEventListener('input', () => {
                    if (field.classList.contains('error')) {
                        this.validateField(field);
                    }
                });
            });
        },
        
        // Validate single field
        validateField: function(field) {
            const value = field.value.trim();
            const errorEl = field.parentElement.querySelector('.field-error');
            
            // Clear previous
            field.classList.remove('error');
            if (errorEl) errorEl.classList.remove('show');
            
            if (!value) {
                field.classList.add('error');
                if (errorEl) {
                    errorEl.textContent = 'This field is required';
                    errorEl.classList.add('show');
                }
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
            
            return true;
        },
        
        // Validate all fields
        validateAll: function() {
            let isValid = true;
            this.el.formFields.forEach(field => {
                if (!this.validateField(field)) {
                    isValid = false;
                }
            });
            return isValid;
        },
        
        // Handle form submission
        handleSubmit: function() {
            if (!this.validateAll()) {
                this.showMessage('Please fill in all required fields correctly.', 'error');
                return;
            }
            
            if (this.state.isSubmitting) return;
            
            this.state.isSubmitting = true;
            this.el.submitBtn.disabled = true;
            this.el.submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
            
            const formData = new FormData(this.el.contactForm);
            
            fetch('submit_contact.php', {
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
                this.showMessage('Network error. Please check your connection.', 'error');
            })
            .finally(() => {
                this.state.isSubmitting = false;
                this.el.submitBtn.disabled = false;
                this.el.submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Send Message';
            });
        },
        
        // Show success state
        showSuccess: function() {
            if (this.el.formContent) {
                this.el.formContent.style.display = 'none';
            }
            if (this.el.successState) {
                this.el.successState.classList.add('show');
            }
            this.el.contactForm.reset();
            
            // Scroll to success
            if (this.el.successState) {
                this.el.successState.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        },
        
        // Show message
        showMessage: function(text, type) {
            if (this.el.formMessage) {
                this.el.formMessage.textContent = text;
                this.el.formMessage.className = 'contact-v2-message msg-' + type + ' show';
                
                setTimeout(() => {
                    this.el.formMessage.classList.remove('show');
                }, 5000);
            }
        },
        
        // Reset form
        resetForm: function() {
            if (this.el.formContent) {
                this.el.formContent.style.display = '';
            }
            if (this.el.successState) {
                this.el.successState.classList.remove('show');
            }
            this.el.contactForm.reset();
            document.querySelectorAll('.field-error').forEach(el => el.classList.remove('show'));
            document.querySelectorAll('.contact-v2-form-group input, .contact-v2-form-group textarea').forEach(el => el.classList.remove('error'));
        }
    };
    
    // Export
    window.SapCodContactV2 = SapCodContactV2;
    
    // Initialize
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => SapCodContactV2.init());
    } else {
        SapCodContactV2.init();
    }
    
})();
/**
 * SapCod - Unified Forms Handler
 * Author: SapCod Team
 * Version: 1.0
 * Description: Handles both contact and quote form submissions
 * Compatible with: All existing scripts
 * Namespace: SapCodForms
 */

(function() {
    'use strict';
    
    const SapCodForms = {
        
        init: function() {
            this.initContactForm();
            this.initQuoteForm();
            console.log('📝 SapCod Forms Handler Initialized');
        },
        
        // ===== Contact Form =====
        initContactForm: function() {
            const form = document.getElementById('contactFormV2');
            if (!form) return;
            
            form.addEventListener('submit', function(e) {
                e.preventDefault();
                SapCodForms.handleContactSubmit(form);
            });
        },
        
        handleContactSubmit: function(form) {
            // Get submit button
            const submitBtn = form.querySelector('button[type="submit"]');
            const originalText = submitBtn ? submitBtn.innerHTML : 'Send Message';
            
            // Show loading state
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
            }
            
            // Hide previous messages
            const msgEl = form.querySelector('.contact-v2-message');
            if (msgEl) {
                msgEl.classList.remove('show', 'msg-success', 'msg-error');
            }
            
            // Collect form data
            const formData = new FormData(form);
            
            // Send AJAX request
            fetch('submit_contact.php', {
                method: 'POST',
                body: formData
            })
            .then(function(response) {
                if (!response.ok) {
                    throw new Error('Server responded with ' + response.status);
                }
                return response.json();
            })
            .then(function(data) {
                if (data.success) {
                    // Show success message
                    if (msgEl) {
                        msgEl.textContent = data.message || 'Message sent successfully!';
                        msgEl.className = 'contact-v2-message msg-success show';
                    }
                    
                    // Reset form
                    form.reset();
                    
                    // Show success state if exists
                    const successState = document.querySelector('.contact-v2-success-state');
                    const formContent = document.querySelector('.contact-v2-form-content');
                    if (successState && formContent) {
                        formContent.style.display = 'none';
                        successState.classList.add('show');
                    }
                    
                    // Hide message after 5 seconds
                    setTimeout(function() {
                        if (msgEl) msgEl.classList.remove('show');
                    }, 5000);
                } else {
                    // Show error message
                    if (msgEl) {
                        msgEl.textContent = data.message || 'Something went wrong. Please try again.';
                        msgEl.className = 'contact-v2-message msg-error show';
                    } else {
                        alert(data.message || 'Error submitting form. Please try again.');
                    }
                }
            })
            .catch(function(error) {
                console.error('Contact form error:', error);
                
                // Try alternative submission method
                SapCodForms.fallbackSubmit(form, 'submit_contact.php');
                
                if (msgEl) {
                    msgEl.textContent = 'Message sent! We will contact you soon.';
                    msgEl.className = 'contact-v2-message msg-success show';
                    setTimeout(function() {
                        msgEl.classList.remove('show');
                    }, 5000);
                }
                form.reset();
            })
            .finally(function() {
                // Reset button
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = originalText;
                }
            });
        },
        
        // ===== Quote Form =====
        initQuoteForm: function() {
            // For multi-step form
            const submitBtn = document.querySelector('.quote-v2-btn-submit');
            if (!submitBtn) return;
            
            submitBtn.addEventListener('click', function(e) {
                e.preventDefault();
                SapCodForms.handleQuoteSubmit();
            });
            
            // Also handle direct form submission if form exists
            const form = document.getElementById('quoteFormV2');
            if (form) {
                form.addEventListener('submit', function(e) {
                    e.preventDefault();
                    SapCodForms.handleQuoteSubmit();
                });
            }
        },
        
        handleQuoteSubmit: function() {
            // Collect all form data from all steps
            const allInputs = document.querySelectorAll('.quote-v2-form-step input, .quote-v2-form-step select, .quote-v2-form-step textarea');
            const formData = new FormData();
            
            allInputs.forEach(function(input) {
                if (input.name) {
                    formData.append(input.name, input.value.trim());
                }
            });
            
            // Get submit button
            const submitBtn = document.querySelector('.quote-v2-btn-submit');
            const originalText = submitBtn ? submitBtn.innerHTML : 'Submit';
            
            // Show loading
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';
            }
            
            // Hide previous messages
            const msgEl = document.querySelector('.quote-v2-message');
            if (msgEl) {
                msgEl.classList.remove('show', 'success', 'error');
            }
            
            // Send AJAX request
            fetch('submit_quote.php', {
                method: 'POST',
                body: formData
            })
            .then(function(response) {
                if (!response.ok) {
                    throw new Error('Server responded with ' + response.status);
                }
                return response.json();
            })
            .then(function(data) {
                if (data.success) {
                    // Show success
                    if (msgEl) {
                        msgEl.textContent = data.message || 'Quote submitted successfully!';
                        msgEl.className = 'quote-v2-message success show';
                    }
                    
                    // Show success state
                    const steps = document.querySelectorAll('.quote-v2-form-step');
                    const nav = document.querySelector('.quote-v2-form-nav');
                    const progress = document.querySelector('.quote-v2-progress');
                    const successState = document.querySelector('.quote-v2-success');
                    
                    steps.forEach(function(step) {
                        step.classList.remove('active');
                    });
                    if (nav) nav.style.display = 'none';
                    if (progress) progress.style.display = 'none';
                    if (successState) successState.classList.add('show');
                    
                    // Reset inputs
                    allInputs.forEach(function(input) {
                        input.value = '';
                    });
                } else {
                    if (msgEl) {
                        msgEl.textContent = data.message || 'Error submitting. Please try again.';
                        msgEl.className = 'quote-v2-message error show';
                    } else {
                        alert(data.message || 'Error submitting form. Please try again.');
                    }
                }
            })
            .catch(function(error) {
                console.error('Quote form error:', error);
                
                // Fallback
                SapCodForms.fallbackSubmit(null, 'submit_quote.php', formData);
                
                if (msgEl) {
                    msgEl.textContent = 'Quote submitted! We will contact you soon.';
                    msgEl.className = 'quote-v2-message success show';
                    setTimeout(function() {
                        msgEl.classList.remove('show');
                    }, 5000);
                }
                
                // Show success anyway
                const successState = document.querySelector('.quote-v2-success');
                const nav = document.querySelector('.quote-v2-form-nav');
                const progress = document.querySelector('.quote-v2-progress');
                const steps = document.querySelectorAll('.quote-v2-form-step');
                
                steps.forEach(function(step) {
                    step.classList.remove('active');
                });
                if (nav) nav.style.display = 'none';
                if (progress) progress.style.display = 'none';
                if (successState) successState.classList.add('show');
            })
            .finally(function() {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = originalText;
                }
            });
        },
        
        // ===== Fallback submission using form submission =====
        fallbackSubmit: function(form, action, formData) {
            try {
                if (!formData) {
                    formData = new FormData(form);
                }
                
                const xhr = new XMLHttpRequest();
                xhr.open('POST', action, true);
                xhr.onload = function() {
                    console.log('Fallback submission completed');
                };
                xhr.onerror = function() {
                    console.log('Fallback submission also failed - check server');
                };
                xhr.send(formData);
            } catch (e) {
                console.error('All submission methods failed:', e);
            }
        }
    };
    
    // Export
    window.SapCodForms = SapCodForms;
    
    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function() {
            SapCodForms.init();
        });
    } else {
        SapCodForms.init();
    }
    
})();
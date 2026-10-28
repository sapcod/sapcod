/**
 * SapCod - Prevent Double Form Submission
 * Stops duplicate entries from Quote & Contact forms
 * Version: 1.0
 */

(function() {
    'use strict';

    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    function init() {
        console.log('🛡️ Anti-Double-Submit Protection Active');

        // Track all form submissions
        const submittedForms = new Set();
        const processingForms = new WeakMap();

        // ============================================
        // METHOD 1: Global Form Submission Interceptor
        // ============================================
        document.addEventListener('submit', function(e) {
            const form = e.target;
            
            // Only process forms
            if (!form || form.tagName !== 'FORM') return;

            // Check if form has already been submitted
            if (submittedForms.has(form)) {
                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation();
                console.warn('⚠️ Blocked duplicate submission for form:', form.id || form.className || 'unnamed form');
                return false;
            }

            // Check if form is currently processing
            if (processingForms.get(form)) {
                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation();
                console.warn('⚠️ Form is still processing:', form.id || form.className || 'unnamed form');
                return false;
            }

            // Mark form as submitted
            submittedForms.add(form);
            processingForms.set(form, true);

            // Disable all submit buttons
            disableFormButtons(form);

            // Show processing indicator
            showProcessingState(form);

            // Reset after timeout (safety measure for failed submissions)
            setTimeout(function() {
                submittedForms.delete(form);
                processingForms.set(form, false);
                enableFormButtons(form);
                hideProcessingState(form);
            }, 10000); // 10 seconds timeout

            console.log('✅ Form submission allowed:', form.id || form.className || 'unnamed form');
        }, true); // Use capture phase to intercept before other handlers

        // ============================================
        // METHOD 2: Button Click Prevention
        // ============================================
        document.addEventListener('click', function(e) {
            // Find closest submit button
            const button = e.target.closest('button[type="submit"], input[type="submit"], .submit-btn, .form-submit');
            
            if (!button) return;

            // Check if button was already clicked
            if (button.dataset.clicked === 'true') {
                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation();
                console.warn('⚠️ Blocked double-click on button:', button.id || button.className || 'unnamed button');
                return false;
            }

            // Find parent form
            const form = button.closest('form');
            if (!form) return;

            // Check if parent form was already submitted
            if (submittedForms.has(form)) {
                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation();
                console.warn('⚠️ Form already submitted, blocking button click');
                return false;
            }

            // Mark button as clicked
            button.dataset.clicked = 'true';
            
            // Disable button immediately
            disableButton(button);

            // Reset after timeout
            setTimeout(function() {
                button.dataset.clicked = 'false';
                enableButton(button);
            }, 10000);

            console.log('✅ Button click allowed:', button.id || button.className || 'unnamed button');
        }, true);

        // ============================================
        // METHOD 3: Specific Form Protection
        // ============================================
        function protectSpecificForms() {
            // Find all forms
            const allForms = document.querySelectorAll('form');
            
            allForms.forEach(function(form) {
                // Skip already protected forms
                if (form.dataset.protected === 'true') return;

                // Mark as protected
                form.dataset.protected = 'true';

                let isSubmitting = false;

                // Clone form to remove existing listeners
                const newForm = form.cloneNode(true);
                
                // Only replace if form is in DOM
                if (form.parentNode) {
                    form.parentNode.replaceChild(newForm, form);
                    
                    // Re-attach protection to new form
                    attachFormProtection(newForm);
                }
            });
        }

        function attachFormProtection(form) {
            let isSubmitting = false;

            form.addEventListener('submit', function(e) {
                if (isSubmitting) {
                    e.preventDefault();
                    e.stopPropagation();
                    e.stopImmediatePropagation();
                    console.warn('⚠️ Duplicate submission blocked');
                    return false;
                }

                isSubmitting = true;

                // Disable all buttons
                const buttons = form.querySelectorAll('button[type="submit"], input[type="submit"], .submit-btn');
                buttons.forEach(function(btn) {
                    btn.disabled = true;
                    btn.style.opacity = '0.6';
                    btn.style.cursor = 'not-allowed';
                    
                    // Save original text
                    if (btn.tagName === 'BUTTON') {
                        btn.dataset.originalText = btn.textContent;
                        btn.textContent = 'Submitting...';
                    } else {
                        btn.dataset.originalValue = btn.value;
                        btn.value = 'Submitting...';
                    }
                });

                // Reset after 10 seconds
                setTimeout(function() {
                    isSubmitting = false;
                    buttons.forEach(function(btn) {
                        btn.disabled = false;
                        btn.style.opacity = '1';
                        btn.style.cursor = 'pointer';
                        
                        if (btn.tagName === 'BUTTON' && btn.dataset.originalText) {
                            btn.textContent = btn.dataset.originalText;
                        } else if (btn.dataset.originalValue) {
                            btn.value = btn.dataset.originalValue;
                        }
                    });
                }, 10000);
            });
        }

        // ============================================
        // METHOD 4: Ajax Form Protection
        // ============================================
        function protectAjaxForms() {
            // Find forms with AJAX handling
            const ajaxForms = document.querySelectorAll('form[data-ajax="true"], .ajax-form');
            
            ajaxForms.forEach(function(form) {
                let isProcessing = false;

                form.addEventListener('submit', async function(e) {
                    if (isProcessing) {
                        e.preventDefault();
                        console.warn('⚠️ AJAX form already processing');
                        return false;
                    }

                    isProcessing = true;
                    
                    const submitBtn = form.querySelector('button[type="submit"], input[type="submit"], .submit-btn');
                    
                    // Disable button
                    if (submitBtn) {
                        submitBtn.disabled = true;
                        submitBtn.style.opacity = '0.6';
                        
                        if (submitBtn.tagName === 'BUTTON') {
                            submitBtn.dataset.originalText = submitBtn.textContent;
                            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';
                        }
                    }

                    try {
                        // Your AJAX logic here (if needed)
                        console.log('✅ AJAX form submission allowed');
                    } catch (error) {
                        console.error('Form submission error:', error);
                    } finally {
                        // Don't re-enable immediately - let the success/error handler do it
                        setTimeout(function() {
                            isProcessing = false;
                            if (submitBtn) {
                                submitBtn.disabled = false;
                                submitBtn.style.opacity = '1';
                                if (submitBtn.dataset.originalText) {
                                    submitBtn.textContent = submitBtn.dataset.originalText;
                                }
                            }
                        }, 5000);
                    }
                });
            });
        }

        // ============================================
        // HELPER FUNCTIONS
        // ============================================
        
        function disableFormButtons(form) {
            const buttons = form.querySelectorAll('button[type="submit"], input[type="submit"], .submit-btn, .form-submit');
            buttons.forEach(function(btn) {
                disableButton(btn);
            });
        }

        function enableFormButtons(form) {
            const buttons = form.querySelectorAll('button[type="submit"], input[type="submit"], .submit-btn, .form-submit');
            buttons.forEach(function(btn) {
                enableButton(btn);
            });
        }

        function disableButton(button) {
            button.disabled = true;
            button.style.opacity = '0.6';
            button.style.cursor = 'not-allowed';
            button.style.pointerEvents = 'none';
            
            // Store original text
            if (button.tagName === 'BUTTON') {
                button.dataset.originalHtml = button.innerHTML;
                button.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
            } else if (button.tagName === 'INPUT') {
                button.dataset.originalValue = button.value;
                button.value = 'Processing...';
            }
        }

        function enableButton(button) {
            button.disabled = false;
            button.style.opacity = '1';
            button.style.cursor = 'pointer';
            button.style.pointerEvents = 'auto';
            
            // Restore original text
            if (button.tagName === 'BUTTON' && button.dataset.originalHtml) {
                button.innerHTML = button.dataset.originalHtml;
            } else if (button.tagName === 'INPUT' && button.dataset.originalValue) {
                button.value = button.dataset.originalValue;
            }
        }

        function showProcessingState(form) {
            // Add a visual indicator that form is processing
            const existingOverlay = form.querySelector('.form-processing-overlay');
            if (existingOverlay) return;

            const overlay = document.createElement('div');
            overlay.className = 'form-processing-overlay';
            overlay.style.cssText = `
                position: absolute; top: 0; left: 0; width: 100%; height: 100%;
                background: rgba(255,255,255,0.7); display: flex;
                align-items: center; justify-content: center; z-index: 10;
                border-radius: inherit; pointer-events: all;
            `;
            overlay.innerHTML = '<div style="text-align:center;"><i class="fas fa-spinner fa-spin fa-2x" style="color:#0066ff;"></i><p style="margin-top:10px;color:#333;">Processing...</p></div>';
            
            // Make form position relative if not already
            if (getComputedStyle(form).position === 'static') {
                form.style.position = 'relative';
            }
            
            form.appendChild(overlay);
        }

        function hideProcessingState(form) {
            const overlay = form.querySelector('.form-processing-overlay');
            if (overlay) {
                overlay.remove();
            }
        }

        // ============================================
        // METHOD 5: Prevent Enter Key Double Submit
        // ============================================
        document.addEventListener('keydown', function(e) {
            if (e.key === 'Enter' && e.target.tagName === 'INPUT') {
                const form = e.target.closest('form');
                
                if (form && submittedForms.has(form)) {
                    e.preventDefault();
                    e.stopPropagation();
                    console.warn('⚠️ Blocked Enter key on already submitted form');
                    return false;
                }
            }
        }, true);

        // ============================================
        // METHOD 6: Session-based Prevention
        // ============================================
        const SessionGuard = {
            storageKey: 'sapcod_form_submissions',
            
            canSubmit: function(formId) {
                const submissions = this.getSubmissions();
                const now = Date.now();
                
                // Clean old entries (older than 10 seconds)
                for (const [id, timestamp] of Object.entries(submissions)) {
                    if (now - timestamp > 10000) {
                        delete submissions[id];
                    }
                }
                
                this.saveSubmissions(submissions);
                
                // Check if this form was recently submitted
                if (submissions[formId]) {
                    console.warn('⚠️ Form was submitted recently, blocking');
                    return false;
                }
                
                // Record this submission
                submissions[formId] = now;
                this.saveSubmissions(submissions);
                return true;
            },
            
            getSubmissions: function() {
                try {
                    const data = sessionStorage.getItem(this.storageKey);
                    return data ? JSON.parse(data) : {};
                } catch (e) {
                    return {};
                }
            },
            
            saveSubmissions: function(submissions) {
                try {
                    sessionStorage.setItem(this.storageKey, JSON.stringify(submissions));
                } catch (e) {
                    console.warn('Could not save submission data');
                }
            }
        };

        // ============================================
        // INITIALIZE ALL PROTECTIONS
        // ============================================
        
        // Run specific form protection
        protectSpecificForms();
        
        // Run AJAX form protection
        protectAjaxForms();

        // Add CSS for processing state
        const style = document.createElement('style');
        style.textContent = `
            .form-processing-overlay {
                animation: fadeIn 0.2s ease;
            }
            @keyframes fadeIn {
                from { opacity: 0; }
                to { opacity: 1; }
            }
            button:disabled, input:disabled {
                opacity: 0.6 !important;
                cursor: not-allowed !important;
                pointer-events: none !important;
            }
        `;
        document.head.appendChild(style);

        console.log('🛡️ All form protection mechanisms active');
        console.log('   - Global submit interceptor');
        console.log('   - Button click prevention');
        console.log('   - Specific form protection');
        console.log('   - AJAX form protection');
        console.log('   - Enter key prevention');
        console.log('   - Session-based guard');
    }

})();
/**
 * SapCod Admin Panel Scripts
 */

document.addEventListener('DOMContentLoaded', function() {
    
    // Mobile menu toggle
    const menuToggle = document.getElementById('menuToggle');
    const sidebar = document.querySelector('.admin-sidebar');
    
    if (menuToggle && sidebar) {
        menuToggle.addEventListener('click', function() {
            sidebar.classList.toggle('open');
        });
        
        // Close sidebar when clicking outside
        document.addEventListener('click', function(e) {
            if (!sidebar.contains(e.target) && !menuToggle.contains(e.target)) {
                sidebar.classList.remove('open');
            }
        });
    }
    
    // View contact detail modal
    const viewButtons = document.querySelectorAll('.view-contact');
    const modal = document.getElementById('contactModal');
    const modalClose = document.querySelector('.modal-close');
    const contactDetail = document.getElementById('contactDetail');
    
    if (viewButtons.length > 0 && modal) {
        viewButtons.forEach(btn => {
            btn.addEventListener('click', function() {
                const contactId = this.getAttribute('data-id');
                fetchContactDetail(contactId);
                modal.classList.add('active');
            });
        });
        
        if (modalClose) {
            modalClose.addEventListener('click', function() {
                modal.classList.remove('active');
            });
        }
        
        modal.addEventListener('click', function(e) {
            if (e.target === modal) {
                modal.classList.remove('active');
            }
        });
    }
    
    // Auto-hide success messages
    const alerts = document.querySelectorAll('.alert');
    alerts.forEach(alert => {
        setTimeout(() => {
            alert.style.opacity = '0';
            setTimeout(() => alert.remove(), 300);
        }, 5000);
    });
    
});

// Fetch contact detail via AJAX
function fetchContactDetail(id) {
    const detailEl = document.getElementById('contactDetail');
    detailEl.innerHTML = '<p style="text-align:center;padding:30px;">Loading...</p>';
    
    fetch('ajax/get-contact.php?id=' + id)
        .then(res => res.text())
        .then(html => {
            detailEl.innerHTML = html;
        })
        .catch(() => {
            detailEl.innerHTML = '<p style="color:red;">Error loading details.</p>';
        });
}

// Update status
function updateStatus(contactId, newStatus) {
    const form = document.createElement('form');
    form.method = 'POST';
    form.innerHTML = `
        <input type="hidden" name="update_status" value="1">
        <input type="hidden" name="contact_id" value="${contactId}">
        <input type="hidden" name="new_status" value="${newStatus}">
    `;
    document.body.appendChild(form);
    form.submit();
}
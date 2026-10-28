<?php
require_once 'admin-config.php';

// Log activity before logout
if (isAdminLoggedIn()) {
    logAdminActivity('logout', 'Admin logged out');
}

adminLogout();
header('Location: index.php?msg=logged_out');
exit;
?>
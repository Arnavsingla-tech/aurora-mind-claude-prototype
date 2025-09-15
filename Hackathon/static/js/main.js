// Main JavaScript functionality for Mental Health Support App

document.addEventListener('DOMContentLoaded', function() {
    // Initialize app components
    initializeFlashMessages();
    initializeModals();
    initializeTooltips();
    initializeAccessibility();
});

// Flash Messages Management
function initializeFlashMessages() {
    // Auto-hide flash messages after 5 seconds
    const flashMessages = document.querySelectorAll('.flash-message');
    flashMessages.forEach(message => {
        setTimeout(() => {
            message.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => {
                message.remove();
            }, 300);
        }, 5000);
    });
}

// Modal Management
function initializeModals() {
    // Close modal when clicking outside
    window.addEventListener('click', function(event) {
        const modals = document.querySelectorAll('.modal');
        modals.forEach(modal => {
            if (event.target === modal) {
                modal.style.display = 'none';
            }
        });
    });

    // Close modal with Escape key
    document.addEventListener('keydown', function(event) {
        if (event.key === 'Escape') {
            const visibleModals = document.querySelectorAll('.modal[style*="block"]');
            visibleModals.forEach(modal => {
                modal.style.display = 'none';
            });
        }
    });
}

// Tooltip Management
function initializeTooltips() {
    const tooltipTriggers = document.querySelectorAll('[data-tooltip]');
    
    tooltipTriggers.forEach(trigger => {
        let tooltip = null;
        
        trigger.addEventListener('mouseenter', function() {
            const text = this.getAttribute('data-tooltip');
            tooltip = createTooltip(text);
            document.body.appendChild(tooltip);
            
            const rect = this.getBoundingClientRect();
            tooltip.style.left = rect.left + (rect.width / 2) - (tooltip.offsetWidth / 2) + 'px';
            tooltip.style.top = rect.top - tooltip.offsetHeight - 10 + 'px';
            
            setTimeout(() => {
                tooltip.classList.add('show');
            }, 10);
        });
        
        trigger.addEventListener('mouseleave', function() {
            if (tooltip) {
                tooltip.classList.remove('show');
                setTimeout(() => {
                    if (tooltip && tooltip.parentNode) {
                        tooltip.parentNode.removeChild(tooltip);
                    }
                }, 200);
            }
        });
    });
}

function createTooltip(text) {
    const tooltip = document.createElement('div');
    tooltip.className = 'custom-tooltip';
    tooltip.textContent = text;
    tooltip.style.cssText = `
        position: absolute;
        background: var(--secondary-color);
        color: white;
        padding: 8px 12px;
        border-radius: var(--border-radius);
        font-size: 12px;
        white-space: nowrap;
        z-index: 1001;
        opacity: 0;
        transform: translateY(5px);
        transition: all 0.2s ease;
        pointer-events: none;
    `;
    
    // Add arrow
    const arrow = document.createElement('div');
    arrow.style.cssText = `
        position: absolute;
        top: 100%;
        left: 50%;
        transform: translateX(-50%);
        border: 5px solid transparent;
        border-top-color: var(--secondary-color);
        width: 0;
        height: 0;
    `;
    tooltip.appendChild(arrow);
    
    return tooltip;
}

// Accessibility Improvements
function initializeAccessibility() {
    // Add keyboard navigation for custom elements
    const interactiveElements = document.querySelectorAll('.feature-card, .resource-card, .post-card');
    
    interactiveElements.forEach(element => {
        // Make elements focusable
        if (!element.hasAttribute('tabindex')) {
            element.setAttribute('tabindex', '0');
        }
        
        // Add keyboard event listeners
        element.addEventListener('keydown', function(event) {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                const link = this.querySelector('a, .btn');
                if (link) {
                    link.click();
                }
            }
        });
    });
    
    // Improve focus visibility
    const style = document.createElement('style');
    style.textContent = `
        *:focus {
            outline: 2px solid var(--primary-color);
            outline-offset: 2px;
        }
        
        .custom-tooltip.show {
            opacity: 1;
            transform: translateY(0);
        }
    `;
    document.head.appendChild(style);
}

// Utility Functions
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

function throttle(func, limit) {
    let inThrottle;
    return function() {
        const args = arguments;
        const context = this;
        if (!inThrottle) {
            func.apply(context, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    }
}

// Form Validation Utilities
function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

function validateRequired(value) {
    return value && value.trim().length > 0;
}

function showFieldError(field, message) {
    // Remove existing error
    const existingError = field.parentNode.querySelector('.field-error');
    if (existingError) {
        existingError.remove();
    }
    
    // Add new error
    const error = document.createElement('div');
    error.className = 'field-error';
    error.style.cssText = `
        color: var(--accent-color);
        font-size: 14px;
        margin-top: 5px;
    `;
    error.textContent = message;
    field.parentNode.appendChild(error);
    
    // Add error styling to field
    field.style.borderColor = 'var(--accent-color)';
}

function clearFieldError(field) {
    const error = field.parentNode.querySelector('.field-error');
    if (error) {
        error.remove();
    }
    field.style.borderColor = '';
}

// Animation Utilities
function fadeIn(element, duration = 300) {
    element.style.opacity = '0';
    element.style.display = 'block';
    
    let start = performance.now();
    
    function animate(currentTime) {
        const elapsed = currentTime - start;
        const progress = Math.min(elapsed / duration, 1);
        
        element.style.opacity = progress;
        
        if (progress < 1) {
            requestAnimationFrame(animate);
        }
    }
    
    requestAnimationFrame(animate);
}

function fadeOut(element, duration = 300) {
    let start = performance.now();
    const initialOpacity = parseFloat(getComputedStyle(element).opacity);
    
    function animate(currentTime) {
        const elapsed = currentTime - start;
        const progress = Math.min(elapsed / duration, 1);
        
        element.style.opacity = initialOpacity * (1 - progress);
        
        if (progress < 1) {
            requestAnimationFrame(animate);
        } else {
            element.style.display = 'none';
        }
    }
    
    requestAnimationFrame(animate);
}

function slideUp(element, duration = 300) {
    element.style.overflow = 'hidden';
    element.style.height = element.offsetHeight + 'px';
    element.style.transition = `height ${duration}ms ease`;
    
    requestAnimationFrame(() => {
        element.style.height = '0px';
        setTimeout(() => {
            element.style.display = 'none';
            element.style.height = '';
            element.style.overflow = '';
            element.style.transition = '';
        }, duration);
    });
}

function slideDown(element, duration = 300) {
    element.style.display = 'block';
    element.style.overflow = 'hidden';
    const height = element.scrollHeight;
    element.style.height = '0px';
    element.style.transition = `height ${duration}ms ease`;
    
    requestAnimationFrame(() => {
        element.style.height = height + 'px';
        setTimeout(() => {
            element.style.height = '';
            element.style.overflow = '';
            element.style.transition = '';
        }, duration);
    });
}

// Local Storage Helpers (with fallback for environments that don't support it)
function setLocalStorageItem(key, value) {
    try {
        if (typeof Storage !== 'undefined') {
            localStorage.setItem(key, JSON.stringify(value));
        } else {
            // Fallback to memory storage
            window.memoryStorage = window.memoryStorage || {};
            window.memoryStorage[key] = value;
        }
    } catch (e) {
        console.warn('Storage not available:', e);
    }
}

function getLocalStorageItem(key) {
    try {
        if (typeof Storage !== 'undefined') {
            const item = localStorage.getItem(key);
            return item ? JSON.parse(item) : null;
        } else {
            // Fallback to memory storage
            return window.memoryStorage ? window.memoryStorage[key] : null;
        }
    } catch (e) {
        console.warn('Storage not available:', e);
        return null;
    }
}

function removeLocalStorageItem(key) {
    try {
        if (typeof Storage !== 'undefined') {
            localStorage.removeItem(key);
        } else {
            // Fallback to memory storage
            if (window.memoryStorage) {
                delete window.memoryStorage[key];
            }
        }
    } catch (e) {
        console.warn('Storage not available:', e);
    }
}

// Network Status Monitoring
function initializeNetworkMonitoring() {
    function updateNetworkStatus() {
        const isOnline = navigator.onLine;
        const statusElement = document.getElementById('network-status');
        
        if (statusElement) {
            if (isOnline) {
                statusElement.style.display = 'none';
            } else {
                statusElement.style.display = 'block';
                statusElement.innerHTML = '⚠️ You are currently offline. Some features may not be available.';
                statusElement.className = 'network-status offline';
            }
        }
    }
    
    window.addEventListener('online', updateNetworkStatus);
    window.addEventListener('offline', updateNetworkStatus);
    updateNetworkStatus(); // Initial check
}

// Initialize network monitoring
initializeNetworkMonitoring();

// Error Handling
window.addEventListener('error', function(event) {
    console.error('JavaScript error:', event.error);
    
    // Show user-friendly error message
    const errorContainer = document.createElement('div');
    errorContainer.className = 'flash-message flash-error';
    errorContainer.innerHTML = `
        <span>Something went wrong. Please refresh the page and try again.</span>
        <button class="flash-close" onclick="this.parentElement.remove()">&times;</button>
    `;
    
    const flashContainer = document.querySelector('.flash-messages') || document.body;
    flashContainer.appendChild(errorContainer);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        if (errorContainer.parentNode) {
            errorContainer.remove();
        }
    }, 5000);
});

// Export functions for use in other scripts
window.MentalHealthApp = {
    fadeIn,
    fadeOut,
    slideUp,
    slideDown,
    debounce,
    throttle,
    validateEmail,
    validateRequired,
    showFieldError,
    clearFieldError,
    setLocalStorageItem,
    getLocalStorageItem,
    removeLocalStorageItem
};
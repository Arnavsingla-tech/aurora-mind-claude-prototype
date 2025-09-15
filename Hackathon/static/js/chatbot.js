// Chatbot JavaScript functionality

class Chatbot {
    constructor() {
        this.messageInput = document.getElementById('messageInput');
        this.chatForm = document.getElementById('chatForm');
        this.chatMessages = document.getElementById('chatMessages');
        this.sendButton = document.getElementById('sendButton');
        this.charCount = document.getElementById('charCount');
        this.typingIndicator = document.getElementById('typingIndicator');
        this.crisisModal = document.getElementById('crisisModal');
        this.closeCrisisModal = document.getElementById('closeCrisisModal');
        
        this.isTyping = false;
        this.messageHistory = [];
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.loadMessageHistory();
        this.setupAutoResize();
        this.focusInput();
    }
    
    setupEventListeners() {
        // Form submission
        this.chatForm.addEventListener('submit', (e) => this.handleSubmit(e));
        
        // Character counter
        this.messageInput.addEventListener('input', () => this.updateCharCounter());
        
        // Enter key handling
        this.messageInput.addEventListener('keydown', (e) => this.handleKeydown(e));
        
        // Crisis modal close
        if (this.closeCrisisModal) {
            this.closeCrisisModal.addEventListener('click', () => this.closeCrisisModalHandler());
        }
        
        // Auto-save draft
        this.messageInput.addEventListener('input', 
            window.MentalHealthApp.debounce(() => this.saveDraft(), 500)
        );
        
        // Load draft on page load
        this.loadDraft();
    }
    
    setupAutoResize() {
        this.messageInput.addEventListener('input', () => {
            this.messageInput.style.height = 'auto';
            this.messageInput.style.height = Math.min(this.messageInput.scrollHeight, 120) + 'px';
        });
    }
    
    focusInput() {
        setTimeout(() => {
            this.messageInput.focus();
        }, 100);
    }
    
    handleSubmit(e) {
        e.preventDefault();
        
        const message = this.messageInput.value.trim();
        if (!message || this.isTyping) {
            return;
        }
        
        this.sendMessage(message);
    }
    
    handleKeydown(e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            this.chatForm.dispatchEvent(new Event('submit'));
        }
    }
    
    updateCharCounter() {
        const length = this.messageInput.value.length;
        this.charCount.textContent = length;
        
        // Update styling based on character count
        if (length > 450) {
            this.charCount.parentElement.classList.add('warning');
        } else {
            this.charCount.parentElement.classList.remove('warning');
        }
        
        // Disable send button if over limit
        this.sendButton.disabled = length > 500 || length === 0;
    }
    
    async sendMessage(message) {
        try {
            // Add user message to chat
            this.addMessage(message, 'user');
            
            // Clear input and reset height
            this.messageInput.value = '';
            this.messageInput.style.height = 'auto';
            this.updateCharCounter();
            this.clearDraft();
            
            // Show typing indicator
            this.showTyping();
            
            // Send message to backend
            const response = await fetch('/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ message: message })
            });
            
            if (!response.ok) {
                throw new Error('Network response was not ok');
            }
            
            const data = await response.json();
            
            // Hide typing indicator
            this.hideTyping();
            
            // Add bot response
            this.addMessage(data.message, 'bot', data);
            
            // Check for crisis response
            if (data.is_crisis) {
                this.showCrisisModal(data.resources);
            }
            
        } catch (error) {
            console.error('Error sending message:', error);
            this.hideTyping();
            this.addMessage('Sorry, I\'m having trouble responding right now. Please try again in a moment.', 'bot', { is_error: true });
        }
    }
    
    addMessage(content, sender, data = {}) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${sender}-message`;
        
        const messageContent = document.createElement('div');
        messageContent.className = 'message-content';
        
        const messageText = document.createElement('p');
        messageText.textContent = content;
        messageContent.appendChild(messageText);
        
        // Add resources if provided
        if (data.resources) {
            const resourcesDiv = document.createElement('div');
            resourcesDiv.className = 'crisis-resources-inline';
            resourcesDiv.innerHTML = `
                <p><strong>Crisis Resources:</strong></p>
                <ul>
                    <li><strong>Crisis Line:</strong> <a href="tel:988">${data.resources.crisis_line}</a></li>
                    <li><strong>Crisis Text:</strong> <a href="sms:741741?body=HOME">${data.resources.text_line}</a></li>
                    <li><strong>Emergency:</strong> <a href="tel:911">${data.resources.emergency}</a></li>
                </ul>
            `;
            messageContent.appendChild(resourcesDiv);
        }
        
        // Add timestamp
        const timestamp = document.createElement('small');
        timestamp.className = 'message-time';
        timestamp.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        messageContent.appendChild(timestamp);
        
        messageDiv.appendChild(messageContent);
        this.chatMessages.appendChild(messageDiv);
        
        // Scroll to bottom
        this.scrollToBottom();
        
        // Save to history
        this.messageHistory.push({
            content,
            sender,
            timestamp: Date.now(),
            data
        });
        this.saveMessageHistory();
        
        // Announce to screen readers
        this.announceMessage(content, sender);
    }
    
    showTyping() {
        this.isTyping = true;
        this.typingIndicator.style.display = 'flex';
        this.sendButton.disabled = true;
        this.scrollToBottom();
    }
    
    hideTyping() {
        this.isTyping = false;
        this.typingIndicator.style.display = 'none';
        this.sendButton.disabled = this.messageInput.value.trim().length === 0;
    }
    
    scrollToBottom() {
        setTimeout(() => {
            this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
        }, 100);
    }
    
    showCrisisModal(resources) {
        if (this.crisisModal) {
            this.crisisModal.style.display = 'block';
            
            // Focus on modal for accessibility
            const firstButton = this.crisisModal.querySelector('.crisis-btn');
            if (firstButton) {
                firstButton.focus();
            }
        }
    }
    
    closeCrisisModalHandler() {
        if (this.crisisModal) {
            this.crisisModal.style.display = 'none';
            this.messageInput.focus();
        }
    }
    
    announceMessage(content, sender) {
        // Create announcement for screen readers
        const announcement = document.createElement('div');
        announcement.setAttribute('aria-live', 'polite');
        announcement.setAttribute('aria-atomic', 'true');
        announcement.className = 'sr-only';
        announcement.textContent = `${sender === 'bot' ? 'Support bot' : 'You'} said: ${content}`;
        
        document.body.appendChild(announcement);
        
        // Remove after announcement
        setTimeout(() => {
            document.body.removeChild(announcement);
        }, 1000);
    }
    
    saveDraft() {
        const draft = this.messageInput.value.trim();
        if (draft) {
            window.MentalHealthApp.setLocalStorageItem('chatbot_draft', draft);
        } else {
            window.MentalHealthApp.removeLocalStorageItem('chatbot_draft');
        }
    }
    
    loadDraft() {
        const draft = window.MentalHealthApp.getLocalStorageItem('chatbot_draft');
        if (draft) {
            this.messageInput.value = draft;
            this.updateCharCounter();
        }
    }
    
    clearDraft() {
        window.MentalHealthApp.removeLocalStorageItem('chatbot_draft');
    }
    
    saveMessageHistory() {
        // Keep only last 50 messages to avoid storage issues
        const recentHistory = this.messageHistory.slice(-50);
        window.MentalHealthApp.setLocalStorageItem('chatbot_history', recentHistory);
    }
    
    loadMessageHistory() {
        const history = window.MentalHealthApp.getLocalStorageItem('chatbot_history');
        if (history && Array.isArray(history)) {
            this.messageHistory = history;
            
            // Restore recent messages (last 10)
            const recentMessages = history.slice(-10);
            recentMessages.forEach(msg => {
                if (msg.content && msg.sender) {
                    this.addMessageToDOM(msg.content, msg.sender, msg.data || {}, false);
                }
            });
        }
    }
    
    addMessageToDOM(content, sender, data = {}, shouldScroll = true) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${sender}-message`;
        
        const messageContent = document.createElement('div');
        messageContent.className = 'message-content';
        
        const messageText = document.createElement('p');
        messageText.textContent = content;
        messageContent.appendChild(messageText);
        
        // Add resources if provided
        if (data.resources) {
            const resourcesDiv = document.createElement('div');
            resourcesDiv.className = 'crisis-resources-inline';
            resourcesDiv.innerHTML = `
                <p><strong>Crisis Resources:</strong></p>
                <ul>
                    <li><strong>Crisis Line:</strong> <a href="tel:988">${data.resources.crisis_line}</a></li>
                    <li><strong>Crisis Text:</strong> <a href="sms:741741?body=HOME">${data.resources.text_line}</a></li>
                    <li><strong>Emergency:</strong> <a href="tel:911">${data.resources.emergency}</a></li>
                </ul>
            `;
            messageContent.appendChild(resourcesDiv);
        }
        
        // Add timestamp
        const timestamp = document.createElement('small');
        timestamp.className = 'message-time';
        timestamp.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        messageContent.appendChild(timestamp);
        
        messageDiv.appendChild(messageContent);
        this.chatMessages.appendChild(messageDiv);
        
        if (shouldScroll) {
            this.scrollToBottom();
        }
    }
    
    clearChat() {
        this.chatMessages.innerHTML = `
            <div class="message bot-message">
                <div class="message-content">
                    <p>Hello! I'm your mental health support chatbot. I'm here to provide a safe space to talk about what's on your mind. How are you feeling today?</p>
                    <small class="message-time"></small>
                </div>
            </div>
        `;
        this.messageHistory = [];
        this.saveMessageHistory();
    }
    
    exportChat() {
        const chatData = {
            messages: this.messageHistory,
            exportDate: new Date().toISOString(),
            sessionId: 'anonymous'
        };
        
        const blob = new Blob([JSON.stringify(chatData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `chat-export-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
}

// Add CSS for crisis resources inline
const style = document.createElement('style');
style.textContent = `
    .crisis-resources-inline {
        background-color: #fef5e7;
        border: 1px solid var(--accent-color);
        border-radius: var(--border-radius);
        padding: 15px;
        margin-top: 15px;
    }
    
    .crisis-resources-inline p {
        margin-bottom: 10px;
        font-weight: bold;
        color: var(--accent-color);
    }
    
    .crisis-resources-inline ul {
        list-style: none;
        margin: 0;
        padding: 0;
    }
    
    .crisis-resources-inline li {
        margin-bottom: 8px;
        padding-left: 20px;
        position: relative;
    }
    
    .crisis-resources-inline li::before {
        content: "🚨";
        position: absolute;
        left: 0;
        top: 0;
    }
    
    .crisis-resources-inline a {
        color: var(--accent-color);
        text-decoration: none;
        font-weight: bold;
    }
    
    .crisis-resources-inline a:hover {
        text-decoration: underline;
    }
    
    .sr-only {
        position: absolute;
        width: 1px;
        height: 1px;
        padding: 0;
        margin: -1px;
        overflow: hidden;
        clip: rect(0, 0, 0, 0);
        white-space: nowrap;
        border: 0;
    }
`;
document.head.appendChild(style);

// Initialize chatbot when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    window.chatbot = new Chatbot();
});

// Add keyboard shortcuts
document.addEventListener('keydown', function(event) {
    // Ctrl/Cmd + K to focus chat input
    if ((event.ctrlKey || event.metaKey) && event.key === 'k') {
        event.preventDefault();
        if (window.chatbot && window.chatbot.messageInput) {
            window.chatbot.messageInput.focus();
        }
    }
    
    // Escape to close crisis modal
    if (event.key === 'Escape') {
        if (window.chatbot && window.chatbot.crisisModal) {
            window.chatbot.closeCrisisModalHandler();
        }
    }
});

// Export chatbot instance for debugging
window.Chatbot = Chatbot;
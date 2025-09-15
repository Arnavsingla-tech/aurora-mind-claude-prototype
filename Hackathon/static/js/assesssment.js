// Assessment JavaScript functionality

class AssessmentManager {
    constructor() {
        this.form = document.querySelector('#phq9Form, #gad7Form');
        this.progressBar = document.getElementById('progressFill');
        this.progressText = document.getElementById('progressText');
        this.submitBtn = document.getElementById('submitBtn');
        this.questions = document.querySelectorAll('.question-group');
        this.crisisWarningModal = document.getElementById('crisisWarningModal');
        
        this.currentQuestion = 0;
        this.totalQuestions = this.questions.length;
        this.responses = {};
        this.isSubmitting = false;
        
        this.init();
    }
    
    init() {
        if (!this.form) return;
        
        this.setupEventListeners();
        this.updateProgress();
        this.loadSavedResponses();
        this.setupAutoSave();
        this.addAccessibilityFeatures();
    }
    
    setupEventListeners() {
        // Radio button change events
        const radioButtons = this.form.querySelectorAll('input[type="radio"]');
        radioButtons.forEach(radio => {
            radio.addEventListener('change', (e) => this.handleRadioChange(e));
        });
        
        // Form submission
        this.form.addEventListener('submit', (e) => this.handleSubmit(e));
        
        // Keyboard navigation
        document.addEventListener('keydown', (e) => this.handleKeyNavigation(e));
        
        // Crisis warning modal close
        if (this.crisisWarningModal) {
            const closeBtn = this.crisisWarningModal.querySelector('.close, [onclick*="closeCrisisWarning"]');
            if (closeBtn) {
                closeBtn.addEventListener('click', () => this.closeCrisisWarning());
            }
        }
    }
    
    handleRadioChange(event) {
        const questionNum = event.target.name;
        const value = parseInt(event.target.value);
        
        this.responses[questionNum] = value;
        this.updateProgress();
        this.saveResponses();
        
        // Check for crisis response (question 9 in PHQ-9 about self-harm thoughts)
        if (questionNum === 'q9' && value > 0) {
            this.showCrisisWarning();
        }
        
        // Auto-advance to next question on selection
        this.autoAdvanceToNext(event.target);
    }
    
    autoAdvanceToNext(currentRadio) {
        setTimeout(() => {
            const currentQuestionGroup = currentRadio.closest('.question-group');
            const nextQuestionGroup = currentQuestionGroup.nextElementSibling;
            
            if (nextQuestionGroup && nextQuestionGroup.classList.contains('question-group')) {
                const firstRadio = nextQuestionGroup.querySelector('input[type="radio"]');
                if (firstRadio) {
                    firstRadio.focus();
                    nextQuestionGroup.scrollIntoView({ 
                        behavior: 'smooth', 
                        block: 'center' 
                    });
                }
            } else {
                // Focus on submit button if this was the last question
                this.submitBtn.focus();
                this.submitBtn.scrollIntoView({ 
                    behavior: 'smooth', 
                    block: 'center' 
                });
            }
        }, 300);
    }
    
    updateProgress() {
        const answeredQuestions = Object.keys(this.responses).length;
        const progressPercentage = (answeredQuestions / this.totalQuestions) * 100;
        
        this.progressBar.style.width = progressPercentage + '%';
        this.progressText.textContent = `Question ${Math.min(answeredQuestions + 1, this.totalQuestions)} of ${this.totalQuestions}`;
        
        // Enable submit button when all questions are answered
        this.submitBtn.disabled = answeredQuestions < this.totalQuestions || this.isSubmitting;
        
        // Update submit button text
        if (answeredQuestions === this.totalQuestions) {
            this.submitBtn.textContent = 'Complete Assessment';
            this.submitBtn.classList.add('btn-success');
        } else {
            this.submitBtn.textContent = `${this.totalQuestions - answeredQuestions} questions remaining`;
            this.submitBtn.classList.remove('btn-success');
        }
    }
    
    handleSubmit(event) {
        if (this.isSubmitting) {
            event.preventDefault();
            return;
        }
        
        // Validate all questions are answered
        const answeredQuestions = Object.keys(this.responses).length;
        if (answeredQuestions < this.totalQuestions) {
            event.preventDefault();
            this.showValidationError();
            return;
        }
        
        this.isSubmitting = true;
        this.submitBtn.disabled = true;
        this.submitBtn.innerHTML = `
            <span class="loading-spinner"></span>
            Processing Assessment...
        `;
        
        // Clear saved responses since we're submitting
        this.clearSavedResponses();
        
        // Let form submit naturally
        return true;
    }
    
    showValidationError() {
        // Find first unanswered question
        for (let i = 1; i <= this.totalQuestions; i++) {
            const questionName = `q${i}`;
            if (!this.responses[questionName]) {
                const questionGroup = document.querySelector(`[data-question="${i}"]`);
                if (questionGroup) {
                    questionGroup.scrollIntoView({ 
                        behavior: 'smooth', 
                        block: 'center' 
                    });
                    
                    // Highlight the question
                    questionGroup.style.backgroundColor = '#ffeaa7';
                    setTimeout(() => {
                        questionGroup.style.backgroundColor = '';
                    }, 2000);
                    
                    // Focus first radio button
                    const firstRadio = questionGroup.querySelector('input[type="radio"]');
                    if (firstRadio) {
                        firstRadio.focus();
                    }
                }
                break;
            }
        }
        
        // Show error message
        this.showErrorMessage('Please answer all questions before submitting.');
    }
    
    showErrorMessage(message) {
        // Remove existing error message
        const existingError = document.querySelector('.assessment-error');
        if (existingError) {
            existingError.remove();
        }
        
        // Create and show new error message
        const errorDiv = document.createElement('div');
        errorDiv.className = 'assessment-error';
        errorDiv.style.cssText = `
            background-color: #ffeaa7;
            border: 2px solid var(--warning-color);
            color: var(--secondary-color);
            padding: 15px 20px;
            border-radius: var(--border-radius);
            margin: 20px 0;
            text-align: center;
            font-weight: 500;
            animation: shake 0.5s ease-in-out;
        `;
        errorDiv.textContent = message;
        
        this.form.insertBefore(errorDiv, this.form.firstChild);
        
        // Remove after 5 seconds
        setTimeout(() => {
            if (errorDiv.parentNode) {
                errorDiv.remove();
            }
        }, 5000);
    }
    
    showCrisisWarning() {
        if (this.crisisWarningModal) {
            this.crisisWarningModal.style.display = 'block';
            
            // Focus on the continue button
            const continueBtn = this.crisisWarningModal.querySelector('.btn');
            if (continueBtn) {
                continueBtn.focus();
            }
        }
    }
    
    closeCrisisWarning() {
        if (this.crisisWarningModal) {
            this.crisisWarningModal.style.display = 'none';
            
            // Return focus to the question that triggered the warning
            const q9Radio = document.querySelector('input[name="q9"]:checked');
            if (q9Radio) {
                q9Radio.focus();
            }
        }
    }
    
    handleKeyNavigation(event) {
        // Only handle if we're in an assessment form
        if (!document.activeElement || !document.activeElement.closest('#phq9Form, #gad7Form')) {
            return;
        }
        
        const focusedElement = document.activeElement;
        
        if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
            event.preventDefault();
            this.focusNext(focusedElement);
        } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
            event.preventDefault();
            this.focusPrevious(focusedElement);
        } else if (event.key === 'Enter' || event.key === ' ') {
            if (focusedElement.type === 'radio') {
                event.preventDefault();
                focusedElement.checked = true;
                focusedElement.dispatchEvent(new Event('change'));
            }
        }
    }
    
    focusNext(currentElement) {
        const allRadios = Array.from(this.form.querySelectorAll('input[type="radio"]'));
        const currentIndex = allRadios.indexOf(currentElement);
        
        if (currentIndex < allRadios.length - 1) {
            allRadios[currentIndex + 1].focus();
        } else {
            this.submitBtn.focus();
        }
    }
    
    focusPrevious(currentElement) {
        const allRadios = Array.from(this.form.querySelectorAll('input[type="radio"]'));
        const currentIndex = allRadios.indexOf(currentElement);
        
        if (currentIndex > 0) {
            allRadios[currentIndex - 1].focus();
        }
    }
    
    saveResponses() {
        const assessmentType = this.form.id === 'phq9Form' ? 'phq9' : 'gad7';
        window.MentalHealthApp.setLocalStorageItem(`${assessmentType}_responses`, this.responses);
    }
    
    loadSavedResponses() {
        const assessmentType = this.form.id === 'phq9Form' ? 'phq9' : 'gad7';
        const savedResponses = window.MentalHealthApp.getLocalStorageItem(`${assessmentType}_responses`);
        
        if (savedResponses) {
            this.responses = savedResponses;
            
            // Restore radio button selections
            Object.keys(savedResponses).forEach(questionName => {
                const value = savedResponses[questionName];
                const radio = this.form.querySelector(`input[name="${questionName}"][value="${value}"]`);
                if (radio) {
                    radio.checked = true;
                }
            });
            
            this.updateProgress();
            
            // Show restoration message
            this.showInfoMessage('Your previous responses have been restored.');
        }
    }
    
    clearSavedResponses() {
        const assessmentType = this.form.id === 'phq9Form' ? 'phq9' : 'gad7';
        window.MentalHealthApp.removeLocalStorageItem(`${assessmentType}_responses`);
    }
    
    setupAutoSave() {
        // Save responses periodically
        setInterval(() => {
            if (Object.keys(this.responses).length > 0) {
                this.saveResponses();
            }
        }, 30000); // Save every 30 seconds
    }
    
    addAccessibilityFeatures() {
        // Add aria-labels and descriptions
        this.questions.forEach((question, index) => {
            const questionTitle = question.querySelector('h3');
            const radioGroup = question.querySelector('.radio-group');
            
            if (questionTitle && radioGroup) {
                const questionId = `question-${index + 1}`;
                questionTitle.id = questionId;
                radioGroup.setAttribute('role', 'radiogroup');
                radioGroup.setAttribute('aria-labelledby', questionId);
            }
        });
        
        // Add progress announcement
        const progressAnnouncement = document.createElement('div');
        progressAnnouncement.setAttribute('aria-live', 'polite');
        progressAnnouncement.setAttribute('aria-atomic', 'true');
        progressAnnouncement.className = 'sr-only';
        progressAnnouncement.id = 'progress-announcement';
        document.body.appendChild(progressAnnouncement);
    }
    
    announceProgress() {
        const announcement = document.getElementById('progress-announcement');
        if (announcement) {
            const answeredQuestions = Object.keys(this.responses).length;
            announcement.textContent = `Question ${answeredQuestions} of ${this.totalQuestions} answered`;
        }
    }
    
    showInfoMessage(message) {
        const infoDiv = document.createElement('div');
        infoDiv.className = 'assessment-info';
        infoDiv.style.cssText = `
            background-color: #e3f2fd;
            border: 2px solid var(--primary-color);
            color: var(--secondary-color);
            padding: 15px 20px;
            border-radius: var(--border-radius);
            margin: 20px 0;
            text-align: center;
            font-weight: 500;
        `;
        infoDiv.textContent = message;
        
        this.form.insertBefore(infoDiv, this.form.firstChild);
        
        // Remove after 3 seconds
        setTimeout(() => {
            if (infoDiv.parentNode) {
                infoDiv.remove();
            }
        }, 3000);
    }
    
    resetAssessment() {
        this.responses = {};
        this.currentQuestion = 0;
        
        // Clear all radio buttons
        const radios = this.form.querySelectorAll('input[type="radio"]');
        radios.forEach(radio => {
            radio.checked = false;
        });
        
        this.updateProgress();
        this.clearSavedResponses();
        
        // Scroll to top
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
}

// Global function for crisis warning modal
function closeCrisisWarning() {
    if (window.assessmentManager) {
        window.assessmentManager.closeCrisisWarning();
    }
}

// Add CSS for animations and loading spinner
const style = document.createElement('style');
style.textContent = `
    @keyframes shake {
        0%, 100% { transform: translateX(0); }
        25% { transform: translateX(-5px); }
        75% { transform: translateX(5px); }
    }
    
    .loading-spinner {
        display: inline-block;
        width: 16px;
        height: 16px;
        border: 2px solid #ffffff;
        border-radius: 50%;
        border-top-color: transparent;
        animation: spin 1s ease-in-out infinite;
        margin-right: 8px;
    }
    
    @keyframes spin {
        to { transform: rotate(360deg); }
    }
    
    .btn-success {
        background-color: var(--success-color) !important;
    }
    
    .btn-success:hover {
        background-color: #27ae60 !important;
    }
    
    .question-group {
        transition: background-color 0.3s ease;
    }
    
    .radio-option:focus-within {
        border-color: var(--primary-color);
        box-shadow: 0 0 0 2px rgba(52, 152, 219, 0.2);
    }
    
    .progress-bar {
        position: relative;
        overflow: visible;
    }
    
    .progress-fill {
        transition: width 0.5s ease-out;
        position: relative;
    }
    
    .progress-fill::after {
        content: '';
        position: absolute;
        right: -4px;
        top: -2px;
        width: 8px;
        height: 12px;
        background-color: var(--primary-color);
        border-radius: 4px;
        opacity: 0.8;
    }
`;
document.head.appendChild(style);

// Initialize assessment manager when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    window.assessmentManager = new AssessmentManager();
});

// Export for debugging
window.AssessmentManager = AssessmentManager;
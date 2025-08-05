class PomodoroTimer {
    constructor() {
        // DOM elements
        this.timeDisplay = document.getElementById('time-display');
        this.sessionType = document.getElementById('session-type');
        this.sessionCount = document.getElementById('session-count');
        this.startPauseBtn = document.getElementById('start-pause-btn');
        this.resetBtn = document.getElementById('reset-btn');
        this.btnText = document.getElementById('btn-text');
        this.progressRing = document.querySelector('.progress-ring-progress');
        this.timerCard = document.querySelector('.timer-card');
        
        // Settings inputs
        this.workTimeInput = document.getElementById('work-time');
        this.shortBreakInput = document.getElementById('short-break');
        this.longBreakInput = document.getElementById('long-break');
        
        // Timer state
        this.isRunning = false;
        this.isPaused = false;
        this.currentSession = 1;
        this.currentMode = 'work'; // 'work', 'shortBreak', 'longBreak'
        this.timeLeft = 25 * 60; // seconds
        this.totalTime = 25 * 60;
        this.timer = null;
        
        // Progress ring properties
        this.circumference = 2 * Math.PI * 140; // radius = 140
        this.progressRing.style.strokeDasharray = this.circumference;
        this.progressRing.style.strokeDashoffset = this.circumference;
        
        this.init();
    }
    
    init() {
        this.updateDisplay();
        this.bindEvents();
        this.loadSettings();
    }
    
    bindEvents() {
        this.startPauseBtn.addEventListener('click', () => this.toggleTimer());
        this.resetBtn.addEventListener('click', () => this.resetTimer());
        
        // Settings change events
        this.workTimeInput.addEventListener('change', () => this.updateSettings());
        this.shortBreakInput.addEventListener('change', () => this.updateSettings());
        this.longBreakInput.addEventListener('change', () => this.updateSettings());
        
        // Prevent settings change during active timer
        [this.workTimeInput, this.shortBreakInput, this.longBreakInput].forEach(input => {
            input.addEventListener('focus', () => {
                if (this.isRunning) {
                    input.blur();
                    this.showNotification('タイマー実行中は設定を変更できません');
                }
            });
        });
    }
    
    loadSettings() {
        const savedSettings = localStorage.getItem('pomodoroSettings');
        if (savedSettings) {
            const settings = JSON.parse(savedSettings);
            this.workTimeInput.value = settings.workTime || 25;
            this.shortBreakInput.value = settings.shortBreak || 5;
            this.longBreakInput.value = settings.longBreak || 15;
        }
        this.updateSettings();
    }
    
    saveSettings() {
        const settings = {
            workTime: parseInt(this.workTimeInput.value),
            shortBreak: parseInt(this.shortBreakInput.value),
            longBreak: parseInt(this.longBreakInput.value)
        };
        localStorage.setItem('pomodoroSettings', JSON.stringify(settings));
    }
    
    updateSettings() {
        if (!this.isRunning) {
            this.saveSettings();
            this.resetTimer();
        }
    }
    
    toggleTimer() {
        if (this.isRunning) {
            this.pauseTimer();
        } else {
            this.startTimer();
        }
    }
    
    startTimer() {
        this.isRunning = true;
        this.isPaused = false;
        this.btnText.textContent = '一時停止';
        this.startPauseBtn.classList.add('running');
        
        this.timer = setInterval(() => {
            this.timeLeft--;
            this.updateDisplay();
            this.updateProgress();
            
            if (this.timeLeft <= 0) {
                this.completeSession();
            }
        }, 1000);
        
        // Disable settings during timer
        this.toggleSettingsDisabled(true);
    }
    
    pauseTimer() {
        this.isRunning = false;
        this.isPaused = true;
        this.btnText.textContent = '再開';
        this.startPauseBtn.classList.remove('running');
        
        clearInterval(this.timer);
        
        // Enable settings when paused
        this.toggleSettingsDisabled(false);
    }
    
    resetTimer() {
        this.isRunning = false;
        this.isPaused = false;
        this.btnText.textContent = '開始';
        this.startPauseBtn.classList.remove('running');
        
        clearInterval(this.timer);
        
        // Reset to work mode
        this.currentMode = 'work';
        this.timeLeft = parseInt(this.workTimeInput.value) * 60;
        this.totalTime = this.timeLeft;
        
        this.updateDisplay();
        this.updateProgress();
        this.updateSessionDisplay();
        this.toggleSettingsDisabled(false);
        
        // Remove break mode styling
        this.timerCard.classList.remove('break-mode');
    }
    
    completeSession() {
        this.isRunning = false;
        clearInterval(this.timer);
        
        this.playNotificationSound();
        this.showNotification(this.getCompletionMessage());
        
        // Move to next session
        this.nextSession();
    }
    
    nextSession() {
        if (this.currentMode === 'work') {
            // After work, go to break
            if (this.currentSession % 4 === 0) {
                // Long break after 4 work sessions
                this.currentMode = 'longBreak';
                this.timeLeft = parseInt(this.longBreakInput.value) * 60;
            } else {
                // Short break
                this.currentMode = 'shortBreak';
                this.timeLeft = parseInt(this.shortBreakInput.value) * 60;
            }
            this.timerCard.classList.add('break-mode');
        } else {
            // After break, go to work
            this.currentMode = 'work';
            this.timeLeft = parseInt(this.workTimeInput.value) * 60;
            this.currentSession++;
            this.timerCard.classList.remove('break-mode');
        }
        
        this.totalTime = this.timeLeft;
        this.btnText.textContent = '開始';
        this.updateDisplay();
        this.updateProgress();
        this.updateSessionDisplay();
        this.toggleSettingsDisabled(false);
    }
    
    updateDisplay() {
        const minutes = Math.floor(this.timeLeft / 60);
        const seconds = this.timeLeft % 60;
        this.timeDisplay.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        
        // Update session type
        const sessionTypes = {
            'work': '作業時間',
            'shortBreak': '短い休憩',
            'longBreak': '長い休憩'
        };
        this.sessionType.textContent = sessionTypes[this.currentMode];
        
        // Update page title
        document.title = `${this.timeDisplay.textContent} - ${sessionTypes[this.currentMode]} | ポモドーロタイマー`;
    }
    
    updateProgress() {
        const progress = (this.totalTime - this.timeLeft) / this.totalTime;
        const offset = this.circumference - (progress * this.circumference);
        this.progressRing.style.strokeDashoffset = offset;
    }
    
    updateSessionDisplay() {
        this.sessionCount.textContent = this.currentSession;
    }
    
    toggleSettingsDisabled(disabled) {
        [this.workTimeInput, this.shortBreakInput, this.longBreakInput].forEach(input => {
            input.disabled = disabled;
        });
    }
    
    getCompletionMessage() {
        const messages = {
            'work': '作業時間が終了しました！休憩を取りましょう。',
            'shortBreak': '短い休憩が終了しました！作業を再開しましょう。',
            'longBreak': '長い休憩が終了しました！新しいサイクルを始めましょう。'
        };
        return messages[this.currentMode];
    }
    
    showNotification(message) {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = 'notification';
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #1f2937;
            color: white;
            padding: 15px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
            z-index: 1000;
            font-weight: 500;
            max-width: 300px;
            animation: slideIn 0.3s ease;
        `;
        
        // Add animation keyframes
        if (!document.querySelector('#notification-styles')) {
            const style = document.createElement('style');
            style.id = 'notification-styles';
            style.textContent = `
                @keyframes slideIn {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
                @keyframes slideOut {
                    from { transform: translateX(0); opacity: 1; }
                    to { transform: translateX(100%); opacity: 0; }
                }
            `;
            document.head.appendChild(style);
        }
        
        document.body.appendChild(notification);
        
        // Remove notification after 4 seconds
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 4000);
        
        // Browser notification if supported and permitted
        if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('ポモドーロタイマー', {
                body: message,
                icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">🍅</text></svg>'
            });
        }
    }
    
    playNotificationSound() {
        // Create audio context for notification sound
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
            oscillator.frequency.setValueAtTime(600, audioContext.currentTime + 0.1);
            oscillator.frequency.setValueAtTime(800, audioContext.currentTime + 0.2);
            
            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.3);
        } catch (error) {
            console.log('Audio notification not supported');
        }
    }
}

// Initialize timer when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const timer = new PomodoroTimer();
    
    // Request notification permission
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
    }
    
    // Prevent page refresh during active timer
    window.addEventListener('beforeunload', (e) => {
        if (timer.isRunning) {
            e.preventDefault();
            e.returnValue = 'タイマーが実行中です。ページを離れますか？';
        }
    });
    
    // Handle visibility change (tab switching)
    document.addEventListener('visibilitychange', () => {
        if (document.hidden && timer.isRunning) {
            // Timer continues running in background
            console.log('Timer running in background');
        } else if (!document.hidden && timer.isRunning) {
            // Sync display when tab becomes visible again
            timer.updateDisplay();
        }
    });
});

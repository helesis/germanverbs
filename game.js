// Game state
let currentQuestion = 0;
let score = 0;
let totalQuestions = 100;
let timerInterval = null;
let timeRemaining = 20;
let questionStartTime = 0;
let usedVerbs = [];

// DOM elements
const startScreen = document.getElementById('start-screen');
const gameScreen = document.getElementById('game-screen');
const endScreen = document.getElementById('end-screen');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const germanVerb = document.getElementById('german-verb');
const optionButtons = document.querySelectorAll('.option-btn');
const questionNumber = document.getElementById('question-number');
const progressFill = document.getElementById('progress-fill');
const currentScore = document.getElementById('current-score');
const finalScore = document.getElementById('final-score');
const timerValue = document.getElementById('timer-value');
const timerCircle = document.getElementById('timer-circle');
const feedback = document.getElementById('feedback');
const hallOfFameForm = document.getElementById('hall-of-fame-form');
const playerNameInput = document.getElementById('player-name');
const saveScoreBtn = document.getElementById('save-score-btn');
const hallOfFameList = document.getElementById('hall-of-fame-list');

// Initialize
function init() {
    startBtn.addEventListener('click', startGame);
    restartBtn.addEventListener('click', startGame);
    saveScoreBtn.addEventListener('click', saveScore);
    
    // Add click handlers to option buttons
    optionButtons.forEach(btn => {
        btn.addEventListener('click', () => selectOption(parseInt(btn.dataset.option)));
    });
    
    // Allow Enter key to save score
    playerNameInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            saveScore();
        }
    });
    
    loadHallOfFame();
}

// Start game
function startGame() {
    currentQuestion = 0;
    score = 0;
    usedVerbs = [];
    timeRemaining = 20;
    
    startScreen.classList.remove('active');
    endScreen.classList.remove('active');
    gameScreen.classList.add('active');
    
    updateScore();
    showQuestion();
}

// Show question
function showQuestion() {
    if (currentQuestion >= totalQuestions) {
        endGame();
        return;
    }
    
    currentQuestion++;
    questionNumber.textContent = `Soru ${currentQuestion}/${totalQuestions}`;
    progressFill.style.width = `${(currentQuestion / totalQuestions) * 100}%`;
    
    // Get random verb
    let randomVerb;
    do {
        randomVerb = verbs[Math.floor(Math.random() * verbs.length)];
    } while (usedVerbs.includes(randomVerb.german) && usedVerbs.length < verbs.length);
    
    usedVerbs.push(randomVerb.german);
    
    // Display verb
    germanVerb.textContent = randomVerb.german;
    
    // Generate options
    const options = generateOptions(randomVerb);
    
    // Set option buttons
    optionButtons.forEach((btn, index) => {
        btn.textContent = options[index].text;
        btn.dataset.correct = options[index].correct;
        btn.classList.remove('correct', 'wrong');
        btn.disabled = false;
    });
    
    // Reset timer
    timeRemaining = 20;
    questionStartTime = Date.now();
    startTimer();
    
    // Clear feedback
    feedback.textContent = '';
    feedback.className = 'feedback';
}

// Generate options (1 correct + 3 wrong)
function generateOptions(correctVerb) {
    const options = [{ text: correctVerb.turkish, correct: true }];
    
    // Get 3 random wrong answers
    const wrongVerbs = verbs.filter(v => v.turkish !== correctVerb.turkish);
    const shuffled = wrongVerbs.sort(() => 0.5 - Math.random());
    
    for (let i = 0; i < 3 && i < shuffled.length; i++) {
        options.push({ text: shuffled[i].turkish, correct: false });
    }
    
    // Shuffle options
    return options.sort(() => 0.5 - Math.random());
}

// Start timer
function startTimer() {
    if (timerInterval) {
        clearInterval(timerInterval);
    }
    
    const circumference = 2 * Math.PI * 45;
    timerCircle.style.strokeDasharray = circumference;
    timerCircle.classList.add('active');
    
    timerInterval = setInterval(() => {
        timeRemaining -= 0.1;
        
        if (timeRemaining <= 0) {
            timeRemaining = 0;
            clearInterval(timerInterval);
            handleTimeout();
        }
        
        // Update timer display
        timerValue.textContent = Math.ceil(timeRemaining);
        
        // Update circle
        const offset = circumference - (timeRemaining / 20) * circumference;
        timerCircle.style.strokeDashoffset = offset;
    }, 100);
}

// Handle timeout
function handleTimeout() {
    optionButtons.forEach(btn => {
        btn.disabled = true;
        if (btn.dataset.correct === 'true') {
            btn.classList.add('correct');
        }
    });
    
    feedback.textContent = 'Süre doldu!';
    feedback.className = 'feedback wrong';
    
    setTimeout(() => {
        showQuestion();
    }, 2000);
}

// Select option
function selectOption(optionIndex) {
    clearInterval(timerInterval);
    
    const selectedBtn = optionButtons[optionIndex];
    const isCorrect = selectedBtn.dataset.correct === 'true';
    
    // Calculate points: 20 - time taken
    const timeTaken = 20 - timeRemaining;
    const pointsEarned = Math.max(0, Math.floor(20 - timeTaken));
    
    // Disable all buttons
    optionButtons.forEach(btn => {
        btn.disabled = true;
        if (btn.dataset.correct === 'true') {
            btn.classList.add('correct');
        }
        if (btn === selectedBtn && !isCorrect) {
            btn.classList.add('wrong');
        }
    });
    
    // Update score
    if (isCorrect) {
        score += pointsEarned;
        updateScore();
        feedback.textContent = `Doğru! +${pointsEarned} puan`;
        feedback.className = 'feedback correct';
    } else {
        feedback.textContent = `Yanlış! Doğru cevap: ${selectedBtn.parentElement.querySelector('[data-correct="true"]').textContent}`;
        feedback.className = 'feedback wrong';
    }
    
    // Next question after delay
    setTimeout(() => {
        showQuestion();
    }, 2000);
}

// Update score display
function updateScore() {
    currentScore.textContent = score;
}

// End game
function endGame() {
    gameScreen.classList.remove('active');
    endScreen.classList.add('active');
    
    finalScore.textContent = score;
    
    // Check if score qualifies for hall of fame
    const hallOfFame = getHallOfFame();
    const minScore = hallOfFame.length < 10 ? 0 : hallOfFame[hallOfFame.length - 1].score;
    
    if (score > minScore || hallOfFame.length < 10) {
        hallOfFameForm.style.display = 'block';
        playerNameInput.focus();
    } else {
        hallOfFameForm.style.display = 'none';
    }
    
    displayHallOfFame();
}

// Get hall of fame from localStorage
function getHallOfFame() {
    const stored = localStorage.getItem('hallOfFame');
    return stored ? JSON.parse(stored) : [];
}

// Save score to hall of fame
function saveScore() {
    const name = playerNameInput.value.trim() || 'İsimsiz';
    
    if (!name) return;
    
    const hallOfFame = getHallOfFame();
    hallOfFame.push({ name, score });
    
    // Sort by score (descending) and keep top 10
    hallOfFame.sort((a, b) => b.score - a.score);
    const top10 = hallOfFame.slice(0, 10);
    
    localStorage.setItem('hallOfFame', JSON.stringify(top10));
    
    hallOfFameForm.style.display = 'none';
    playerNameInput.value = '';
    displayHallOfFame();
}

// Display hall of fame
function displayHallOfFame() {
    const hallOfFame = getHallOfFame();
    hallOfFameList.innerHTML = '';
    
    if (hallOfFame.length === 0) {
        hallOfFameList.innerHTML = '<li style="text-align: center; color: #999;">Henüz kayıt yok</li>';
        return;
    }
    
    hallOfFame.forEach(entry => {
        const li = document.createElement('li');
        li.innerHTML = `<span class="name">${entry.name}</span><span class="score">${entry.score} puan</span>`;
        hallOfFameList.appendChild(li);
    });
}

// Load hall of fame on init
function loadHallOfFame() {
    displayHallOfFame();
}

// Initialize game when page loads
init();


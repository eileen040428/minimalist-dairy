/**
 * Minimalist Diary & Calendar Application
 * Pure Vanilla JavaScript SPA
 */

// ==========================================
// DOM Element Cache
// ==========================================
const DOM = {
  calendarView: document.getElementById('calendar-view'),
  detailView: document.getElementById('detail-view'),
  calendarGrid: document.getElementById('calendar-grid'),
  yearLabel: document.getElementById('calendar-year-label'),
  monthLabel: document.getElementById('calendar-month-label'),
  prevMonthBtn: document.getElementById('prev-month-btn'),
  nextMonthBtn: document.getElementById('next-month-btn'),
  openSearchBtn: document.getElementById('open-search-btn'),
  addTodayBtn: document.getElementById('add-today-btn'),
  backToCalendarBtn: document.getElementById('back-to-calendar-btn'),
  saveStatus: document.getElementById('save-status'),
  detailDateTitle: document.getElementById('detail-date-title'),
  detailYearSubtitle: document.getElementById('detail-year-subtitle'),
  diaryTextarea: document.getElementById('diary-textarea'),
  sliderHappy: document.getElementById('emotion-happy'),
  sliderSad: document.getElementById('emotion-sad'),
  sliderAngry: document.getElementById('emotion-angry'),
  sliderLove: document.getElementById('emotion-love'),
  valHappy: document.getElementById('val-happy'),
  valSad: document.getElementById('val-sad'),
  valAngry: document.getElementById('val-angry'),
  valLove: document.getElementById('val-love'),
  // 3-line fixed todo inputs are referenced directly in functions
  budgetIncome: document.getElementById('budget-income'),
  budgetExpense: document.getElementById('budget-expense'),
  searchModal: document.getElementById('search-modal'),
  closeSearchBtn: document.getElementById('close-search-btn'),
  searchInput: document.getElementById('search-input'),
  searchResults: document.getElementById('search-results'),
  photoInput: document.getElementById('photo-input'),
  photoCard: document.getElementById('photo-card'),
  photoEmptyState: document.getElementById('photo-empty-state'),
  photoPreviewContainer: document.getElementById('photo-preview-container'),
  photoPreviewImg: document.getElementById('photo-preview-img'),
  photoDeleteBtn: document.getElementById('photo-delete-btn'),
  viewContainer: document.getElementById('detail-view-container'),
  editContainer: document.getElementById('detail-edit-container'),
  editBtn: document.getElementById('detail-edit-btn'),
  saveBtn: document.getElementById('detail-save-btn')
};

// ==========================================
// Application State
// ==========================================
let state = {
  currentView: 'calendar',
  selectedDate: '', // Format: YYYY-MM-DD
  displayYear: 2026,
  displayMonth: 6, // 1-12
  records: {} // keyed by YYYY-MM-DD
};

const STORAGE_KEY = 'MINIMAL_CALENDAR_DIARY_DATA';

// ==========================================
// Formatting Helpers
// ==========================================
function formatNumberWithCommas(value) {
  const num = value.replace(/[^0-9]/g, '');
  if (!num) return '';
  return parseInt(num, 10).toLocaleString('ko-KR');
}

function parseFormattedNumber(value) {
  const num = value.replace(/[^0-9]/g, '');
  return num ? parseInt(num, 10) : 0;
}

function formatCompactNumber(value) {
  if (value >= 10000) {
    const man = value / 10000;
    return Number.isInteger(man) ? `${man}만` : `${man.toFixed(1)}만`;
  }
  if (value >= 1000) {
    const cheon = value / 1000;
    return Number.isInteger(cheon) ? `${cheon}천` : `${cheon.toFixed(1)}천`;
  }
  return value.toString();
}

function updateMonthlySummary() {
  let totalIncome = 0;
  let totalExpense = 0;
  
  const targetYearMonth = `${state.displayYear}-${String(state.displayMonth).padStart(2, '0')}`;
  
  Object.keys(state.records).forEach(dateStr => {
    if (dateStr.startsWith(targetYearMonth)) {
      const record = state.records[dateStr];
      if (record && record.budget) {
        totalIncome += record.budget.income || 0;
        totalExpense += record.budget.expense || 0;
      }
    }
  });
  
  const expenseEl = document.getElementById('monthly-expense');
  const incomeEl = document.getElementById('monthly-income');
  if (expenseEl) expenseEl.textContent = totalExpense.toLocaleString('ko-KR');
  if (incomeEl) incomeEl.textContent = totalIncome.toLocaleString('ko-KR');
}

function compressAndSaveImage(file) {
  const reader = new FileReader();
  reader.readAsDataURL(file);
  reader.onload = function (event) {
    const img = new Image();
    img.src = event.target.result;
    img.onload = function () {
      const canvas = document.createElement('canvas');
      const MAX_WIDTH = 800;
      const MAX_HEIGHT = 800;
      let width = img.width;
      let height = img.height;

      if (width > height) {
        if (width > MAX_WIDTH) {
          height *= MAX_WIDTH / width;
          width = MAX_WIDTH;
        }
      } else {
        if (height > MAX_HEIGHT) {
          width *= MAX_HEIGHT / height;
          height = MAX_HEIGHT;
        }
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);

      const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.7);
      
      if (state.selectedDate) {
        state.records[state.selectedDate].photo = compressedDataUrl;
        
        DOM.photoPreviewImg.src = compressedDataUrl;
        DOM.photoPreviewContainer.style.display = 'flex';
        DOM.photoEmptyState.style.display = 'none';
        
        triggerAutoSave();
      }
    };
  };
}

// ==========================================
// LocalStorage Persistence & Auto-Save
// ==========================================
function loadFromLocalStorage() {
  const data = localStorage.getItem(STORAGE_KEY);
  if (data) {
    try {
      state.records = JSON.parse(data);
    } catch (e) {
      console.error("Failed to parse local storage data:", e);
      state.records = {};
    }
  } else {
    state.records = {};
  }
}

function saveToLocalStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.records));
}

let saveTimeout = null;
function triggerAutoSave() {
  DOM.saveStatus.textContent = '저장 중...';
  DOM.saveStatus.classList.add('saving');
  
  if (saveTimeout) clearTimeout(saveTimeout);
  
  saveTimeout = setTimeout(() => {
    saveToLocalStorage();
    DOM.saveStatus.textContent = '저장 완료';
    DOM.saveStatus.classList.remove('saving');
  }, 400); // 400ms debounce
}

// ==========================================
// Navigation & Views
// ==========================================
function populateDetailViewMode(record) {
  // 1. Diary & Photo
  const diaryText = document.getElementById('view-diary-text');
  const diaryPhoto = document.getElementById('view-diary-photo');
  const photoImg = document.getElementById('view-photo-img');
  const diaryCard = document.getElementById('view-diary-card');

  if (record.diary) {
    diaryText.textContent = record.diary;
    diaryText.classList.remove('view-empty-text');
  } else {
    diaryText.textContent = '(작성된 일기가 없습니다.)';
    diaryText.classList.add('view-empty-text');
  }
  
  if (record.photo) {
    photoImg.src = record.photo;
    diaryPhoto.style.display = 'flex';
    diaryCard.classList.add('has-photo');
  } else {
    photoImg.src = '';
    diaryPhoto.style.display = 'none';
    diaryCard.classList.remove('has-photo');
  }

  // 2. Emotions
  const viewEmotionList = document.getElementById('view-emotion-list');
  viewEmotionList.innerHTML = '';
  const emotions = record.emotions || { happy: 0, sad: 0, angry: 0, love: 0 };
  const emotionNames = { happy: '😁 기쁨', sad: '😭 슬픔', angry: '😡 분노', love: '😍 사랑' };
  let hasAnyEmotion = false;

  Object.keys(emotions).forEach(key => {
    const val = emotions[key];
    if (val > 0) {
      hasAnyEmotion = true;
      const row = document.createElement('div');
      row.className = 'emotion-view-row';
      row.innerHTML = `
        <span class="emotion-view-label">${emotionNames[key]}</span>
        <div class="emotion-view-bar-bg">
          <div class="emotion-view-bar-fill" style="width: ${val * 10}%;"></div>
        </div>
        <span class="emotion-view-val">${val}</span>
      `;
      viewEmotionList.appendChild(row);
    }
  });

  if (!hasAnyEmotion) {
    viewEmotionList.innerHTML = '<div class="view-empty-text">(오늘의 감정 기록이 없습니다.)</div>';
  }

  // 3. To-do List
  const viewTodoList = document.getElementById('view-todo-list');
  viewTodoList.innerHTML = '';
  const todos = record.todos || [];
  const nonEmptyTodos = todos.filter(t => t.text && t.text.trim() !== '');

  if (nonEmptyTodos.length === 0) {
    viewTodoList.innerHTML = '<div class="view-empty-text">(등록된 할 일이 없습니다.)</div>';
  } else {
    nonEmptyTodos.forEach(todo => {
      const li = document.createElement('li');
      li.className = `todo-view-item ${todo.completed ? 'completed' : ''}`;
      li.innerHTML = `
        <span class="todo-view-checkbox-icon">${todo.completed ? '☑' : '☐'}</span>
        <span class="todo-view-text">${todo.text}</span>
      `;
      viewTodoList.appendChild(li);
    });
  }

  // 4. Budget
  const viewBudgetContent = document.getElementById('view-budget-content');
  const budget = record.budget || { income: 0, expense: 0 };

  if (!budget.income && !budget.expense) {
    viewBudgetContent.innerHTML = '<div class="view-empty-text">(작성된 가계부 내역이 없습니다.)</div>';
  } else {
    viewBudgetContent.innerHTML = `
      <div class="budget-view-row">
        <span class="budget-view-label income">수입</span>
        <span class="budget-view-val income">+${(budget.income || 0).toLocaleString()}원</span>
      </div>
      <div class="budget-view-row">
        <span class="budget-view-label expense">지출</span>
        <span class="budget-view-val expense">-${(budget.expense || 0).toLocaleString()}원</span>
      </div>
    `;
  }
}
function navigateToDetail(dateStr) {
  state.selectedDate = dateStr;
  state.currentView = 'detail';
  
  DOM.calendarView.classList.remove('active');
  DOM.detailView.classList.add('active');
  
  // Enter read-only mode by default
  DOM.viewContainer.classList.add('active');
  DOM.editContainer.classList.remove('active');
  
  const parts = dateStr.split('-');
  const year = parts[0];
  const month = parseInt(parts[1], 10);
  const day = parseInt(parts[2], 10);
  
  DOM.detailDateTitle.textContent = `${month}월 ${day}일`;
  DOM.detailYearSubtitle.textContent = `${year}년`;
  
  // Ensure record is initialized
  if (!state.records[dateStr]) {
    state.records[dateStr] = {
      diary: '',
      emotions: { happy: 0, sad: 0, angry: 0, love: 0 },
      todos: [
        { text: '', completed: false },
        { text: '', completed: false },
        { text: '', completed: false }
      ],
      budget: { income: 0, expense: 0 }
    };
  } else {
    const record = state.records[dateStr];
    if (!record.todos || !Array.isArray(record.todos)) {
      record.todos = [
        { text: '', completed: false },
        { text: '', completed: false },
        { text: '', completed: false }
      ];
    } else {
      while (record.todos.length < 3) {
        record.todos.push({ text: '', completed: false });
      }
      if (record.todos.length > 3) {
        record.todos = record.todos.slice(0, 3);
      }
    }
  }
  const record = state.records[dateStr];
  
  // Populate form
  DOM.diaryTextarea.value = record.diary || '';
  
  const emotions = record.emotions || { happy: 0, sad: 0, angry: 0, love: 0 };
  DOM.sliderHappy.value = emotions.happy || 0;
  DOM.valHappy.textContent = emotions.happy || 0;
  
  DOM.sliderSad.value = emotions.sad || 0;
  DOM.valSad.textContent = emotions.sad || 0;
  
  DOM.sliderAngry.value = emotions.angry || 0;
  DOM.valAngry.textContent = emotions.angry || 0;
  
  DOM.sliderLove.value = emotions.love || 0;
  DOM.valLove.textContent = emotions.love || 0;
  
  const budget = record.budget || { income: 0, expense: 0 };
  DOM.budgetIncome.value = budget.income > 0 ? formatNumberWithCommas(budget.income.toString()) : '';
  DOM.budgetExpense.value = budget.expense > 0 ? formatNumberWithCommas(budget.expense.toString()) : '';
  
  // Populate photo
  if (record.photo) {
    DOM.photoPreviewImg.src = record.photo;
    DOM.photoPreviewContainer.style.display = 'flex';
    DOM.photoEmptyState.style.display = 'none';
  } else {
    DOM.photoPreviewImg.src = '';
    DOM.photoPreviewContainer.style.display = 'none';
    DOM.photoEmptyState.style.display = 'flex';
  }
  
  renderTodoList();
  
  // Populate read-only view elements
  populateDetailViewMode(record);
  
  DOM.saveStatus.textContent = '저장 완료';
  DOM.saveStatus.classList.remove('saving');
}

function navigateToCalendar() {
  if (DOM.editContainer.classList.contains('active')) {
    saveToLocalStorage();
  }
  state.currentView = 'calendar';
  DOM.detailView.classList.remove('active');
  DOM.calendarView.classList.add('active');
  renderCalendar();
}

// ==========================================
// Rendering: Calendar
// ==========================================
function renderCalendar() {
  DOM.yearLabel.textContent = `${state.displayYear}년`;
  DOM.monthLabel.textContent = `${state.displayMonth}월`;
  DOM.calendarGrid.innerHTML = '';

  updateMonthlySummary();

  const firstDay = new Date(state.displayYear, state.displayMonth - 1, 1);
  const startDayOfWeek = firstDay.getDay(); 
  const totalDays = new Date(state.displayYear, state.displayMonth, 0).getDate();

  // 1. Padding days before
  for (let i = 0; i < startDayOfWeek; i++) {
    const emptyCell = document.createElement('div');
    emptyCell.className = 'calendar-day empty';
    DOM.calendarGrid.appendChild(emptyCell);
  }

  // 2. Month days
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  for (let day = 1; day <= totalDays; day++) {
    const dayStr = `${state.displayYear}-${String(state.displayMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const dayCell = document.createElement('div');
    dayCell.className = 'calendar-day';
    
    // Check day of week
    const currentCellDate = new Date(state.displayYear, state.displayMonth - 1, day);
    const dayOfWeek = currentCellDate.getDay();
    if (dayOfWeek === 0) dayCell.classList.add('sun');
    if (dayOfWeek === 6) dayCell.classList.add('sat');

    if (dayStr === todayStr) {
      dayCell.classList.add('today');
    }

    // Number
    const numSpan = document.createElement('span');
    numSpan.className = 'day-number';
    numSpan.textContent = day;
    dayCell.appendChild(numSpan);

    // Indicator section
    const indicatorsDiv = document.createElement('div');
    indicatorsDiv.className = 'day-indicators';

    const record = state.records[dayStr];
    if (record) {
      if (record.photo) {
        dayCell.style.backgroundImage = `linear-gradient(rgba(255, 255, 255, 0.75), rgba(255, 255, 255, 0.75)), url(${record.photo})`;
        dayCell.style.backgroundSize = 'cover';
        dayCell.style.backgroundPosition = 'center';
        dayCell.classList.add('has-photo');
      }
      // Emojis summary
      const activeEmojis = [];
      const emotions = record.emotions || {};
      if (emotions.happy >= 5) activeEmojis.push('😁');
      if (emotions.sad >= 5) activeEmojis.push('😭');
      if (emotions.angry >= 5) activeEmojis.push('😡');
      if (emotions.love >= 5) activeEmojis.push('😍');

      if (activeEmojis.length > 0) {
        const emojiRow = document.createElement('div');
        emojiRow.className = 'day-emojis';
        activeEmojis.forEach(emoji => {
          const emojiSpan = document.createElement('span');
          emojiSpan.className = 'day-emoji-badge';
          emojiSpan.textContent = emoji;
          emojiRow.appendChild(emojiSpan);
        });
        indicatorsDiv.appendChild(emojiRow);
      }

      // To-do count
      if (record.todos && record.todos.length > 0) {
        const nonEmptyTodos = record.todos.filter(t => t.text && t.text.trim() !== '');
        const totalTodos = nonEmptyTodos.length;
        if (totalTodos > 0) {
          const completedTodos = nonEmptyTodos.filter(t => t.completed).length;
          const todoBadge = document.createElement('span');
          todoBadge.className = 'day-todo-badge';
          todoBadge.textContent = `${completedTodos}/${totalTodos}`;
          indicatorsDiv.appendChild(todoBadge);
        }
      }

      // Diary dot
      if (record.diary && record.diary.trim().length > 0) {
        const dot = document.createElement('div');
        dot.className = 'day-content-dot';
        indicatorsDiv.appendChild(dot);
      }

      // Budget
      const budget = record.budget || {};
      if (budget.income > 0 || budget.expense > 0) {
        if (budget.income > 0) {
          const incBadge = document.createElement('div');
          incBadge.className = 'day-budget-badge day-budget-income';
          incBadge.textContent = `+${formatCompactNumber(budget.income)}`;
          indicatorsDiv.appendChild(incBadge);
        }
        if (budget.expense > 0) {
          const expBadge = document.createElement('div');
          expBadge.className = 'day-budget-badge day-budget-expense';
          expBadge.textContent = `-${formatCompactNumber(budget.expense)}`;
          indicatorsDiv.appendChild(expBadge);
        }
      }
    }

    dayCell.appendChild(indicatorsDiv);

    // Event listener
    dayCell.addEventListener('click', () => {
      navigateToDetail(dayStr);
    });

    DOM.calendarGrid.appendChild(dayCell);
  }

  // 3. Padding days after
  const totalCells = startDayOfWeek + totalDays;
  const remaining = totalCells % 7;
  if (remaining > 0) {
    const nextPadding = 7 - remaining;
    for (let i = 0; i < nextPadding; i++) {
      const emptyCell = document.createElement('div');
      emptyCell.className = 'calendar-day empty';
      DOM.calendarGrid.appendChild(emptyCell);
    }
  }
}

// ==========================================
// Rendering: To-do List
// ==========================================
function renderTodoList() {
  const record = state.records[state.selectedDate];
  if (!record || !record.todos) return;
  
  for (let i = 0; i < 3; i++) {
    const todo = record.todos[i];
    const checkbox = document.getElementById(`todo-check-${i}`);
    const input = document.getElementById(`todo-text-${i}`);
    
    if (checkbox && input) {
      checkbox.checked = todo.completed;
      input.value = todo.text || '';
      
      if (todo.completed) {
        input.classList.add('completed');
      } else {
        input.classList.remove('completed');
      }
    }
  }
}

// ==========================================
// Setup Event Listeners
// ==========================================
function setupEventListeners() {
  // Calendar month buttons
  DOM.prevMonthBtn.addEventListener('click', () => {
    state.displayMonth--;
    if (state.displayMonth < 1) {
      state.displayMonth = 12;
      state.displayYear--;
    }
    renderCalendar();
  });

  DOM.nextMonthBtn.addEventListener('click', () => {
    state.displayMonth++;
    if (state.displayMonth > 12) {
      state.displayMonth = 1;
      state.displayYear++;
    }
    renderCalendar();
  });

  // Navigate back to calendar
  DOM.backToCalendarBtn.addEventListener('click', navigateToCalendar);

  // Toggle between view and edit mode
  DOM.editBtn.addEventListener('click', () => {
    DOM.viewContainer.classList.remove('active');
    DOM.editContainer.classList.add('active');
  });

  DOM.saveBtn.addEventListener('click', () => {
    if (state.selectedDate && state.records[state.selectedDate]) {
      saveToLocalStorage();
      populateDetailViewMode(state.records[state.selectedDate]);
      
      DOM.viewContainer.classList.add('active');
      DOM.editContainer.classList.remove('active');
      
      DOM.saveStatus.textContent = '저장 완료';
      DOM.saveStatus.classList.remove('saving');
    }
  });

  // Today plus button
  DOM.addTodayBtn.addEventListener('click', () => {
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    navigateToDetail(todayStr);
  });

  // Diary auto-save
  DOM.diaryTextarea.addEventListener('input', () => {
    if (state.selectedDate) {
      state.records[state.selectedDate].diary = DOM.diaryTextarea.value;
      triggerAutoSave();
    }
  });

  // Sliders setup
  function setupSlider(sliderEl, valEl, emotionKey) {
    sliderEl.addEventListener('input', () => {
      const val = parseInt(sliderEl.value, 10);
      valEl.textContent = val;
      if (state.selectedDate) {
        if (!state.records[state.selectedDate].emotions) {
          state.records[state.selectedDate].emotions = {};
        }
        state.records[state.selectedDate].emotions[emotionKey] = val;
        triggerAutoSave();
      }
    });
  }

  setupSlider(DOM.sliderHappy, DOM.valHappy, 'happy');
  setupSlider(DOM.sliderSad, DOM.valSad, 'sad');
  setupSlider(DOM.sliderAngry, DOM.valAngry, 'angry');
  setupSlider(DOM.sliderLove, DOM.valLove, 'love');

  // 3-line fixed todo list listeners
  for (let i = 0; i < 3; i++) {
    const checkbox = document.getElementById(`todo-check-${i}`);
    const input = document.getElementById(`todo-text-${i}`);
    
    if (checkbox && input) {
      checkbox.addEventListener('change', () => {
        if (state.selectedDate) {
          state.records[state.selectedDate].todos[i].completed = checkbox.checked;
          if (checkbox.checked) {
            input.classList.add('completed');
          } else {
            input.classList.remove('completed');
          }
          triggerAutoSave();
        }
      });
      
      input.addEventListener('input', () => {
        if (state.selectedDate) {
          state.records[state.selectedDate].todos[i].text = input.value;
          triggerAutoSave();
        }
      });
    }
  }

  // Budget setup
  function setupBudgetInput(inputEl, budgetKey) {
    inputEl.addEventListener('input', () => {
      const cursorPosition = inputEl.selectionStart;
      const originalLength = inputEl.value.length;
      
      const formatted = formatNumberWithCommas(inputEl.value);
      inputEl.value = formatted;
      
      const newLength = formatted.length;
      const diff = newLength - originalLength;
      inputEl.setSelectionRange(cursorPosition + diff, cursorPosition + diff);

      if (state.selectedDate) {
        const amount = parseFormattedNumber(formatted);
        if (!state.records[state.selectedDate].budget) {
          state.records[state.selectedDate].budget = { income: 0, expense: 0 };
        }
        state.records[state.selectedDate].budget[budgetKey] = amount;
        triggerAutoSave();
      }
    });
  }

  setupBudgetInput(DOM.budgetIncome, 'income');
  setupBudgetInput(DOM.budgetExpense, 'expense');

  // Search setup
  DOM.openSearchBtn.addEventListener('click', () => {
    DOM.searchModal.classList.add('active');
    DOM.searchInput.focus();
    performSearch('');
  });

  DOM.closeSearchBtn.addEventListener('click', () => {
    DOM.searchModal.classList.remove('active');
    DOM.searchInput.value = '';
  });

  DOM.searchInput.addEventListener('input', () => {
    performSearch(DOM.searchInput.value.trim());
  });

  // Photo upload setup
  if (DOM.photoCard && DOM.photoInput) {
    DOM.photoCard.addEventListener('click', (e) => {
      if (e.target.closest('#photo-delete-btn')) return;
      DOM.photoInput.click();
    });

    DOM.photoCard.addEventListener('dragover', (e) => {
      e.preventDefault();
      DOM.photoCard.style.borderColor = 'var(--border-focus)';
      DOM.photoCard.style.backgroundColor = 'var(--accent-gray)';
    });

    DOM.photoCard.addEventListener('dragleave', () => {
      DOM.photoCard.style.borderColor = 'var(--border-color)';
      DOM.photoCard.style.backgroundColor = 'var(--bg-secondary)';
    });

    DOM.photoCard.addEventListener('drop', (e) => {
      e.preventDefault();
      DOM.photoCard.style.borderColor = 'var(--border-color)';
      DOM.photoCard.style.backgroundColor = 'var(--bg-secondary)';
      
      const files = e.dataTransfer.files;
      if (files.length > 0 && files[0].type.startsWith('image/')) {
        compressAndSaveImage(files[0]);
      }
    });

    DOM.photoInput.addEventListener('change', (e) => {
      const files = e.target.files;
      if (files.length > 0) {
        compressAndSaveImage(files[0]);
        DOM.photoInput.value = '';
      }
    });
  }

  if (DOM.photoDeleteBtn) {
    DOM.photoDeleteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (state.selectedDate && state.records[state.selectedDate]) {
        state.records[state.selectedDate].photo = null;
        DOM.photoPreviewImg.src = '';
        DOM.photoPreviewContainer.style.display = 'none';
        DOM.photoEmptyState.style.display = 'flex';
        triggerAutoSave();
      }
    });
  }
}

// ==========================================
// Search Implementation
// ==========================================
function performSearch(query) {
  DOM.searchResults.innerHTML = '';
  
  if (!query) {
    DOM.searchResults.innerHTML = '<div class="search-empty">검색어를 입력해보세요.</div>';
    return;
  }
  
  const results = [];
  
  Object.keys(state.records).forEach(dateStr => {
    const record = state.records[dateStr];
    let match = false;
    
    // Check diary text
    if (record.diary && record.diary.toLowerCase().includes(query.toLowerCase())) {
      match = true;
    }
    
    // Check todo texts
    if (record.todos && record.todos.some(t => t.text.toLowerCase().includes(query.toLowerCase()))) {
      match = true;
    }
    
    if (match) {
      results.push({ dateStr, record });
    }
  });
  
  results.sort((a, b) => b.dateStr.localeCompare(a.dateStr));
  
  if (results.length === 0) {
    DOM.searchResults.innerHTML = '<div class="search-empty">일치하는 기록이 없습니다.</div>';
    return;
  }
  
  results.forEach(res => {
    const parts = res.dateStr.split('-');
    const year = parts[0];
    const month = parseInt(parts[1], 10);
    const day = parseInt(parts[2], 10);
    
    const item = document.createElement('div');
    item.className = 'search-item';
    
    const activeEmojis = [];
    const emotions = res.record.emotions || {};
    if (emotions.happy >= 5) activeEmojis.push('😁');
    if (emotions.sad >= 5) activeEmojis.push('😭');
    if (emotions.angry >= 5) activeEmojis.push('😡');
    if (emotions.love >= 5) activeEmojis.push('😍');
    const emotionStr = activeEmojis.join(' ');
    
    const snippet = res.record.diary || '(일기 내용 없음)';
    
    const budget = res.record.budget || {};
    let budgetHtml = '';
    if (budget.income > 0 || budget.expense > 0) {
      budgetHtml = `<div class="search-item-budget">`;
      if (budget.income > 0) {
        budgetHtml += `<span class="day-budget-income">+${budget.income.toLocaleString()}원</span>`;
      }
      if (budget.expense > 0) {
        budgetHtml += `<span class="day-budget-expense">-${budget.expense.toLocaleString()}원</span>`;
      }
      budgetHtml += `</div>`;
    }
    
    item.innerHTML = `
      <div class="search-item-header">
        <span class="search-item-date">${year}년 ${month}월 ${day}일</span>
        <span class="search-item-emojis">${emotionStr}</span>
      </div>
      <div class="search-item-diary">${snippet}</div>
      <div class="search-item-footer">
        ${budgetHtml}
        <span>자세히 보기 &rarr;</span>
      </div>
    `;
    
    item.addEventListener('click', () => {
      DOM.searchModal.classList.remove('active');
      DOM.searchInput.value = '';
      navigateToDetail(res.dateStr);
    });
    
    DOM.searchResults.appendChild(item);
  });
}

// ==========================================
// Initialization
// ==========================================
function init() {
  loadFromLocalStorage();
  setupEventListeners();
  
  // Set display date to today on start
  const today = new Date();
  state.displayYear = today.getFullYear();
  state.displayMonth = today.getMonth() + 1;
  
  renderCalendar();
}

window.addEventListener('DOMContentLoaded', init);

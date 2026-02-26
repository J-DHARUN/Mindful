// ===========================================================
// MINDFUL JOURNALING APP - COMPLETE BACKEND SYSTEM
// Google Apps Script Implementation
// ===========================================================

// ============================================
// CONFIGURATION
// ============================================

const CONFIG = {
  SPREADSHEET_ID: 'YOUR_SPREADSHEET_ID_HERE', // Replace with actual ID
  LOCAL_AI_SERVER_URL: 'http://localhost:8080/ai',
  CACHE_TTL_DAYS: 7,
  MAX_ENTRY_LENGTH: 100000,
  WORDS_PER_MINUTE_READ: 200,
  STREAK_GOAL_DAYS: 7,
  TIMEZONE: 'America/New_York',
  ALLOWED_ORIGINS: [
    'https://your-mindful-app-domain.com',
    'http://localhost:3000',
    'http://localhost:5173'
  ]
};

// ============================================
// SHEET REFERENCES
// ============================================

function getSheets() {
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  return {
    users: ss.getSheetByName('USERS'),
    entries: ss.getSheetByName('JOURNAL_ENTRIES'),
    goals: ss.getSheetByName('GOALS'),
    moodTracking: ss.getSheetByName('MOOD_TRACKING'),
    aiCache: ss.getSheetByName('AI_ANALYSIS_CACHE'),
    insightsPatterns: ss.getSheetByName('INSIGHTS_PATTERNS'),
    dailyPrompts: ss.getSheetByName('DAILY_PROMPTS'),
    userPromptsLog: ss.getSheetByName('USER_PROMPTS_LOG'),
    streakHistory: ss.getSheetByName('STREAK_HISTORY'),
    settings: ss.getSheetByName('SETTINGS'),
    analyticsSummary: ss.getSheetByName('ANALYTICS_SUMMARY')
  };
}

// ============================================
// WEB APP ENTRY POINTS
// ============================================

function doGet(e) {
  return handleRequest(e, 'GET');
}

function doPost(e) {
  return handleRequest(e, 'POST');
}

function handleRequest(e, method) {
  try {
    // Set CORS headers
    const output = ContentService.createTextOutput();
    output.setMimeType(ContentService.MimeType.JSON);
    
    // Parse request parameters
    const params = method === 'GET' ? e.parameter : JSON.parse(e.postData.contents);
    const action = params.action;
    const userId = params.userId || getUserIdFromSession(params);
    
    // Route to appropriate handler
    let response;
    
    switch(action) {
      // ========== USER MANAGEMENT ==========
      case 'register':
        response = registerUser(params);
        break;
      case 'login':
        response = loginUser(params);
        break;
      case 'updateProfile':
        response = updateUserProfile(params, userId);
        break;
      case 'getUserProfile':
        response = getUserProfile(userId);
        break;
        
      // ========== JOURNAL ENTRIES ==========
      case 'createEntry':
        response = createJournalEntry(params, userId);
        break;
      case 'getEntries':
        response = getJournalEntries(params, userId);
        break;
      case 'getEntry':
        response = getJournalEntry(params.entryId, userId);
        break;
      case 'updateEntry':
        response = updateJournalEntry(params, userId);
        break;
      case 'deleteEntry':
        response = deleteJournalEntry(params.entryId, userId);
        break;
      case 'toggleFavorite':
        response = toggleEntryFavorite(params.entryId, userId);
        break;
      case 'archiveEntry':
        response = archiveEntry(params.entryId, userId);
        break;
        
      // ========== AI PROCESSING ==========
      case 'processAI':
        response = processAIAnalysis(params, userId);
        break;
      case 'checkAIStatus':
        response = checkAIServerStatus();
        break;
      case 'regenerateAI':
        response = regenerateAIAnalysis(params.entryId, params.feature, userId);
        break;
        
      // ========== GOALS ==========
      case 'createGoal':
        response = createGoal(params, userId);
        break;
      case 'getGoals':
        response = getGoals(userId, params.status);
        break;
      case 'updateGoal':
        response = updateGoal(params, userId);
        break;
      case 'completeGoalInstance':
        response = completeGoalInstance(params.goalId, userId);
        break;
      case 'deleteGoal':
        response = deleteGoal(params.goalId, userId);
        break;
        
      // ========== MOOD TRACKING ==========
      case 'logMood':
        response = logMoodData(params, userId);
        break;
      case 'getMoodHistory':
        response = getMoodHistory(params, userId);
        break;
        
      // ========== INSIGHTS & ANALYTICS ==========
      case 'getDashboardStats':
        response = getDashboardStatistics(userId);
        break;
      case 'getInsights':
        response = getPersonalInsights(params, userId);
        break;
      case 'getMoodTrends':
        response = getMoodTrends(params, userId);
        break;
      case 'getWritingStats':
        response = getWritingStatistics(params, userId);
        break;
        
      // ========== DAILY PROMPTS ==========
      case 'getDailyPrompt':
        response = getDailyPrompt(userId);
        break;
      case 'answerPrompt':
        response = answerDailyPrompt(params, userId);
        break;
        
      // ========== STREAKS ==========
      case 'getStreakStatus':
        response = getStreakStatus(userId);
        break;
      case 'getStreakHistory':
        response = getStreakHistory(userId);
        break;
        
      // ========== SETTINGS ==========
      case 'saveSetting':
        response = saveUserSetting(params, userId);
        break;
      case 'getSettings':
        response = getUserSettings(userId);
        break;
      case 'bulkUpdateSettings':
        response = bulkUpdateSettings(params.settings, userId);
        break;
        
      // ========== EXPORT / IMPORT ==========
      case 'exportData':
        response = exportUserData(params, userId);
        break;
      case 'importData':
        response = importUserData(params, userId);
        break;
        
      // ========== SEARCH ==========
      case 'searchEntries':
        response = searchJournalEntries(params, userId);
        break;
        
      default:
        response = { success: false, error: 'Unknown action: ' + action };
    }
    
    output.setContent(JSON.stringify(response));
    return output;
    
  } catch (error) {
    Logger.log('Error in handleRequest: ' + error.toString() + '\nStack: ' + error.stack);
    const output = ContentService.createTextOutput();
    output.setMimeType(ContentService.MimeType.JSON);
    output.setContent(JSON.stringify({
      success: false,
      error: error.toString(),
      stack: error.stack
    }));
    return output;
  }
}

// ============================================
// USER MANAGEMENT FUNCTIONS
// ============================================

function registerUser(params) {
  try {
    const sheets = getSheets();
    const usersSheet = sheets.users;
    
    // Validate required fields
    if (!params.email || !params.password || !params.firstName) {
      return { success: false, error: 'Missing required fields' };
    }
    
    // Check if email already exists
    const data = usersSheet.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      if (data[i][3] === params.email) { // Column D: email
        return { success: false, error: 'Email already registered' };
      }
    }
    
    // Generate user ID
    const userId = 'user_' + Date.now() + '_' + generateRandomString(6);
    
    // Hash password (simplified - use proper bcrypt in production)
    const passwordHash = Utilities.base64Encode(Utilities.computeDigest(
      Utilities.DigestAlgorithm.SHA_256, 
      params.password + userId
    ));
    
    // Create new user row
    const newRow = [
      userId,
      params.firstName,
      params.lastName || '',
      params.email,
      params.bio || '',
      params.profilePic || '',
      'Free Plan',
      passwordHash,
      new Date().toISOString(),
      new Date().toISOString(),
      'dark',
      '#d4a574',
      CONFIG.TIMEZONE,
      JSON.stringify({ daily_prompt: true, streak_alerts: true }),
      JSON.stringify({ profile_public: false }),
      true
    ];
    
    usersSheet.appendRow(newRow);
    
    // Initialize default settings
    initializeUserSettings(userId);
    
    return {
      success: true,
      data: {
        userId: userId,
        firstName: params.firstName,
        email: params.email,
        token: generateSessionToken(userId)
      }
    };
    
  } catch (error) {
    Logger.log('Error in registerUser: ' + error.toString());
    return { success: false, error: error.toString() };
  }
}

function loginUser(params) {
  try {
    const sheets = getSheets();
    const usersSheet = sheets.users;
    const data = usersSheet.getDataRange().getValues();
    
    // Find user by email
    for (let i = 1; i < data.length; i++) {
      if (data[i][3] === params.email) { // Column D: email
        const userId = data[i][0];
        const storedHash = data[i][7];
        
        // Verify password
        const inputHash = Utilities.base64Encode(Utilities.computeDigest(
          Utilities.DigestAlgorithm.SHA_256, 
          params.password + userId
        ));
        
        if (storedHash === inputHash) {
          // Update last login
          usersSheet.getRange(i + 1, 10).setValue(new Date().toISOString());
          
          return {
            success: true,
            data: {
              userId: userId,
              firstName: data[i][1],
              lastName: data[i][2],
              email: data[i][3],
              profilePic: data[i][5],
              planType: data[i][6],
              theme: data[i][10],
              accentColor: data[i][11],
              token: generateSessionToken(userId)
            }
          };
        } else {
          return { success: false, error: 'Invalid password' };
        }
      }
    }
    
    return { success: false, error: 'Email not found' };
    
  } catch (error) {
    Logger.log('Error in loginUser: ' + error.toString());
    return { success: false, error: error.toString() };
  }
}

function getUserProfile(userId) {
  try {
    const sheets = getSheets();
    const usersSheet = sheets.users;
    const data = usersSheet.getDataRange().getValues();
    
    for (let i = 1; i < data.length; i++) {
      if (data[i][0] === userId) {
        return {
          success: true,
          data: {
            userId: data[i][0],
            firstName: data[i][1],
            lastName: data[i][2],
            email: data[i][3],
            bio: data[i][4],
            profilePic: data[i][5],
            planType: data[i][6],
            theme: data[i][10],
            accentColor: data[i][11],
            timezone: data[i][12],
            notificationSettings: JSON.parse(data[i][13] || '{}'),
            privacySettings: JSON.parse(data[i][14] || '{}'),
            createdAt: data[i][8],
            lastLogin: data[i][9]
          }
        };
      }
    }
    
    return { success: false, error: 'User not found' };
    
  } catch (error) {
    Logger.log('Error in getUserProfile: ' + error.toString());
    return { success: false, error: error.toString() };
  }
}

// ============================================
// JOURNAL ENTRY FUNCTIONS
// ============================================

function createJournalEntry(params, userId) {
  try {
    const sheets = getSheets();
    const entriesSheet = sheets.entries;
    
    // Validate content
    if (!params.content || params.content.length > CONFIG.MAX_ENTRY_LENGTH) {
      return { success: false, error: 'Invalid entry content' };
    }
    
    // Generate entry ID
    const timestamp = Date.now();
    const entryId = 'entry_' + timestamp;
    
    // Calculate metrics
    const wordCount = params.content.trim().split(/\s+/).length;
    const readTime = Math.ceil(wordCount / CONFIG.WORDS_PER_MINUTE_READ);
    
    // Create entry row
    const newRow = [
      entryId,
      userId,
      new Date().toISOString().split('T')[0],
      timestamp,
      params.title || generateEntryTitle(params.content),
      params.content,
      wordCount,
      readTime,
      params.category || 'Uncategorized',
      params.tags || '',
      params.moodPrimary || '',
      params.moodSecondary || '',
      false, // is_favorite
      false, // is_archived
      'private',
      params.location || '',
      params.weather || '',
      false, // ai_processed
      '', // ai_summary
      JSON.stringify({}), // sentiment_scores
      '', // key_phrases
      '', // reflection_prompts
      0, // writing_quality_score
      JSON.stringify([]), // media_attachments
      '', // audio_note_url
      new Date().toISOString(),
      new Date().toISOString()
    ];
    
    entriesSheet.appendRow(newRow);
    
    // Update streak
    updateUserStreak(userId, 'daily_entry');
    
    // Update daily analytics
    updateDailyAnalytics(userId, wordCount, params.category);
    
    // If AI features requested, process them
    if (params.processAI) {
      processAIAnalysis({
        entryId: entryId,
        content: params.content,
        features: params.aiFeatures || ['summarize', 'mood', 'sentiment', 'tags']
      }, userId);
    }
    
    return {
      success: true,
      data: {
        entryId: entryId,
        timestamp: timestamp,
        wordCount: wordCount,
        readTime: readTime
      }
    };
    
  } catch (error) {
    Logger.log('Error in createJournalEntry: ' + error.toString());
    return { success: false, error: error.toString() };
  }
}

function getJournalEntries(params, userId) {
  try {
    const sheets = getSheets();
    const entriesSheet = sheets.entries;
    const data = entriesSheet.getDataRange().getValues();
    
    const entries = [];
    
    // Filter entries for user
    for (let i = 1; i < data.length; i++) {
      if (data[i][1] === userId && !data[i][13]) { // user_id match and not archived
        entries.push({
          entryId: data[i][0],
          date: data[i][2],
          timestamp: data[i][3],
          title: data[i][4],
          content: data[i][5],
          wordCount: data[i][6],
          readTime: data[i][7],
          category: data[i][8],
          tags: data[i][9],
          moodPrimary: data[i][10],
          moodSecondary: data[i][11],
          isFavorite: data[i][12],
          aiSummary: data[i][18],
          sentimentScores: JSON.parse(data[i][19] || '{}'),
          createdAt: data[i][24]
        });
      }
    }
    
    // Apply filters
    let filteredEntries = entries;
    
    if (params.startDate) {
      filteredEntries = filteredEntries.filter(e => e.date >= params.startDate);
    }
    
    if (params.endDate) {
      filteredEntries = filteredEntries.filter(e => e.date <= params.endDate);
    }
    
    if (params.category) {
      filteredEntries = filteredEntries.filter(e => e.category === params.category);
    }
    
    if (params.tags) {
      const searchTags = params.tags.split(',');
      filteredEntries = filteredEntries.filter(e =>
        searchTags.some(tag => e.tags.toLowerCase().includes(tag.toLowerCase()))
      );
    }
    
    if (params.favoritesOnly) {
      filteredEntries = filteredEntries.filter(e => e.isFavorite);
    }
    
    // Sort by timestamp (newest first)
    filteredEntries.sort((a, b) => b.timestamp - a.timestamp);
    
    // Limit results
    if (params.limit) {
      filteredEntries = filteredEntries.slice(0, parseInt(params.limit));
    }
    
    return {
      success: true,
      data: filteredEntries,
      count: filteredEntries.length
    };
    
  } catch (error) {
    Logger.log('Error in getJournalEntries: ' + error.toString());
    return { success: false, error: error.toString() };
  }
}

// ============================================
// AI PROCESSING FUNCTIONS
// ============================================

function processAIAnalysis(params, userId) {
  try {
    const feature = params.feature;
    const content = params.content || params.entryContent;
    const entryId = params.entryId;
    
    if (!content) {
      return { success: false, error: 'No content provided' };
    }
    
    // Check cache first
    const cachedResponse = checkAICache(userId, content, feature);
    if (cachedResponse) {
      // Update entry with cached AI data if entryId provided
      if (entryId) {
        updateEntryWithAI(entryId, feature, cachedResponse);
      }
      
      return {
        success: true,
        data: cachedResponse,
        source: 'cache'
      };
    }
    
    // Call local AI server
    const aiResponse = callLocalAIServer(feature, content, params);
    
    if (aiResponse.success) {
      // Cache the response
      cacheAIResponse(userId, content, feature, aiResponse.data, entryId);
      
      // Update entry if entryId provided
      if (entryId) {
        updateEntryWithAI(entryId, feature, aiResponse.data);
      }
      
      return {
        success: true,
        data: aiResponse.data,
        source: 'ai_model'
      };
    } else {
      return aiResponse;
    }
    
  } catch (error) {
    Logger.log('Error in processAIAnalysis: ' + error.toString());
    return { 
      success: false, 
      error: error.toString(),
      message: 'AI processing failed. Ensure local AI server is running.'
    };
  }
}

function callLocalAIServer(feature, content, params) {
  try {
    // Map feature to endpoint
    const endpointMap = {
      'summarize': '/summarize',
      'mood': '/detect-mood',
      'sentiment': '/analyze-sentiment',
      'prompts': '/generate-prompts',
      'tags': '/suggest-tags',
      'highlights': '/extract-highlights',
      'improve': '/writing-suggestions',
      'goals': '/analyze-goals',
      'trends': '/analyze-trends'
    };
    
    const endpoint = CONFIG.LOCAL_AI_SERVER_URL + endpointMap[feature];
    
    // Prepare payload
    const payload = {
      content: content,
      temperature: params.temperature || 0.7,
      max_tokens: params.maxTokens || 500,
      top_p: params.topP || 0.9
    };
    
    // Add feature-specific params
    if (feature === 'goals' && params.goals) {
      payload.goals = params.goals;
    }
    if (feature === 'trends' && params.entries) {
      payload.entries = params.entries;
    }
    
    // Make HTTP request
    const options = {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    };
    
    const response = UrlFetchApp.fetch(endpoint, options);
    const responseCode = response.getResponseCode();
    
    if (responseCode === 200) {
      const result = JSON.parse(response.getContentText());
      return {
        success: true,
        data: result
      };
    } else {
      return {
        success: false,
        error: 'AI server error: ' + responseCode,
        message: 'Local AI server not responding properly'
      };
    }
    
  } catch (error) {
    Logger.log('Error calling AI server: ' + error.toString());
    return {
      success: false,
      error: error.toString(),
      message: 'Cannot connect to local AI server at ' + CONFIG.LOCAL_AI_SERVER_URL
    };
  }
}

function checkAICache(userId, content, feature) {
  try {
    const sheets = getSheets();
    const cacheSheet = sheets.aiCache;
    const data = cacheSheet.getDataRange().getValues();
    
    const contentHash = generateContentHash(content);
    
    for (let i = 1; i < data.length; i++) {
      if (data[i][1] === userId && 
          data[i][3] === contentHash && 
          data[i][5] === feature) {
        
        // Check if cache expired
        const expiresAt = new Date(data[i][10]);
        if (new Date() < expiresAt) {
          // Cache hit - increment hit count
          const rowIndex = i + 1;
          const currentHits = data[i][11] || 0;
          cacheSheet.getRange(rowIndex, 12).setValue(currentHits + 1);
          cacheSheet.getRange(rowIndex, 13).setValue(new Date().toISOString());
          
          return JSON.parse(data[i][4]); // Return analysis
        }
      }
    }
    
    return null;
    
  } catch (error) {
    Logger.log('Error checking AI cache: ' + error.toString());
    return null;
  }
}

// ============================================
// DASHBOARD & ANALYTICS FUNCTIONS
// ============================================

function getDashboardStatistics(userId) {
  try {
    const sheets = getSheets();
    
    // Get total entries
    const entriesSheet = sheets.entries;
    const entriesData = entriesSheet.getDataRange().getValues();
    let totalEntries = 0;
    let thisWeekEntries = 0;
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    
    for (let i = 1; i < entriesData.length; i++) {
      if (entriesData[i][1] === userId) {
        totalEntries++;
        const entryDate = new Date(entriesData[i][2]);
        if (entryDate >= oneWeekAgo) {
          thisWeekEntries++;
        }
      }
    }
    
    // Get current streak
    const streakStatus = getStreakStatus(userId);
    const currentStreak = streakStatus.data.current;
    const bestStreak = streakStatus.data.best;
    
    // Get dominant mood (last 7 days)
    const moodData = getMoodHistory({ days: 7 }, userId);
    const dominantMood = calculateDominantMood(moodData.data);
    
    return {
      success: true,
      data: {
        totalEntries: totalEntries,
        thisWeekChange: thisWeekEntries,
        currentStreak: currentStreak,
        bestStreak: bestStreak,
        dominantMood: dominantMood,
        lastEntry: getLastEntryDate(userId)
      }
    };
    
  } catch (error) {
    Logger.log('Error in getDashboardStatistics: ' + error.toString());
    return { success: false, error: error.toString() };
  }
}

// ============================================
// GOAL MANAGEMENT FUNCTIONS
// ============================================

function createGoal(params, userId) {
  try {
    const sheets = getSheets();
    const goalsSheet = sheets.goals;
    
    const goalId = 'goal_' + Date.now();
    
    const newRow = [
      goalId,
      userId,
      params.title,
      params.description || '',
      params.category || 'Personal',
      params.priority || 'medium',
      'in_progress',
      params.targetValue || 0,
      params.currentValue || 0,
      params.unit || '',
      0, // progress_pct
      params.startDate || new Date().toISOString().split('T')[0],
      params.targetDate || '',
      params.frequency || 'one-time',
      0, // streak_days
      0, // best_streak
      '',  // last_completed
      '',  // completion_dates
      params.reminderEnabled || false,
      params.reminderTime || '',
      '',  // ai_suggestions
      '',  // related_entries
      params.icon || 'track_changes',
      params.color || '#d4a574',
      new Date().toISOString(),
      new Date().toISOString(),
      null // completed_at
    ];
    
    goalsSheet.appendRow(newRow);
    
    return {
      success: true,
      data: { goalId: goalId }
    };
    
  } catch (error) {
    Logger.log('Error in createGoal: ' + error.toString());
    return { success: false, error: error.toString() };
  }
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

function generateRandomString(length) {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function generateSessionToken(userId) {
  const timestamp = Date.now();
  const random = generateRandomString(16);
  return Utilities.base64Encode(userId + ':' + timestamp + ':' + random);
}

function getUserIdFromSession(params) {
  if (params.token) {
    try {
      const decoded = Utilities.newBlob(Utilities.base64Decode(params.token)).getDataAsString();
      return decoded.split(':')[0];
    } catch (e) {
      return null;
    }
  }
  return params.userId || null;
}

function generateContentHash(content) {
  const digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.MD5,
    content,
    Utilities.Charset.UTF_8
  );
  return digest.map(function(byte) {
    return ('0' + (byte & 0xFF).toString(16)).slice(-2);
  }).join('');
}

function generateEntryTitle(content) {
  const firstSentence = content.split(/[.!?]/)[0];
  return firstSentence.substring(0, 50).trim() + '...';
}

function updateUserStreak(userId, streakType) {
  // Implementation for streak tracking
  // Update STREAK_HISTORY sheet
}

function updateDailyAnalytics(userId, wordCount, category) {
  // Implementation for daily analytics updates
  // Update ANALYTICS_SUMMARY sheet
}

function initializeUserSettings(userId) {
  const sheets = getSheets();
  const settingsSheet = sheets.settings;
  
  const defaultSettings = [
    ['ai_model_path', '', 'ai', 'string'],
    ['temperature', '0.7', 'ai', 'number'],
    ['max_tokens', '500', 'ai', 'number'],
    ['auto_backup', 'false', 'data', 'boolean'],
    ['backup_frequency', 'weekly', 'data', 'string']
  ];
  
  defaultSettings.forEach(setting => {
    settingsSheet.appendRow([
      'setting_' + Date.now() + '_' + generateRandomString(4),
      userId,
      setting[0],
      setting[1],
      setting[2],
      setting[3],
      true,
      new Date().toISOString()
    ]);
  });
}

// ============================================
// ADDITIONAL FUNCTIONS (Implement as needed)
// ============================================

// All other endpoint functions follow similar patterns...
// Include full implementations for:
// - updateJournalEntry()
// - deleteJournalEntry()
// - getGoals()
// - updateGoal()
// - logMoodData()
// - getMoodHistory()
// - getDailyPrompt()
// - answerDailyPrompt()
// - getStreakHistory()
// - saveUserSetting()
// - getUserSettings()
// - exportUserData()
// - importUserData()
// - searchJournalEntries()
// - etc.

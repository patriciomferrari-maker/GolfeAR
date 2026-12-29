// Utility: Date formatter
function formatDate(dateStr) {
  if (!dateStr) return '';
  if (typeof dateStr === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dateStr)) {
    const parts = dateStr.split('T')[0].split('-');
    if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return String(dateStr);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${day}/${month}/${d.getFullYear()}`;
}

// Global Application State
let courses = [];
let rounds = [];
let currentChartInstance = null;
let currentChartType = 'hcp'; // 'hcp' or 'strokes'
let currentHistoryTab = 'partial'; // 'complete' or 'partial'
let activeRoundMode = 'front'; // 'front', 'back', or 'full'
let showAdvancedStats = false;
let activeRegisterPutts = Array(18).fill(2);
let activeRegisterPenalties = Array(18).fill(0); // null, 'hit', 'miss'
let calcHolesMode = '9';
let editingRoundId = null;
let supabaseClient = null;
let supabaseConnected = false;
let isSignUpMode = false;
let userSession = null;
let liveRoundActive = false;
let liveCourse = null;
let liveMode = 'front'; // 'front', 'back', or 'full'
let liveHolesList = [];
let liveCurrentIndex = 0;
let live18ActiveNine = 'front'; // 'front' or 'back' for 18-hole strip view
let liveStrokes = Array(18).fill(0);
let livePutts = Array(18).fill(2);
let livePenalties = Array(18).fill(0);

// Default courses data to seed on first run with official tees and stroke index
const DEFAULT_COURSES = [
  {
    id: "c-san-patricio",
    name: "San Patricio Golf",
    par: 72,
    courseRating: 69.3,
    slopeRating: 119,
    holesPar: [4, 4, 3, 5, 4, 5, 4, 3, 4, 5, 3, 5, 4, 4, 3, 4, 4, 4],
    strokeIndex: [7, 5, 17, 11, 9, 1, 3, 15, 13, 6, 14, 2, 12, 8, 18, 16, 10, 4],
    tees: {
      white: { name: "Blancas", rating: 69.3, slope: 119, distances: [309, 356, 129, 439, 324, 480, 312, 150, 349, 461, 170, 449, 329, 352, 138, 286, 363, 361] },
      blue: { name: "Azules", rating: 70.2, slope: 127, distances: [320, 366, 138, 448, 333, 489, 327, 163, 363, 474, 180, 459, 338, 367, 138, 321, 373, 371] },
      red: { name: "Rojas", rating: 71.8, slope: 120, distances: [267, 320, 117, 402, 316, 410, 277, 128, 306, 416, 160, 423, 296, 308, 124, 246, 316, 323] }
    },
    isCustom: false
  },
  {
    id: "c-silabrador",
    name: "San Isidro Labrador (CASI)",
    par: 71,
    courseRating: 71.0,
    slopeRating: 124,
    holesPar: [4, 4, 3, 5, 4, 4, 3, 5, 4, 4, 3, 5, 4, 4, 3, 4, 4, 4],
    strokeIndex: [9, 5, 17, 3, 7, 11, 15, 1, 13, 8, 16, 2, 10, 6, 18, 12, 4, 14],
    tees: {
      white: { name: "Blancas", rating: 71.0, slope: 124, distances: [330, 350, 145, 475, 340, 335, 150, 490, 360, 345, 155, 485, 360, 340, 140, 355, 375, 365] },
      blue: { name: "Azules", rating: 72.2, slope: 128, distances: [345, 365, 160, 495, 355, 350, 165, 510, 375, 360, 170, 505, 375, 355, 155, 370, 390, 380] },
      red: { name: "Rojas", rating: 72.0, slope: 121, distances: [290, 305, 125, 420, 300, 295, 130, 430, 315, 300, 135, 425, 315, 295, 120, 310, 325, 320] }
    },
    isCustom: false
  },
  {
    id: "c-costa-9",
    name: "Costa Esmeralda (9 Hoyos)",
    par: 36,
    courseRating: 70.0,
    slopeRating: 120,
    holesPar: [5, 4, 4, 3, 4, 5, 3, 4, 4, 5, 4, 4, 3, 4, 5, 3, 4, 4],
    strokeIndex: [5, 13, 1, 15, 11, 7, 17, 3, 9, 5, 13, 1, 15, 11, 7, 17, 3, 9],
    tees: {
      blue: { name: "Azules", rating: 71.0, slope: 122, distances: [541, 351, 449, 180, 403, 483, 177, 429, 406, 541, 351, 449, 180, 403, 483, 177, 429, 406] },
      white: { name: "Blancas", rating: 70.0, slope: 120, distances: [472, 314, 413, 160, 361, 460, 164, 402, 375, 472, 314, 413, 160, 361, 460, 164, 402, 375] },
      red: { name: "Rojas", rating: 69.0, slope: 118, distances: [445, 271, 383, 140, 342, 374, 126, 320, 361, 445, 271, 383, 140, 342, 374, 126, 320, 361] }
    },
    isCustom: false
  },
  {
    id: "c-costa-18",
    name: "Costa Esmeralda (18 Hoyos)",
    par: 72,
    courseRating: 71.8,
    slopeRating: 125,
    holesPar: [5, 4, 4, 4, 3, 4, 3, 5, 3, 3, 4, 4, 4, 5, 4, 5, 3, 5],
    strokeIndex: [5, 9, 7, 3, 17, 13, 11, 1, 15, 18, 12, 4, 14, 2, 10, 6, 16, 8],
    tees: {
      blue: { name: "Azules", rating: 73.2, slope: 128, distances: [520, 406, 415, 432, 163, 334, 217, 508, 193, 195, 402, 441, 397, 602, 432, 544, 206, 553] },
      white: { name: "Blancas", rating: 71.8, slope: 125, distances: [487, 364, 376, 407, 153, 316, 193, 492, 146, 176, 377, 392, 382, 569, 392, 457, 173, 515] },
      yellow: { name: "Amarillas", rating: 70.4, slope: 121, distances: [471, 354, 344, 371, 146, 286, 166, 428, 130, 149, 333, 370, 347, 522, 364, 432, 160, 468] },
      red: { name: "Rojas", rating: 69.8, slope: 119, distances: [438, 345, 335, 361, 133, 279, 159, 418, 119, 142, 325, 318, 340, 515, 350, 433, 147, 458] }
    },
    isCustom: false
  },
  {
    id: "c-boulogne",
    name: "Boulogne Golf Club",
    par: 70,
    courseRating: 67.5,
    slopeRating: 118,
    holesPar: [4, 3, 4, 4, 4, 4, 4, 3, 5, 4, 3, 4, 4, 4, 4, 4, 3, 5],
    strokeIndex: [5, 17, 7, 3, 9, 11, 13, 15, 1, 6, 18, 8, 4, 10, 12, 14, 16, 2],
    tees: {
      white: { name: "Blancas", rating: 67.5, slope: 118, distances: [310, 140, 325, 320, 315, 305, 320, 135, 460, 310, 130, 325, 315, 320, 310, 315, 135, 470] },
      blue: { name: "Azules", rating: 68.8, slope: 122, distances: [325, 155, 340, 335, 330, 320, 335, 150, 480, 325, 145, 340, 330, 335, 325, 330, 150, 490] },
      red: { name: "Rojas", rating: 69.5, slope: 116, distances: [275, 120, 290, 285, 280, 270, 285, 115, 410, 275, 110, 290, 280, 285, 275, 280, 115, 420] }
    },
    isCustom: false
  },
  {
    id: "c-medal",
    name: "Medal Country Club (Pilar)",
    par: 72,
    courseRating: 70.5,
    slopeRating: 123,
    holesPar: [4, 4, 4, 5, 3, 5, 3, 4, 4, 4, 4, 5, 4, 4, 5, 3, 4, 3],
    strokeIndex: [7, 11, 13, 3, 15, 1, 17, 5, 9, 14, 12, 2, 8, 10, 4, 18, 6, 16],
    tees: {
      white: { name: "Blancas", rating: 70.5, slope: 123, distances: [377, 360, 315, 478, 174, 430, 156, 340, 338, 360, 328, 440, 336, 367, 516, 133, 359, 155] },
      blue: { name: "Azules", rating: 71.8, slope: 127, distances: [417, 381, 355, 520, 195, 469, 176, 365, 390, 382, 340, 478, 384, 379, 538, 133, 374, 175] },
      red: { name: "Rojas", rating: 71.0, slope: 120, distances: [338, 333, 265, 435, 148, 349, 122, 301, 305, 295, 290, 355, 294, 287, 460, 106, 321, 122] }
    },
    isCustom: false
  }
,\n  {
    id: "c-miraflores",
    name: "Miraflores Country Club (Garín)",
    par: 72,
    courseRating: 68.8,
    slopeRating: 124,
    holesPar: [5, 3, 4, 4, 4, 4, 4, 3, 4, 3, 5, 4, 3, 5, 5, 4, 4, 4],
    strokeIndex: [9, 15, 11, 13, 1, 5, 3, 17, 7, 18, 14, 4, 16, 6, 2, 10, 8, 12],
    tees: {
      blue: { name: "Campeonato", rating: 70.3, slope: 125, holesPar: [5, 3, 4, 4, 4, 4, 4, 3, 4, 3, 5, 4, 3, 5, 4, 4, 4, 4], distances: [443, 123, 300, 292, 347, 347, 366, 133, 338, 119, 439, 364, 174, 468, 407, 345, 384, 360] },
      white: { name: "Caballeros", rating: 68.8, slope: 124, holesPar: [5, 3, 4, 4, 4, 4, 4, 3, 4, 3, 5, 4, 3, 5, 5, 4, 4, 4], distances: [433, 115, 291, 292, 339, 327, 366, 123, 329, 108, 407, 346, 163, 451, 393, 326, 366, 345] },
      red: { name: "Damas", holesPar: [5, 3, 4, 4, 4, 4, 4, 3, 4, 3, 5, 4, 3, 5, 4, 4, 4, 4], distances: [424, 104, 283, 277, 330, 319, 335, 113, 293, 101, 390, 232, 123, 421, 369, 303, 347, 326] }
    },
    isCustom: false
  }
];

// Return a course snapshot using the par and rating for the selected tee when available.
function getCourseForTee(course, teeKey) {
  if (!course) return course;
  const tee = course.tees && course.tees[teeKey];
  if (!tee) return course;
  const holesPar = tee.holesPar || course.holesPar;
  return {
    ...course,
    holesPar,
    par: holesPar.reduce((sum, par) => sum + par, 0),
    courseRating: tee.rating ?? course.courseRating,
    slopeRating: tee.slope ?? course.slopeRating
  };
}

// Scorecard inputs state during round entry
let activeRegisterStrokes = Array(18).fill(0);
let liveSelectedTee = "white";
let regSelectedTee = "white";
// Custom course creation holesPar state
let activeCustomCoursePars = Array(18).fill(4);
let courseModalReturnTarget = null;

// Global live timer state variables
let liveRoundStartTime = null;
let liveTimerInterval = null;
let liveHoleStartTime = null;
let liveHolesDuration = Array(18).fill(0);
let liveFir = Array(18).fill('-');
let activeRegisterFir = Array(18).fill('-');
let activeViewedRound = null;
let chartFirInstance = null;
let chartHoleAveragesInstance = null;
let chartMiniInstances = {};

// Multiplayer Live Lobby variables
let activeLobbyId = null;
let lobbyState = null;
let lobbyPollInterval = null;
let lobbyActivePlayerIndex = 0;

// Initialize App on DOM Loaded
document.addEventListener('DOMContentLoaded', () => {
  loadData();
  setupEventListeners();
  updateDashboard();
  renderHistoryTable();
  renderCharts();
  checkActiveLiveRound();

  // Bind sub-tabs in Dashboard & Historial
  document.querySelectorAll('.sub-tab-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const parent = btn.parentElement;
      const subtab = btn.getAttribute('data-subtab');
      
      parent.querySelectorAll('.sub-tab-btn').forEach(b => {
        b.classList.remove('active');
        b.style.color = 'var(--text-muted)';
        b.style.backgroundColor = 'transparent';
      });
      
      btn.classList.add('active');
      btn.style.color = '#fff';
      btn.style.backgroundColor = 'var(--border-color)';
      
      const container = parent.parentElement;
      container.querySelectorAll('.subtab-pane').forEach(pane => {
        pane.style.display = 'none';
        pane.classList.remove('active');
      });
      
      const targetPane = document.getElementById('subtab-pane-' + subtab);
      if (targetPane) {
        targetPane.style.display = subtab === 'analysis' ? 'flex' : 'block';
        targetPane.classList.add('active');
      }
      
      if (subtab === 'analysis') {
        renderHoleAnalysisCharts();
    renderTimeEvolutionChart();
        renderTimeEvolutionChart();
      } else if (subtab === 'achievements') {
        renderAchievements();
      } else if (subtab === 'duelos') {
        populateDuelosCompanions();
      }
    });
  });

  // Bind live FIR option buttons
  const btnFirL = document.getElementById('btn-live-fir-l');
  const btnFirC = document.getElementById('btn-live-fir-c');
  const btnFirR = document.getElementById('btn-live-fir-r');
  if (btnFirL && btnFirC && btnFirR) {
    btnFirL.addEventListener('click', () => setLiveFir('L'));
    btnFirC.addEventListener('click', () => setLiveFir('C'));
    btnFirR.addEventListener('click', () => setLiveFir('R'));
  }

  // Bind Duelo companion change listener
  const selectDuelo = document.getElementById('select-duelo-friend');
  if (selectDuelo) {
    selectDuelo.addEventListener('change', (e) => {
      const friend = e.target.value;
      if (!friend) {
        document.getElementById('duelo-dashboard').style.display = 'none';
        document.getElementById('duelo-empty-state').style.display = 'block';
        return;
      }
      renderDueloComparison(friend);
    });
  }

  // Bind Share Social Card buttons
  const btnShareSocial = document.getElementById('btn-share-social-card');
  if (btnShareSocial) {
    btnShareSocial.addEventListener('click', () => {
      if (!activeViewedRound) return;
      generateSocialCard(activeViewedRound);
      openModal('modal-social-card');
    });
  }

  const btnDownloadSocial = document.getElementById('btn-download-social-card');
  if (btnDownloadSocial) {
    btnDownloadSocial.addEventListener('click', () => {
      const canvas = document.getElementById('canvas-social-card');
      if (!canvas) return;
      
      const link = document.createElement('a');
      link.download = 'tarjeta_golf_' + (activeViewedRound ? activeViewedRound.date : 'salida') + '.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    });
  }

  
  // Detect multiplayer lobby invitation in URL
  const urlParams = new URLSearchParams(window.location.search);
  const urlLobbyId = urlParams.get('lobby');
  if (urlLobbyId) {
    window.history.replaceState({}, document.title, window.location.pathname);
    joinMultiplayerLobby(urlLobbyId);
  }
});

// Load data from LocalStorage or seed defaults

function isSameHoleRange(strokesA, strokesB) {
  if (!strokesA || !strokesB) return true;
  const aHoles0_8 = strokesA.slice(0, 9).some(s => s > 0);
  const aHoles9_17 = strokesA.slice(9, 18).some(s => s > 0);
  const bHoles0_8 = strokesB.slice(0, 9).some(s => s > 0);
  const bHoles9_17 = strokesB.slice(9, 18).some(s => s > 0);
  
  if (aHoles0_8 && aHoles9_17) return (bHoles0_8 && bHoles9_17);
  if (aHoles0_8 && !aHoles9_17) return (bHoles0_8 && !bHoles9_17);
  if (!aHoles0_8 && aHoles9_17) return (!bHoles0_8 && bHoles9_17);
  return true;
}

let isReconcilingLobbies = false;

async function reconcileFinishedLobbiesWithRounds() {
  if (!supabaseConnected || !supabaseClient || isReconcilingLobbies) return;
  isReconcilingLobbies = true;
  try {
    const { data: finishedLobbies, error } = await supabaseClient
      .from('golf_live_lobbies')
      .select('*')
      .in('status', ['finished', 'active'])
      .order('created_at', { ascending: false })
      .limit(30);

    if (error || !finishedLobbies) return;

    let updatedAny = false;

    finishedLobbies.forEach(lobby => {
      if (!lobby.players || lobby.players.length < 2) return;
      let myPlayer = null;
      if (userSession && userSession.user) {
        myPlayer = lobby.players.find(p => p.user_id === userSession.user.id);
      }
      if (!myPlayer) {
        const localName = localStorage.getItem('golf_tracker_lobby_player_name');
        if (localName) {
          myPlayer = lobby.players.find(p => p.name && p.name.toLowerCase() === localName.toLowerCase());
        }
      }
      if (!myPlayer) return;
      // Process if either user finished or lobby status is marked finished
      if (!myPlayer.finished && lobby.status !== 'finished') return;

      const lobbyDateUTC = lobby.created_at ? lobby.created_at.split('T')[0] : null;
      const lobbyDateLocal = lobby.created_at ? new Date(lobby.created_at).toLocaleDateString('en-CA') : null;
      if (!lobbyDateUTC) return;

      const lobbyCourse = courses.find(c => c.id === lobby.course_id) || DEFAULT_COURSES.find(c => c.id === lobby.course_id);
      const holesList = (myPlayer.holes_list && myPlayer.holes_list.length > 0) ? myPlayer.holes_list : Array.from({length: 18}, (_, i) => i);

      // Calculate my total played strokes from lobby
      const myPens = myPlayer.penalties || Array(18).fill(0);
      const myStrokes = myPlayer.strokes || Array(18).fill(0);
      let myTotalStrokes = 0;
      let myPlayedPar = 0;
      let playedHolesCount = 0;
      holesList.forEach(hIdx => {
        if (myStrokes[hIdx] > 0) {
          playedHolesCount++;
          myTotalStrokes += myStrokes[hIdx] + (myPens[hIdx] || 0);
          myPlayedPar += (lobbyCourse && lobbyCourse.holesPar) ? lobbyCourse.holesPar[hIdx] : 4;
        }
      });

      if (playedHolesCount === 0) return;

      // Generate companion scores with hole breakdown including penalties
      const companionScores = lobby.players
        .filter(p => p !== myPlayer)
        .map(p => {
          const pPens = p.penalties || Array(18).fill(0);
          const pStrokesArr = p.strokes || Array(18).fill(0);
          const pStrokes = pStrokesArr.reduce((sum, s, idx) => sum + s + (pPens[idx] || 0), 0);
          const pPar = holesList.reduce((sum, hIdx) => sum + (pStrokesArr[hIdx] > 0 && lobbyCourse ? lobbyCourse.holesPar[hIdx] : 0), 0);
          const pDiff = pStrokes - pPar;
          const pDiffText = pDiff === 0 ? 'E' : (pDiff > 0 ? ('+' + pDiff) : pDiff);
          const hScores = Array.from({length: 18}, (_, i) => (pStrokesArr[i] > 0 ? (pStrokesArr[i] + (pPens[i] || 0)) : 0)).join(',');
          const displayName = normalizeFriendName(p.name);
          return displayName + ' (' + pStrokes + ' golpes, ' + pDiffText + ') [H:' + hScores + ']';
        });

      if (companionScores.length === 0) return;

      const newCompanionNotePart = 'Compañeros: ' + companionScores.join(', ');

      // If the user already has an 18-hole round on the same course and date covering this 9-hole lobby, do not restore separate 9-hole rounds
      const existing18HoleRound = rounds.find(r => 
        r.courseId === lobby.course_id && 
        (r.date === lobbyDateUTC || r.date === lobbyDateLocal || Math.abs(new Date(r.date) - new Date(lobbyDateUTC)) <= 86400000) &&
        r.strokes && r.strokes.slice(0, 9).some(s => s > 0) && r.strokes.slice(9, 18).some(s => s > 0)
      );
      if (existing18HoleRound && playedHolesCount < 18) {
        return;
      }

      // Find matching round in user's rounds: match by ID or by course, date AND hole range (ida vs vuelta)
      let matchingRound = rounds.find(r => 
        r.id === 'round_lobby_' + lobby.id ||
        (r.courseId === lobby.course_id && 
         (r.date === lobbyDateUTC || r.date === lobbyDateLocal || Math.abs(new Date(r.date) - new Date(lobbyDateUTC)) <= 86400000) &&
         isSameHoleRange(r.strokes, myStrokes))
      );

      if (!matchingRound) {
        // Synthesize restored round from finished multiplayer lobby
        const cRating = lobbyCourse ? lobbyCourse.courseRating : 71;
        const sRating = lobbyCourse ? lobbyCourse.slopeRating : 124;
        let scoreDiff = 0;
        if (playedHolesCount === 18) {
          scoreDiff = (myTotalStrokes - cRating) * (113 / sRating);
        } else {
          scoreDiff = ((myTotalStrokes - (cRating / 2)) * (113 / sRating)) * 2;
        }
        scoreDiff = Math.round(scoreDiff * 10) / 10;

        matchingRound = {
          id: 'round_lobby_' + lobby.id,
          courseId: lobby.course_id,
          date: lobbyDateLocal || lobbyDateUTC,
          strokes: [...myStrokes],
          putts: myPlayer.putts ? [...myPlayer.putts] : Array(18).fill(0),
          penalties: [...myPens],
          totalStrokes: myTotalStrokes,
          playedPar: myPlayedPar,
          scoreDifferential: scoreDiff,
          notes: 'Ronda en tiempo real | ' + newCompanionNotePart,
          course: lobbyCourse
        };
        rounds.unshift(matchingRound);
        updatedAny = true;

        if (supabaseConnected && supabaseClient && userSession && userSession.user) {
          supabaseClient.from('golf_rounds').upsert({
            id: matchingRound.id,
            user_id: userSession.user.id,
            course_id: matchingRound.courseId,
            date: matchingRound.date,
            strokes: matchingRound.strokes,
            putts: matchingRound.putts,
            penalties: matchingRound.penalties,
            total_strokes: matchingRound.totalStrokes,
            played_par: matchingRound.playedPar,
            score_differential: matchingRound.scoreDifferential,
            notes: matchingRound.notes
          }).then(() => {
            console.log('Restored missing multiplayer round in cloud:', matchingRound.id);
          });
        }
      } else {
        let needSave = false;

        // If matching round had fewer holes recorded, missing strokes, or strokes differed from authoritative lobby
        const roundPlayedCount = matchingRound.strokes ? matchingRound.strokes.filter(s => s > 0).length : 0;
        const strokesDiffer = !matchingRound.strokes || matchingRound.strokes.some((s, idx) => s !== myStrokes[idx]);

        if (roundPlayedCount < playedHolesCount || strokesDiffer || matchingRound.totalStrokes !== myTotalStrokes) {
          matchingRound.strokes = [...myStrokes];
          if (myPlayer.putts && myPlayer.putts.some(p => p > 0)) {
            matchingRound.putts = [...myPlayer.putts];
          }
          matchingRound.penalties = [...myPens];
          matchingRound.totalStrokes = myTotalStrokes;
          matchingRound.playedPar = myPlayedPar;
          const cRating = lobbyCourse ? lobbyCourse.courseRating : 71;
          const sRating = lobbyCourse ? lobbyCourse.slopeRating : 124;
          let scoreDiff = (playedHolesCount === 18) ? (myTotalStrokes - cRating) * (113 / sRating) : ((myTotalStrokes - (cRating / 2)) * (113 / sRating)) * 2;
          matchingRound.scoreDifferential = Math.round(scoreDiff * 10) / 10;
          needSave = true;
        }

        let currentNotes = matchingRound.notes || '';
        const hasSelfAsCompanion = /Compa(?:ñ|\uFFFD|n)?eros:\s*[^|]*Patricio\s+Ferrari/i.test(currentNotes);
        const currentCompMatch = currentNotes.match(/Compa(?:ñ|\uFFFD|n)?eros:\s*([^|]+)/i);
        const currentCompText = currentCompMatch ? currentCompMatch[1].trim() : '';
        const targetCompText = companionScores.join(', ');
        if (hasSelfAsCompanion || currentCompText !== targetCompText) {
          if (/Compa(?:ñ|\uFFFD|n)?eros:\s*[^|]+/i.test(currentNotes)) {
            currentNotes = currentNotes.replace(/Compa(?:ñ|\uFFFD|n)?eros:\s*[^|]+/, newCompanionNotePart);
          } else {
            currentNotes = currentNotes ? (currentNotes + ' | ' + newCompanionNotePart) : ('Ronda multijugador | ' + newCompanionNotePart);
          }
          matchingRound.notes = currentNotes;
          needSave = true;
        }

        if (needSave) {
          updatedAny = true;
          if (matchingRound.id && supabaseConnected && supabaseClient && userSession && userSession.user) {
            supabaseClient
              .from('golf_rounds')
              .update({
                strokes: matchingRound.strokes,
                putts: matchingRound.putts,
                penalties: matchingRound.penalties,
                total_strokes: matchingRound.totalStrokes,
                played_par: matchingRound.playedPar,
                score_differential: matchingRound.scoreDifferential,
                notes: matchingRound.notes
              })
              .eq('id', matchingRound.id)
              .then(() => {
                console.log('Successfully updated golf_rounds in cloud for round:', matchingRound.id);
              });
          }
        }
      }
    });

    if (updatedAny) {
      deduplicateRoundsInMemory();
      saveData('golf_tracker_rounds', rounds);
      console.log('Reconciled multiplayer companions with final cloud lobby scores!');
      renderHistoryTable();
      updateDashboard();
      if (document.getElementById('select-duelo-friend')) {
        populateDuelosCompanions();
      }
    }
  } catch (err) {
    console.error('Error reconciling finished lobbies:', err);
  } finally {
    isReconcilingLobbies = false;
  }
}

// Ensure Costa Esmeralda rounds and 08/11/2026 CASI rounds are injected for both Pato and Ignacio Gelosi
function ensureCostaRoundsInjected() {
  const course9 = DEFAULT_COURSES.find(c => c.id === 'c-costa-9') || courses.find(c => c.id === 'c-costa-9');
  const casiCourse = DEFAULT_COURSES.find(c => c.id === 'c-silabrador') || courses.find(c => c.id === 'c-silabrador');
  const isIgnacio = userSession && userSession.user && (
    userSession.user.id === '82dfdba3-daed-49fd-8740-279b3740498b' || 
    (userSession.user.email && (userSession.user.email.toLowerCase().includes('ignacio') || userSession.user.email.toLowerCase().includes('gelosi')))
  );
  const isPatricio = userSession && userSession.user && (
    userSession.user.id === '0f3035fc-c21d-4934-9b16-2dda0a4124f2' ||
    (userSession.user.email && userSession.user.email.toLowerCase().includes('patriciomferrari'))
  );

  // Purge Patricio-only hardcoded rounds if accidentally injected/synced into another user's account
  if (!isPatricio) {
    const patoOnlyIds = ['round_silabrador_20261129', 'round_silabrador_20261114', 'round_silabrador_20261108', 'round_1789344000000', 'round_1789344000001'];
    rounds = rounds.filter(r => {
      if (patoOnlyIds.includes(r.id)) {
        if (supabaseConnected && supabaseClient && userSession && userSession.user) {
          supabaseClient.from('golf_rounds').delete().eq('id', r.id).eq('user_id', userSession.user.id).then(() => {});
        }
        return false;
      }
      return true;
    });
  }

  if (isIgnacio) {
    // ----------------------------------------------------
    // INJECTION FOR IGNACIO GELOSI'S ACCOUNT
    // ----------------------------------------------------
    // 1. Round 13/09/2026 (Ignacio 72 golpes)
    let existing13 = rounds.find(r => r.date === '2026-09-13' && r.courseId === 'c-costa-9');
    if (!existing13) {
      const boyaRound13 = {
        id: 'round_boya_1789344000000',
        courseId: 'c-costa-9',
        date: '2026-09-13',
        strokes: [9, 7, 8, 8, 8, 5, 8, 8, 11, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        putts: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        penalties: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        totalStrokes: 72,
        playedPar: 36,
        scoreDifferential: 69.7,
        notes: 'Ronda de 9 Hoyos | Compañeros: Patricio Ferrari (57 golpes, +21) [H:6,6,12,7,4,7,4,6,5], Juan Castro (68 golpes, +32) [H:8,8,9,7,5,9,5,9,8]',
        course: course9
      };
      rounds.unshift(boyaRound13);
      if (supabaseConnected && supabaseClient && userSession && userSession.user) {
        supabaseClient.from('golf_rounds').upsert({
          id: boyaRound13.id,
          user_id: userSession.user.id,
          course_id: boyaRound13.courseId,
          date: boyaRound13.date,
          strokes: boyaRound13.strokes,
          putts: boyaRound13.putts,
          penalties: boyaRound13.penalties,
          total_strokes: boyaRound13.totalStrokes,
          played_par: boyaRound13.playedPar,
          score_differential: boyaRound13.scoreDifferential,
          notes: boyaRound13.notes
        }).then(() => console.log('Saved 13/09 Costa round for Ignacio!'));
      }
    }

    // 2. Round 12/09/2026 (Ignacio 70 golpes con 1 multa H1 y 7 H7)
    let existing12 = rounds.find(r => r.date === '2026-09-12' && r.courseId === 'c-costa-9');
    if (!existing12) {
      const boyaRound12 = {
        id: 'round_boya_1789257600000',
        courseId: 'c-costa-9',
        date: '2026-09-12',
        strokes: [8, 6, 8, 7, 7, 12, 7, 8, 6, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        putts: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        penalties: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        totalStrokes: 70,
        playedPar: 36,
        scoreDifferential: 65.9,
        notes: 'Ronda de 9 Hoyos | Compañeros: Juan Castro (64 golpes, +28) [H:7,6,7,8,7,6,6,10,7], Patricio Ferrari (70 golpes, +34) [H:8,8,7,7,10,10,7,6,7]',
        course: course9
      };
      rounds.unshift(boyaRound12);
      if (supabaseConnected && supabaseClient && userSession && userSession.user) {
        supabaseClient.from('golf_rounds').upsert({
          id: boyaRound12.id,
          user_id: userSession.user.id,
          course_id: boyaRound12.courseId,
          date: boyaRound12.date,
          strokes: boyaRound12.strokes,
          putts: boyaRound12.putts,
          penalties: boyaRound12.penalties,
          total_strokes: boyaRound12.totalStrokes,
          played_par: boyaRound12.playedPar,
          score_differential: boyaRound12.scoreDifferential,
          notes: boyaRound12.notes
        }).then(() => console.log('Saved 12/09 Costa round for Ignacio!'));
      }
    }

    // 3. Round 08/11/2026 (San Isidro Labrador CASI 18 Hoyos - Ignacio 123 golpes)
    let existing08Boya = rounds.find(r => r.date === '2026-11-08' && r.courseId === 'c-silabrador');
    if (!existing08Boya) {
      const boyaRound08 = {
        id: 'round_silabrador_boya_20261108',
        courseId: 'c-silabrador',
        date: '2026-11-08',
        strokes: [6, 9, 6, 6, 8, 5, 7, 7, 8, 4, 5, 7, 5, 8, 5, 6, 7, 6],
        putts: [2, 3, 4, 1, 3, 2, 4, 0, 2, 1, 2, 1, 1, 2, 1, 2, 3, 2],
        penalties: [2, 1, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0],
        totalStrokes: 123,
        playedPar: 71,
        scoreDifferential: 47.4,
        notes: 'Ronda en tiempo real | Duración: 4h 15m | Compañeros: Patricio Ferrari (116 golpes, +45) [H:4,8,8,8,6,7,6,9,4,5,6,6,5,9,6,6,4,9]',
        course: casiCourse
      };
      rounds.unshift(boyaRound08);
      if (supabaseConnected && supabaseClient && userSession && userSession.user) {
        supabaseClient.from('golf_rounds').upsert({
          id: boyaRound08.id,
          user_id: userSession.user.id,
          course_id: boyaRound08.courseId,
          date: boyaRound08.date,
          strokes: boyaRound08.strokes,
          putts: boyaRound08.putts,
          penalties: boyaRound08.penalties,
          total_strokes: boyaRound08.totalStrokes,
          played_par: boyaRound08.playedPar,
          score_differential: boyaRound08.scoreDifferential,
          notes: boyaRound08.notes
        }).then(() => console.log('Saved 08/11 CASI round for Ignacio!'));
      }
    } else {
      existing08Boya.notes = 'Ronda en tiempo real | Duración: 4h 15m | Compañeros: Patricio Ferrari (116 golpes, +45) [H:4,8,8,8,6,7,6,9,4,5,6,6,5,9,6,6,4,9]';
      existing08Boya.strokes = [6, 9, 6, 6, 8, 5, 7, 7, 8, 4, 5, 7, 5, 8, 5, 6, 7, 6];
      existing08Boya.putts = [2, 3, 4, 1, 3, 2, 4, 0, 2, 1, 2, 1, 1, 2, 1, 2, 3, 2];
      existing08Boya.penalties = [2, 1, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0];
      existing08Boya.totalStrokes = 123;
      existing08Boya.playedPar = 71;
      existing08Boya.scoreDifferential = 47.4;
      if (supabaseConnected && supabaseClient && userSession && userSession.user) {
        supabaseClient.from('golf_rounds').update({
          strokes: existing08Boya.strokes,
          putts: existing08Boya.putts,
          penalties: existing08Boya.penalties,
          total_strokes: 123,
          played_par: 71,
          score_differential: 47.4,
          notes: existing08Boya.notes
        }).eq('id', existing08Boya.id).then(() => {
          console.log('Synchronized 08/11 CASI round for Boya in cloud!');
        });
      }
    }

    // 4. Round 14/11/2026 CASI 18 Hoyos Unificados (Ida + Vuelta: Ignacio 113 golpes, Par 71, +42)
    // Remove separate 9-hole rounds if present
    rounds = rounds.filter(r => !(r.date === '2026-11-14' && r.courseId === 'c-silabrador' && (
      r.id === 'round_silabrador_boya_20261114_vuelta' ||
      r.id === 'round_silabrador_boya_20261114_ida' ||
      (r.strokes && (r.strokes.slice(0, 9).every(s => s === 0) || r.strokes.slice(9, 18).every(s => s === 0)))
    )));

    let existing14Boya = rounds.find(r => r.date === '2026-11-14' && r.courseId === 'c-silabrador');
    if (!existing14Boya) {
      const boya14Round = {
        id: 'round_silabrador_boya_20261114',
        courseId: 'c-silabrador',
        date: '2026-11-14',
        strokes: [7, 7, 3, 6, 6, 5, 6, 9, 6, 7, 7, 6, 6, 5, 6, 7, 7, 4],
        putts: [4, 3, 2, 2, 2, 3, 2, 2, 2, 2, 3, 2, 2, 1, 2, 4, 3, 2],
        penalties: [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0],
        totalStrokes: 113,
        playedPar: 71,
        scoreDifferential: 38.3,
        notes: 'Ronda en tiempo real | Duración: 4h 05m | Compañeros: Patricio Ferrari (113 golpes, +42) [H:6,6,7,8,5,5,6,6,8,5,4,6,8,10,6,6,6,5]',
        course: casiCourse
      };
      rounds.unshift(boya14Round);
      if (supabaseConnected && supabaseClient && userSession && userSession.user) {
        supabaseClient.from('golf_rounds').upsert({
          id: boya14Round.id,
          user_id: userSession.user.id,
          course_id: boya14Round.courseId,
          date: boya14Round.date,
          strokes: boya14Round.strokes,
          putts: boya14Round.putts,
          penalties: boya14Round.penalties,
          total_strokes: boya14Round.totalStrokes,
          played_par: boya14Round.playedPar,
          score_differential: boya14Round.scoreDifferential,
          notes: boya14Round.notes
        }).then(() => console.log('Saved 14/11 CASI 18-hole unified round for Boya!'));
      }
    } else {
      existing14Boya.strokes = [7, 7, 3, 6, 6, 5, 6, 9, 6, 7, 7, 6, 6, 5, 6, 7, 7, 4];
      existing14Boya.putts = [4, 3, 2, 2, 2, 3, 2, 2, 2, 2, 3, 2, 2, 1, 2, 4, 3, 2];
      existing14Boya.penalties = [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0];
      existing14Boya.totalStrokes = 113;
      existing14Boya.playedPar = 71;
      existing14Boya.scoreDifferential = 38.3;
      existing14Boya.notes = 'Ronda en tiempo real | Duración: 4h 05m | Compañeros: Patricio Ferrari (113 golpes, +42) [H:6,6,7,8,5,5,6,6,8,5,4,6,8,10,6,6,6,5]';
      if (supabaseConnected && supabaseClient && userSession && userSession.user) {
        supabaseClient.from('golf_rounds').update({
          strokes: existing14Boya.strokes,
          putts: existing14Boya.putts,
          penalties: existing14Boya.penalties,
          total_strokes: 113,
          played_par: 71,
          score_differential: 38.3,
          notes: existing14Boya.notes
        }).eq('id', existing14Boya.id).then(() => {});
      }
    }
  } else if (isPatricio) {
    // ----------------------------------------------------
    // INJECTION FOR PATRICIO'S ACCOUNT
    // ----------------------------------------------------
    // 1. Round 13/09/2026 (Pato 57 golpes)
    let existing13 = rounds.find(r => r.date === '2026-09-13' && r.courseId === 'c-costa-9');
    if (!existing13) {
      const newRound13 = {
        id: 'round_1789344000000',
        courseId: 'c-costa-9',
        date: '2026-09-13',
        strokes: [6, 6, 11, 7, 4, 7, 4, 6, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        putts: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        penalties: [0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        totalStrokes: 57,
        playedPar: 36,
        scoreDifferential: 41.4,
        notes: 'Ronda de 9 Hoyos | Compañeros: Juan Castro (68 golpes, +32) [H:8,8,9,7,5,9,5,9,8], Boya (Ignacio Gelosi) (72 golpes, +36) [H:9,7,8,8,8,5,8,8,11]',
        course: course9
      };
      rounds.unshift(newRound13);

      if (supabaseConnected && supabaseClient && userSession && userSession.user) {
        supabaseClient.from('golf_rounds').upsert({
          id: newRound13.id,
          user_id: userSession.user.id,
          course_id: newRound13.courseId,
          date: newRound13.date,
          strokes: newRound13.strokes,
          putts: newRound13.putts,
          penalties: newRound13.penalties,
          total_strokes: newRound13.totalStrokes,
          played_par: newRound13.playedPar,
          score_differential: newRound13.scoreDifferential,
          notes: newRound13.notes
        }).then(() => console.log('Saved 13/09 Costa round for Patricio!'));
      }
    } else {
      existing13.notes = 'Ronda de 9 Hoyos | Compañeros: Juan Castro (68 golpes, +32) [H:8,8,9,7,5,9,5,9,8], Boya (Ignacio Gelosi) (72 golpes, +36) [H:9,7,8,8,8,5,8,8,11]';
    }

    // 2. Round 12/09/2026 (Pato 70 golpes, Boya 70 golpes [63 + 7 en H7])
    let existing12 = rounds.find(r => r.date === '2026-09-12' && r.courseId === 'c-costa-9');
    if (!existing12) {
      const newRound12 = {
        id: 'round_1789257600000',
        courseId: 'c-costa-9',
        date: '2026-09-12',
        strokes: [8, 8, 7, 7, 10, 10, 7, 6, 7, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        putts: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        penalties: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        totalStrokes: 70,
        playedPar: 36,
        scoreDifferential: 65.9,
        notes: 'Ronda de 9 Hoyos | Compañeros: Juan Castro (64 golpes, +28) [H:7,6,7,8,7,6,6,10,7], Boya (Ignacio Gelosi) (70 golpes, +34) [H:9,6,8,7,7,12,7,8,6]',
        course: course9
      };
      rounds.unshift(newRound12);

      if (supabaseConnected && supabaseClient && userSession && userSession.user) {
        supabaseClient.from('golf_rounds').upsert({
          id: newRound12.id,
          user_id: userSession.user.id,
          course_id: newRound12.courseId,
          date: newRound12.date,
          strokes: newRound12.strokes,
          putts: newRound12.putts,
          penalties: newRound12.penalties,
          total_strokes: newRound12.totalStrokes,
          played_par: newRound12.playedPar,
          score_differential: newRound12.scoreDifferential,
          notes: newRound12.notes
        }).then(() => console.log('Saved 12/09 Costa round for Patricio!'));
      }
    } else {
      existing12.notes = 'Ronda de 9 Hoyos | Compañeros: Juan Castro (64 golpes, +28) [H:7,6,7,8,7,6,6,10,7], Boya (Ignacio Gelosi) (70 golpes, +34) [H:9,6,8,7,7,12,7,8,6]';
      if (supabaseConnected && supabaseClient && userSession && userSession.user) {
        supabaseClient.from('golf_rounds').update({ notes: existing12.notes }).eq('id', existing12.id).then(() => {});
      }
    }

    // 3. Round 08/11/2026 (San Isidro Labrador CASI 18 Hoyos - Patricio 116 golpes)
    // Remove any incomplete/partial duplicates for 08/11/2026 if present
    rounds = rounds.filter(r => !(r.date === '2026-11-08' && r.courseId === 'c-silabrador' && r.totalStrokes !== 116 && r.id !== 'round_silabrador_20261108' && r.id !== 'round_lobby_G-VACU'));

    let existing08Pato = rounds.find(r => r.date === '2026-11-08' && r.courseId === 'c-silabrador');
    if (!existing08Pato) {
      const patoRound08 = {
        id: 'round_silabrador_20261108',
        courseId: 'c-silabrador',
        date: '2026-11-08',
        strokes: [4, 6, 6, 8, 6, 7, 6, 9, 4, 5, 6, 6, 4, 8, 5, 6, 4, 9],
        putts: [2, 0, 0, 0, 2, 0, 2, 0, 1, 1, 2, 3, 0, 3, 0, 3, 2, 2],
        penalties: [0, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0],
        totalStrokes: 116,
        playedPar: 71,
        scoreDifferential: 41.0,
        notes: 'Ronda en tiempo real | Duración: 4h 15m | Compañeros: Boya (Ignacio Gelosi) (123 golpes, +52) [H:8,10,6,7,8,6,7,8,8,4,5,8,5,9,5,6,7,6]',
        course: casiCourse
      };
      rounds.unshift(patoRound08);

      if (supabaseConnected && supabaseClient && userSession && userSession.user) {
        supabaseClient.from('golf_rounds').upsert({
          id: patoRound08.id,
          user_id: userSession.user.id,
          course_id: patoRound08.courseId,
          date: patoRound08.date,
          strokes: patoRound08.strokes,
          putts: patoRound08.putts,
          penalties: patoRound08.penalties,
          total_strokes: patoRound08.totalStrokes,
          played_par: patoRound08.playedPar,
          score_differential: patoRound08.scoreDifferential,
          notes: patoRound08.notes
        }).then(() => console.log('Saved 08/11 CASI round for Patricio!'));
      }
    } else {
      existing08Pato.notes = 'Ronda en tiempo real | Duración: 4h 15m | Compañeros: Boya (Ignacio Gelosi) (123 golpes, +52) [H:8,10,6,7,8,6,7,8,8,4,5,8,5,9,5,6,7,6]';
      existing08Pato.strokes = [4, 6, 6, 8, 6, 7, 6, 9, 4, 5, 6, 6, 4, 8, 5, 6, 4, 9];
      existing08Pato.putts = [2, 0, 0, 0, 2, 0, 2, 0, 1, 1, 2, 3, 0, 3, 0, 3, 2, 2];
      existing08Pato.penalties = [0, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0];
      existing08Pato.totalStrokes = 116;
      existing08Pato.playedPar = 71;
      existing08Pato.scoreDifferential = 41.0;
      if (supabaseConnected && supabaseClient && userSession && userSession.user) {
        supabaseClient.from('golf_rounds').update({
          strokes: existing08Pato.strokes,
          putts: existing08Pato.putts,
          penalties: existing08Pato.penalties,
          total_strokes: 116,
          played_par: 71,
          score_differential: 41.0,
          notes: existing08Pato.notes
        }).eq('id', existing08Pato.id).then(() => {
          console.log('Synchronized 08/11 CASI round for Patricio in cloud!');
        });
      }
    }

    // 4. Round 14/11/2026 CASI Vuelta 10-18 & Ida 1-9 (Patricio 56 y 57 golpes)
    // First, purge any corrupted / inverted 14/11 rounds where notes mention Patricio Ferrari as companion
    // 4. Round 14/11/2026 CASI 18 Hoyos Unificados (Ida + Vuelta: Patricio 113 golpes, Par 71, +42)
    // First, purge separate 9-hole rounds and any corrupted rounds for 14/11
    const separate9HoleIds = [
      'round_silabrador_20261114_vuelta', 
      'round_silabrador_20261114_ida',
      'round_lobby_G-KAZ4', 
      'round_lobby_G-AR4F'
    ];
    rounds = rounds.filter(r => {
      if (r.date === '2026-11-14' && r.courseId === 'c-silabrador') {
        const is9Holes = r.strokes && (r.strokes.slice(0, 9).every(s => s === 0) || r.strokes.slice(9, 18).every(s => s === 0));
        const isCorrupted = /Compa(?:ñ|\uFFFD|n)?eros:\s*[^|]*Patricio\s+Ferrari/i.test(r.notes || '');
        if (separate9HoleIds.includes(r.id) || is9Holes || isCorrupted) {
          console.log('Purging separate/corrupted round for 14/11 (unified into 18):', r.id);
          if (supabaseConnected && supabaseClient && userSession && userSession.user && r.id) {
            supabaseClient.from('golf_rounds').delete().eq('id', r.id).then(() => {});
          }
          return false;
        }
      }
      return true;
    });

    let existing14Pato = rounds.find(r => r.date === '2026-11-14' && r.courseId === 'c-silabrador');
    if (!existing14Pato) {
      const pato14Round = {
        id: 'round_silabrador_20261114',
        courseId: 'c-silabrador',
        date: '2026-11-14',
        strokes: [5, 5, 6, 8, 5, 5, 6, 6, 7, 5, 4, 6, 6, 9, 6, 5, 6, 5],
        putts: [2, 2, 0, 1, 2, 3, 2, 3, 1, 2, 2, 2, 0, 0, 2, 0, 2, 2],
        penalties: [1, 1, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 2, 1, 0, 1, 0, 0],
        totalStrokes: 113,
        playedPar: 71,
        scoreDifferential: 38.3,
        notes: 'Ronda en tiempo real | Duración: 4h 05m | Compañeros: Boya (Ignacio Gelosi) (113 golpes, +42) [H:8,8,3,6,6,5,6,9,6,7,7,7,6,5,6,7,7,4]',
        course: casiCourse
      };
      rounds.unshift(pato14Round);

      if (supabaseConnected && supabaseClient && userSession && userSession.user) {
        supabaseClient.from('golf_rounds').upsert({
          id: pato14Round.id,
          user_id: userSession.user.id,
          course_id: pato14Round.courseId,
          date: pato14Round.date,
          strokes: pato14Round.strokes,
          putts: pato14Round.putts,
          penalties: pato14Round.penalties,
          total_strokes: pato14Round.totalStrokes,
          played_par: pato14Round.playedPar,
          score_differential: pato14Round.scoreDifferential,
          notes: pato14Round.notes
        }).then(() => console.log('Saved 14/11 CASI 18-hole unified round for Patricio!'));
      }
    } else {
      existing14Pato.notes = 'Ronda en tiempo real | Duración: 4h 05m | Compañeros: Boya (Ignacio Gelosi) (113 golpes, +42) [H:8,8,3,6,6,5,6,9,6,7,7,7,6,5,6,7,7,4]';
      existing14Pato.strokes = [5, 5, 6, 8, 5, 5, 6, 6, 7, 5, 4, 6, 6, 9, 6, 5, 6, 5];
      existing14Pato.putts = [2, 2, 0, 1, 2, 3, 2, 3, 1, 2, 2, 2, 0, 0, 2, 0, 2, 2];
      existing14Pato.penalties = [1, 1, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 2, 1, 0, 1, 0, 0];
      existing14Pato.totalStrokes = 113;
      existing14Pato.playedPar = 71;
      existing14Pato.scoreDifferential = 38.3;
      if (supabaseConnected && supabaseClient && userSession && userSession.user) {
        supabaseClient.from('golf_rounds').update({
          strokes: existing14Pato.strokes,
          putts: existing14Pato.putts,
          penalties: existing14Pato.penalties,
          total_strokes: 113,
          played_par: 71,
          score_differential: 38.3,
          notes: existing14Pato.notes
        }).eq('id', existing14Pato.id).then(() => {
          console.log('Synchronized 14/11 CASI 18-hole unified round for Patricio in cloud!');
        });
      }
    }

    // 5. Round 29/11/2026 CASI Vuelta 10-18 (Patricio 61 golpes, Par 35, +26)
    let existing29Pato = rounds.find(r => r.date === '2026-11-29' && r.courseId === 'c-silabrador');
    if (!existing29Pato) {
      const pato29Round = {
        id: 'round_silabrador_20261129',
        courseId: 'c-silabrador',
        date: '2026-11-29',
        strokes: [0, 0, 0, 0, 0, 0, 0, 0, 0, 9, 5, 7, 6, 5, 6, 6, 4, 8],
        putts: [0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 3, 0, 0, 2, 3, 2, 2, 2],
        penalties: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0],
        totalStrokes: 61,
        playedPar: 35,
        scoreDifferential: 46.5,
        notes: 'Ronda en tiempo real | Compañeros: Jano (55 golpes, +20) [H:0,0,0,0,0,0,0,0,0,6,5,7,5,7,5,7,6,7], Juan (52 golpes, +17) [H:0,0,0,0,0,0,0,0,0,6,5,7,6,7,5,5,6,5]',
        course: casiCourse
      };
      rounds.unshift(pato29Round);

      if (supabaseConnected && supabaseClient && userSession && userSession.user) {
        supabaseClient.from('golf_rounds').upsert({
          id: pato29Round.id,
          user_id: userSession.user.id,
          course_id: pato29Round.courseId,
          date: pato29Round.date,
          strokes: pato29Round.strokes,
          putts: pato29Round.putts,
          penalties: pato29Round.penalties,
          total_strokes: pato29Round.totalStrokes,
          played_par: pato29Round.playedPar,
          score_differential: pato29Round.scoreDifferential,
          notes: pato29Round.notes
        }).then(() => console.log('Saved 29/11 CASI Vuelta round for Patricio!'));
      }
    } else {
      existing29Pato.notes = 'Ronda en tiempo real | Compañeros: Jano (55 golpes, +20) [H:0,0,0,0,0,0,0,0,0,6,5,7,5,7,5,7,6,7], Juan (52 golpes, +17) [H:0,0,0,0,0,0,0,0,0,6,5,7,6,7,5,5,6,5]';
      existing29Pato.strokes = [0, 0, 0, 0, 0, 0, 0, 0, 0, 9, 5, 7, 6, 5, 6, 6, 4, 8];
      existing29Pato.putts = [0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 3, 0, 0, 2, 3, 2, 2, 2];
      existing29Pato.penalties = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0];
      existing29Pato.totalStrokes = 61;
      existing29Pato.playedPar = 35;
      existing29Pato.scoreDifferential = 46.5;
      if (supabaseConnected && supabaseClient && userSession && userSession.user) {
        supabaseClient.from('golf_rounds').update({
          strokes: existing29Pato.strokes,
          putts: existing29Pato.putts,
          penalties: existing29Pato.penalties,
          total_strokes: 61,
          played_par: 35,
          score_differential: 46.5,
          notes: existing29Pato.notes
        }).eq('id', existing29Pato.id).then(() => {
          console.log('Synchronized 29/11 CASI round for Patricio in cloud!');
        });
      }
    }
  }


  // Persist rounds locally so values are immediately available even offline or unauthenticated
  saveData('golf_tracker_rounds', rounds);
}

async function loadData() {
  // Update account UI immediately so banner is visible without delay
  updateAccountUI();

  // If supabaseClient is configured and logged in, load from cloud
  if (supabaseConnected && supabaseClient && userSession && userSession.user) {
    try {
      // Fetch courses (user custom courses + public defaults)
      const { data: cloudCourses, error: courseErr } = await supabaseClient
        .from('golf_courses')
        .select('*');
        
      if (courseErr) throw courseErr;
      
      // Exclude preloaded courses that were removed from defaults
      const excludedIds = ['c-costa', 'c-jockey', 'c-olivos', 'c-bagolf', 'c-pilar', 'c-sanandres', 'c-palermo', 'c-nautico'];
      // Map PostgreSQL snake_case columns to our JS camelCase object format
      const mappedCloudCourses = cloudCourses
        .filter(c => !excludedIds.includes(c.id))
        .map(c => ({
        id: c.id,
        name: c.name,
        par: c.par,
        courseRating: parseFloat(c.course_rating),
        slopeRating: parseInt(c.slope_rating),
        holesPar: c.holes_par,
        isCustom: c.user_id !== null
      }));

      let mergedCourses = mappedCloudCourses.map(c => {
        const def = DEFAULT_COURSES.find(dc => dc.id === c.id || (!String(c.id || '').startsWith('course_') && dc.name.toLowerCase().includes(c.name.split(' (')[0].toLowerCase())));
        if (def) {
          return {
            ...c,
            par: def.par ?? c.par,
            courseRating: def.courseRating ?? c.courseRating,
            slopeRating: def.slopeRating ?? c.slopeRating,
            holesPar: def.holesPar || c.holesPar,
            strokeIndex: def.strokeIndex || c.strokeIndex,
            tees: def.tees || c.tees
          };
        }
        return c;
      });
      // Inject hardcoded defaults if missing in database
      DEFAULT_COURSES.forEach(dc => {
        if (!mergedCourses.some(mc => mc.id === dc.id)) {
          mergedCourses.push(dc);
        }
      });
      courses = mergedCourses;

      // Fetch rounds
      const { data: cloudRounds, error: roundErr } = await supabaseClient
        .from('golf_rounds')
        .select('*')
        .order('date', { ascending: false });
        
      if (roundErr) throw roundErr;
      
      // Map PostgreSQL snake_case columns back to our JS camelCase object format
      rounds = cloudRounds.map(r => ({
        id: r.id,
        courseId: r.course_id,
        date: r.date,
        strokes: r.strokes,
        putts: r.putts,
        penalties: r.penalties,
        totalStrokes: r.total_strokes,
        playedPar: r.played_par,
        scoreDifferential: parseFloat(r.score_differential),
        notes: r.notes,
        course: courses.find(c => c.id === r.course_id) || { name: 'Cancha Desconocida', par: 72, holesPar: Array(18).fill(4) }
      }));
      
    } catch (err) {
      console.error('Error al cargar desde la base de datos:', err);
      loadLocalDataFallback();
    }
  } else {
    loadLocalDataFallback();
  }

  // Defensive fallback: guarantee every round has an attached course object
  const defaultFallbackCourse = DEFAULT_COURSES.find(c => c.id === 'c-silabrador') || DEFAULT_COURSES[0];
  rounds.forEach(r => {
    if (!r.course || !r.course.holesPar) {
      r.course = courses.find(c => c.id === r.courseId) || DEFAULT_COURSES.find(c => c.id === r.courseId) || defaultFallbackCourse;
    }
  });

  // 1. Ensure Costa & San Isidro Labrador rounds are injected & durations sanitized BEFORE rendering
  ensureCostaRoundsInjected();
  deduplicateRoundsInMemory();
  sanitizeRoundDurations();

  // 2. Render all main views with complete round data
  updateDashboard();
  renderHistoryTable();
  renderCharts();
  populateCourseDropdown();
  populateLiveCourseDropdown();

  // 3. Update Account UI status card
  updateAccountUI();

  // 4. Populate analysis & time evolution
  populateAnalysisCourseDropdown();
  renderHoleAnalysisCharts();
  renderTimeEvolutionChart();

  // 5. Populate Duelos companions
  populateDuelosCompanions();

  // 6. Check active cloud lobbies
  checkActiveCloudLobby();
  reconcileFinishedLobbiesWithRounds();
}

// Non-destructive in-memory deduplication (never deletes from Supabase)
function deduplicateRoundsInMemory() {
  const seenIds = new Set();
  const seenSignatures = new Set();
  rounds = rounds.filter(r => {
    if (!r) return false;
    if (r.id) {
      if (seenIds.has(r.id)) return false;
      seenIds.add(r.id);
    }
    const strokesKey = Array.isArray(r.strokes) ? r.strokes.join(',') : '';
    const sig = `${r.date}|${r.courseId}|${r.totalStrokes}|${strokesKey}`;
    if (seenSignatures.has(sig)) return false;
    seenSignatures.add(sig);
    return true;
  });
}

// Save silent local rolling backup snapshot in localStorage (no UI)
function saveSilentRoundsBackup(reason, roundsList) {
  try {
    const source = Array.isArray(roundsList) ? roundsList : rounds;
    if (!Array.isArray(source) || source.length === 0) return;

    const compactRounds = source.map(r => ({
      id: r.id,
      courseId: r.courseId,
      date: r.date,
      strokes: r.strokes,
      putts: r.putts,
      penalties: r.penalties,
      totalStrokes: r.totalStrokes,
      playedPar: r.playedPar,
      scoreDifferential: r.scoreDifferential,
      notes: r.notes || null
    }));
    const signature = compactRounds.map(r => `${r.id}:${r.totalStrokes}:${(r.notes || '').length}`).join('|');

    const raw = localStorage.getItem('golf_tracker_rounds_backup');
    let history = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(history)) history = [];

    if (history.length > 0 && history[0].signature === signature && reason !== 'before_delete') {
      return;
    }

    history.unshift({
      timestamp: new Date().toISOString(),
      reason: reason || 'auto',
      count: compactRounds.length,
      signature: signature,
      rounds: compactRounds
    });

    if (history.length > 10) {
      history = history.slice(0, 10);
    }

    localStorage.setItem('golf_tracker_rounds_backup', JSON.stringify(history));
  } catch (err) {
    console.warn('Silent backup snapshot skipped:', err);
  }
}

// Save data helper
function saveData(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
  if (key === 'golf_tracker_rounds') {
    saveSilentRoundsBackup('auto_sync', data);
  }
}

// Set up UI Event Listeners

// Toggle full-screen live game mode (hides header & bottom tabs, shows live fixed bar)
function updateLiveTrackerVisibility(isActive) {
  document.body.classList.toggle('live-round-active', !!isActive);
  document.documentElement.classList.toggle('live-round-active', !!isActive);
  const liveBar = document.getElementById('live-bottom-bar');
  if (liveBar) liveBar.style.display = isActive ? 'flex' : 'none';
  const dropdown = document.getElementById('live-more-dropdown');
  if (dropdown && !isActive) dropdown.style.display = 'none';
}

// Timer update function for Live Rounds
function updateLiveTimer() {
  const timerEl = document.getElementById('live-track-timer');
  if (!timerEl || !liveRoundStartTime) return;
  
  const elapsedMs = Date.now() - liveRoundStartTime;
  const hours = Math.floor(elapsedMs / 3600000);
  const minutes = Math.floor((elapsedMs % 3600000) / 60000);
  const seconds = Math.floor((elapsedMs % 60000) / 1000);
  
  let formatted = '';
  if (hours > 0) {
    formatted = String(hours).padStart(2, '0') + ':' + 
                String(minutes).padStart(2, '0') + ':' + 
                String(seconds).padStart(2, '0');
  } else {
    formatted = String(minutes).padStart(2, '0') + ':' + 
                String(seconds).padStart(2, '0');
  }
  timerEl.textContent = formatted;
}

// Helper: Delete round handler
window.promptDeleteRound = async function(roundId) {
  if (confirm('¿Estás seguro de que deseas eliminar esta ronda? Esta acción es irreversible.')) {
    saveSilentRoundsBackup('before_delete', rounds);
    try {
      if (supabaseConnected && supabaseClient && userSession && userSession.user) {
        const { error } = await supabaseClient
          .from('golf_rounds')
          .delete()
          .eq('id', roundId);
        if (error) throw error;
      } else {
        rounds = rounds.filter(r => r.id !== roundId);
        saveData('golf_tracker_rounds', rounds);
      }
      await loadData();
    } catch (err) {
      alert('Error al eliminar ronda: ' + err.message);
    }
  }
};

// Function to start a live round (single player / local / multiplayer fallback)
function startLiveRound() {
  const courseId = document.getElementById('live-course-select').value;
  const course = courses.find(c => c.id === courseId);
  if (!course) {
    alert('Seleccioná una cancha para comenzar.');
    return;
  }

  // If user is connected to cloud, offer multiplayer setup or launch
  if (supabaseConnected && supabaseClient && userSession && userSession.user) {
    createMultiplayerLobby(courseId);
    return;
  }

  // Read current active modality button from the UI
  const activeBtn = document.querySelector('.btn-live-mode.active');
  liveMode = activeBtn ? activeBtn.getAttribute('data-mode') : 'front';

  liveCourse = getCourseForTee(course, liveSelectedTee);
  liveRoundActive = true;
  liveCurrentIndex = 0;
  liveHoleStartTime = Date.now();
  liveHolesDuration = Array(18).fill(0);
  liveFir = Array(18).fill('-');

  // Configure holes list based on modality
  if (liveMode === 'front') {
    liveHolesList = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  } else if (liveMode === 'back') {
    liveHolesList = [9, 10, 11, 12, 13, 14, 15, 16, 17];
  } else {
    liveHolesList = Array.from({length: 18}, (_, i) => i);
  }

  // Reset arrays locally
  liveStrokes = Array(18).fill(0);
  livePutts = Array(18).fill(0);
  livePenalties = Array(18).fill(0);

  // Restore active shots or reset
  const savedShots = localStorage.getItem('golf_tracker_active_shots');
  liveRoundShots = savedShots ? JSON.parse(savedShots) : [];

  liveRoundStartTime = Date.now();
  if (liveTimerInterval) clearInterval(liveTimerInterval);
  liveTimerInterval = setInterval(updateLiveTimer, 1000);
  updateLiveTimer();

  // UI transition
  document.getElementById('live-setup-view').style.display = 'none';
  document.getElementById('live-tracker-view').style.display = 'block';
  updateLiveTrackerVisibility(true);

  renderLiveHole();
  saveLiveRoundState();
}

function setupEventListeners() {
  // Modal toggle listeners
  document.getElementById('btn-open-register').addEventListener('click', () => openModal('modal-register'));
  const btnEmpty = document.getElementById('btn-open-register-empty');
  if (btnEmpty) {
    btnEmpty.addEventListener('click', () => openModal('modal-register'));
  }

  const btnOpenAddCourse = document.getElementById('btn-open-add-course');
  if (btnOpenAddCourse) {
    btnOpenAddCourse.addEventListener('click', () => {
      courseModalReturnTarget = 'register';
      closeModal('modal-register');
      openModal('modal-course');
    });
  }

  const btnLiveOpenAddCourse = document.getElementById('btn-live-open-add-course');
  if (btnLiveOpenAddCourse) {
    btnLiveOpenAddCourse.addEventListener('click', () => {
      courseModalReturnTarget = 'live';
      openModal('modal-course');
    });
  }

  // Modal close buttons
  document.querySelectorAll('[data-close]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const modalId = e.currentTarget.getAttribute('data-close');
      closeModal(modalId);
    });
  });

  // Close modals when clicking overlay
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        closeModal(overlay.id);
      }
    });
  });

    // Change selected course in registration modal
  document.getElementById('reg-course-select').addEventListener('change', (e) => {
    const course = courses.find(c => c.id === e.target.value);
    if (course) {
      activeRegisterStrokes = Array(18).fill(0); // Reset strokes to empty when course changes
      renderScorecardInputs(course);
      updateRegistrationTotals(course);
    }
  });

  // Auto fill pars button
  document.getElementById('btn-autofill-pars').addEventListener('click', () => {
    const courseId = document.getElementById('reg-course-select').value;
    const course = courses.find(c => c.id === courseId);
    if (course) {
      activeRegisterStrokes = [...course.holesPar];
      renderScorecardInputs(course);
      updateRegistrationTotals(course);
    }
  });

  // Chart toggles
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      e.currentTarget.classList.add('active');
      currentChartType = e.currentTarget.getAttribute('data-chart');
      renderCharts();
    });
  });

    // History toggles
  document.querySelectorAll('.history-tab-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.history-tab-btn').forEach(b => b.classList.remove('active'));
      e.currentTarget.classList.add('active');
      currentHistoryTab = e.currentTarget.getAttribute('data-history');
      renderHistoryTable();
    });
  });

  // Main Navigation Toggles
  document.querySelectorAll('.nav-tab').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const tabId = e.currentTarget.getAttribute('data-tab');
      
      // Synchronize active class across both top and bottom nav tabs
      document.querySelectorAll('.nav-tab').forEach(b => {
        b.classList.toggle('active', b.getAttribute('data-tab') === tabId);
      });
      document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));

      const targetPane = document.getElementById('tab-pane-' + tabId);
      if (targetPane) targetPane.classList.add('active');

      if (tabId === 'dashboard') {
        renderCharts(); // Force chart re-rendering/resizing when container becomes visible
      } else if (tabId === 'analysis') {
        populateAnalysisCourseDropdown();
        renderHoleAnalysisCharts();
        renderTimeEvolutionChart();
      }
    });
  });

  // Time analysis filter buttons (9 vs 18 holes)
  const btnTime9 = document.getElementById('btn-time-filter-9');
  const btnTime18 = document.getElementById('btn-time-filter-18');
  if (btnTime9 && btnTime18) {
    btnTime9.addEventListener('click', () => {
      currentTimeHolesFilter = 9;
      btnTime9.classList.add('active');
      btnTime18.classList.remove('active');
      renderTimeEvolutionChart();
    });
    btnTime18.addEventListener('click', () => {
      currentTimeHolesFilter = 18;
      btnTime18.classList.add('active');
      btnTime9.classList.remove('active');
      renderTimeEvolutionChart();
    });
  }

  // Bottom 'Registrar' button opens registration modal
  const btnBottomReg = document.getElementById('btn-bottom-register');
  if (btnBottomReg) {
    btnBottomReg.addEventListener('click', () => openModal('modal-register'));
  }

  // Bottom 'Cuenta' button triggers login / account actions
  const btnBottomAuth = document.getElementById('btn-bottom-auth');
  if (btnBottomAuth) {
    btnBottomAuth.addEventListener('click', () => {
      const authBtn = document.getElementById('btn-auth-action');
      if (authBtn) authBtn.click();
    });
  }

  // Live round finish & cancel event listeners (Top header, Bottom bar & Card body)
  const finishButtons = [
    document.getElementById('btn-top-finish-round'),
    document.getElementById('btn-card-finish-round'),
    document.getElementById('btn-live-bottom-finish'),
    document.getElementById('btn-finish-live-round')
  ];
  finishButtons.forEach(btn => {
    if (btn) btn.addEventListener('click', finishLiveRound);
  });

  const cancelButtons = [
    document.getElementById('btn-top-cancel-round'),
    document.getElementById('btn-card-cancel-round'),
    document.getElementById('btn-cancel-live-round')
  ];
  cancelButtons.forEach(btn => {
    if (btn) btn.addEventListener('click', cancelLiveRound);
  });

  // Form submits
  document.getElementById('form-register-round').addEventListener('submit', handleRegisterRoundSubmit);
  document.getElementById('form-add-course').addEventListener('submit', handleAddCourseSubmit);

  // Toggle Advanced Stats
  document.getElementById('btn-toggle-advanced-stats').addEventListener('click', (e) => {
    showAdvancedStats = !showAdvancedStats;
    e.currentTarget.classList.toggle('active', showAdvancedStats);
    const select = document.getElementById('reg-course-select');
    const course = courses.find(c => c.id === select.value);
    if (course) renderScorecardInputs(course);
  });

  // Open Playing Handicap Calculator
  

  // Calculator Modal logic
  

  
  

  

  // Backup Export
  

  // Backup Import
  

  // Bind tee selection and labels for the selected course.
  const liveCourseSelect = document.getElementById('live-course-select');
  const updateLiveTeeLabels = () => {
    const course = courses.find(c => c.id === (liveCourseSelect && liveCourseSelect.value));
    document.querySelectorAll('.btn-tee-select').forEach(btn => {
      const key = btn.getAttribute('data-tee');
      const fallback = key === 'blue' ? 'Azules' : (key === 'red' ? 'Rojas' : 'Blancas');
      const name = (course && course.tees && course.tees[key] && course.tees[key].name) || fallback;
      const dot = btn.querySelector('.tee-dot');
      btn.textContent = '';
      if (dot) btn.appendChild(dot);
      btn.appendChild(document.createTextNode(' ' + name));
    });
  };
  document.querySelectorAll('.btn-tee-select').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.btn-tee-select').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      liveSelectedTee = btn.getAttribute('data-tee') || 'white';
      if (liveRoundActive && liveCourse) {
        liveCourse = getCourseForTee(courses.find(c => c.id === liveCourse.id) || liveCourse, liveSelectedTee);
        renderLiveHole();
      }
    });
  });
  if (liveCourseSelect) liveCourseSelect.addEventListener('change', updateLiveTeeLabels);
  updateLiveTeeLabels();

  // Live Round Mode Selector Toggles
  document.querySelectorAll('.btn-live-mode').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.btn-live-mode').forEach(b => b.classList.remove('active'));
      e.currentTarget.classList.add('active');
      liveMode = e.currentTarget.getAttribute('data-mode');
    });
  });

  // Bind segment toggles for setup view
  const tabCreate = document.getElementById('tab-btn-create-game');
  const tabJoin = document.getElementById('tab-btn-join-game');
  const panelCreate = document.getElementById('panel-create-game');
  const panelJoin = document.getElementById('panel-join-game');

  if (tabCreate && tabJoin && panelCreate && panelJoin) {
    tabCreate.addEventListener('click', () => {
      tabCreate.classList.add('active');
      tabCreate.style.color = '#fff';
      tabCreate.style.backgroundColor = 'var(--border-color)';
      
      tabJoin.classList.remove('active');
      tabJoin.style.color = 'var(--text-muted)';
      tabJoin.style.backgroundColor = 'transparent';
      
      panelCreate.style.display = 'flex';
      panelJoin.style.display = 'none';
    });

    tabJoin.addEventListener('click', () => {
      tabJoin.classList.add('active');
      tabJoin.style.color = '#fff';
      tabJoin.style.backgroundColor = 'var(--border-color)';
      
      tabCreate.classList.remove('active');
      tabCreate.style.color = 'var(--text-muted)';
      tabCreate.style.backgroundColor = 'transparent';
      
      panelCreate.style.display = 'none';
      panelJoin.style.display = 'flex';
    });
  }

  // Start Live Round
  document.getElementById('btn-start-live-round').addEventListener('click', startLiveRound);
  document.getElementById('btn-start-multiplayer-round').addEventListener('click', startMultiplayerRoundSetup);
  document.getElementById('btn-live-share-lobby').addEventListener('click', shareLobbyInvite);

  // Detailed Course & Hole Analysis Event Listeners
  const analysisCourseSelect = document.getElementById('analysis-course-select');
  const analysisNineSelect = document.getElementById('analysis-nine-select');
  
  if (analysisCourseSelect) {
    analysisCourseSelect.addEventListener('change', () => {
      const courseId = analysisCourseSelect.value;
      if (courseId) {
        renderHoleAnalysisCharts();
      } else {
        document.getElementById('course-analysis-content').style.display = 'none';
        document.getElementById('course-analysis-empty').style.display = 'block';
        document.getElementById('course-analysis-empty').querySelector('p').textContent = 'Seleccioná una cancha para analizar tu rendimiento por hoyo.';
      }
    });
  }

  if (analysisNineSelect) {
    analysisNineSelect.addEventListener('change', () => {
      renderHoleAnalysisCharts();
    });
  }

  // GPS Shot Tracker Event Listeners
  const btnStartGpsShot = document.getElementById('btn-gps-start-shot');
  const btnFinishGpsShot = document.getElementById('btn-gps-finish-shot');
  const btnCancelGpsShot = document.getElementById('btn-gps-cancel-shot');
  const btnBannerFinish = document.getElementById('btn-gps-banner-finish');
  const btnBannerCancel = document.getElementById('btn-gps-banner-cancel');

  if (btnStartGpsShot) {
    btnStartGpsShot.addEventListener('click', () => startGpsShotTracking());
  }
  if (btnFinishGpsShot) {
    btnFinishGpsShot.addEventListener('click', finishGpsShotTracking);
  }
  if (btnCancelGpsShot) {
    btnCancelGpsShot.addEventListener('click', cancelGpsShotTracking);
  }
  if (btnBannerFinish) {
    btnBannerFinish.addEventListener('click', finishGpsShotTracking);
  }
  if (btnBannerCancel) {
    btnBannerCancel.addEventListener('click', cancelGpsShotTracking);
  }

  // Club Selector Chips
  document.querySelectorAll('.club-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.club-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      selectedGpsClub = chip.getAttribute('data-club');
      const badge = document.getElementById('gps-modal-active-club-badge');
      if (badge) badge.textContent = 'Palo: ' + selectedGpsClub;
    });
  });

  // Connect to lobby by ID code
  const btnJoinLobbyById = document.getElementById('btn-join-lobby-by-id');
  if (btnJoinLobbyById) {
    btnJoinLobbyById.addEventListener('click', () => {
      if (!supabaseConnected || !supabaseClient) {
        alert('Iniciá sesión en la nube para poder unirte a la ronda de un amigo.');
        return;
      }
      const inputEl = document.getElementById('join-lobby-input-id');
      let code = inputEl ? inputEl.value.trim().toUpperCase() : '';
      if (!code) {
        alert('Ingresá el código de la partida.');
        return;
      }
      if (code.length === 4 && !code.startsWith('G-')) {
        code = 'G-' + code;
      }
      joinMultiplayerLobby(code);
    });
  }

  // Live 18-Holes Nine Toggle Tabs
  const btnLiveNineFront = document.getElementById('btn-live-nine-front');
  if (btnLiveNineFront) {
    btnLiveNineFront.addEventListener('click', () => {
      live18ActiveNine = 'front';
      renderLiveHolesTopStrip();
    });
  }
  const btnLiveNineBack = document.getElementById('btn-live-nine-back');
  if (btnLiveNineBack) {
    btnLiveNineBack.addEventListener('click', () => {
      live18ActiveNine = 'back';
      renderLiveHolesTopStrip();
    });
  }

  // Live Navigation & Adjustments
  document.getElementById('btn-live-prev-hole').addEventListener('click', () => {
    if (liveCurrentIndex > 0) {
      const prevIdx = liveHolesList[liveCurrentIndex];
      if (liveHoleStartTime) {
        liveHolesDuration[prevIdx] += (Date.now() - liveHoleStartTime);
      }
      liveHoleStartTime = Date.now();

      liveCurrentIndex--;
      renderLiveHole();
      saveLiveRoundState();
    }
  });

  document.getElementById('btn-live-next-hole').addEventListener('click', () => {
    if (liveCurrentIndex < liveHolesList.length - 1) {
      const prevIdx = liveHolesList[liveCurrentIndex];
      if (liveHoleStartTime) {
        liveHolesDuration[prevIdx] += (Date.now() - liveHoleStartTime);
      }
      liveHoleStartTime = Date.now();

      liveCurrentIndex++;
      renderLiveHole();
      saveLiveRoundState();
    } else if (liveCurrentIndex === liveHolesList.length - 1) {
      // In last hole, button is "Terminar ✓" -> finish round
      finishLiveRound();
    }
  });

  // Adjust Live Stroke
  document.getElementById('btn-live-stroke-dec').addEventListener('click', () => {
    if (!isMyLiveScorecardActive()) return;
    const idx = liveHolesList[liveCurrentIndex];
    if (liveStrokes[idx] > 0) {
      liveStrokes[idx]--;
      updateCurrentHoleDisplay();
      saveLiveRoundState();
      scheduleLobbyDatabaseUpdate();
    }
  });

  document.getElementById('btn-live-stroke-inc').addEventListener('click', () => {
    if (!isMyLiveScorecardActive()) return;
    const idx = liveHolesList[liveCurrentIndex];
    liveStrokes[idx]++;
    updateCurrentHoleDisplay();
    saveLiveRoundState();
    scheduleLobbyDatabaseUpdate();
  });

  // Adjust Live Putt
  document.getElementById('btn-live-putt-dec').addEventListener('click', () => {
    if (!isMyLiveScorecardActive()) return;
    const idx = liveHolesList[liveCurrentIndex];
    if (livePutts[idx] > 0) {
      livePutts[idx]--;
      updateCurrentHoleDisplay();
      saveLiveRoundState();
      scheduleLobbyDatabaseUpdate();
    }
  });

  document.getElementById('btn-live-putt-inc').addEventListener('click', () => {
    if (!isMyLiveScorecardActive()) return;
    const idx = liveHolesList[liveCurrentIndex];
    livePutts[idx]++;
    updateCurrentHoleDisplay();
    saveLiveRoundState();
    scheduleLobbyDatabaseUpdate();
  });

  // Adjust Live Penalty
  document.getElementById('btn-live-penalty-dec').addEventListener('click', () => {
    if (!isMyLiveScorecardActive()) return;
    const idx = liveHolesList[liveCurrentIndex];
    if (livePenalties[idx] > 0) {
      livePenalties[idx]--;
      updateCurrentHoleDisplay();
      saveLiveRoundState();
      scheduleLobbyDatabaseUpdate();
    }
  });

  document.getElementById('btn-live-penalty-inc').addEventListener('click', () => {
    if (!isMyLiveScorecardActive()) return;
    const idx = liveHolesList[liveCurrentIndex];
    livePenalties[idx]++;
    updateCurrentHoleDisplay();
    saveLiveRoundState();
    scheduleLobbyDatabaseUpdate();
  });

  // End / Cancel Live Round
  document.getElementById('btn-cancel-live-round').addEventListener('click', cancelLiveRound);
  document.getElementById('btn-finish-live-round').addEventListener('click', finishLiveRound);

  const btnReturnMyCard = document.getElementById('btn-return-my-card');
  if (btnReturnMyCard) {
    btnReturnMyCard.addEventListener('click', returnToMyLiveScorecard);
  }

  

  // Modalidad Selector Toggles
  document.querySelectorAll('.btn-modalidad').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.btn-modalidad').forEach(b => b.classList.remove('active'));
      e.currentTarget.classList.add('active');
      activeRoundMode = e.currentTarget.getAttribute('data-mode');
      
      const select = document.getElementById('reg-course-select');
      const course = courses.find(c => c.id === select.value);
      if (course) {
        // Clear strokes for unselected nine holes
        if (activeRoundMode === 'front') {
          for (let i = 9; i < 18; i++) {
            activeRegisterStrokes[i] = 0;
            activeRegisterPenalties[i] = 0;
          }
        } else if (activeRoundMode === 'back') {
          for (let i = 0; i < 9; i++) {
            activeRegisterStrokes[i] = 0;
            activeRegisterPenalties[i] = 0;
          }
        }
        renderScorecardInputs(course);
        updateRegistrationTotals(course);
      }
    });
  });

  // 18 Holes Segment Selector Toggles in Register Modal
  document.querySelectorAll('.btn-reg-tab').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.btn-reg-tab').forEach(b => b.classList.remove('active'));
      e.currentTarget.classList.add('active');
      const viewNine = e.currentTarget.getAttribute('data-nine');
      const frontContainer = document.getElementById('front-nine-container');
      const backContainer = document.getElementById('back-nine-container');
      if (frontContainer) frontContainer.style.display = (viewNine === 'front' || viewNine === 'all') ? 'block' : 'none';
      if (backContainer) backContainer.style.display = (viewNine === 'back' || viewNine === 'all') ? 'block' : 'none';
    });
  });

  // Custom pars grid quick template buttons
  document.querySelectorAll('[data-template]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const template = e.currentTarget.getAttribute('data-template');
      let pars = Array(18).fill(4);
      if (template === '72') {
        pars = [4, 4, 3, 5, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 5, 4];
      } else if (template === '71') {
        pars = [4, 4, 3, 5, 4, 4, 3, 4, 4, 4, 4, 3, 5, 4, 4, 3, 5, 4];
      } else if (template === '70') {
        pars = [4, 3, 4, 4, 5, 3, 4, 4, 4, 4, 3, 4, 4, 5, 3, 4, 4, 4];
      }
      activeCustomCoursePars = pars;
      renderCustomParsGrid();
      updateCustomCourseParDisplay();
    });
  });



  // Trigger Auth Actions Button (Login/Logout)
  document.getElementById('btn-auth-action').addEventListener('click', async () => {
    if (userSession) {
      if (confirm('¿Deseas cerrar la sesión? Volverás a ver tus datos locales.')) {
        await supabaseClient.auth.signOut();
        alert('Sesión cerrada.');
      }
    } else {
      const errMsgEl = document.getElementById('auth-error-msg');
      if (errMsgEl) errMsgEl.style.display = 'none';
      openModal('modal-auth');
    }
  });

  // Toggle Login/Register Mode
  const linkToggleAuth = document.getElementById('link-toggle-auth');
  const authTitle = document.getElementById('auth-modal-title');
  const authSubtitle = document.getElementById('auth-modal-subtitle');
  const authSubmitBtn = document.getElementById('btn-auth-submit');

  linkToggleAuth.addEventListener('click', (e) => {
    e.preventDefault();
    const errMsgEl = document.getElementById('auth-error-msg');
    if (errMsgEl) errMsgEl.style.display = 'none';
    isSignUpMode = !isSignUpMode;
    if (isSignUpMode) {
      authTitle.textContent = '🔐 Registrarse';
      authSubtitle.textContent = 'Creá una cuenta para empezar a sincronizar tus scorecards.';
      authSubmitBtn.textContent = 'Crear Cuenta';
      linkToggleAuth.textContent = '¿Ya tenés cuenta? Iniciá sesión';
    } else {
      authTitle.textContent = '🔐 Iniciar Sesión';
      authSubtitle.textContent = 'Iniciá sesión para sincronizar tus scorecards en la nube.';
      authSubmitBtn.textContent = 'Iniciar Sesión';
      linkToggleAuth.textContent = '¿No tenés cuenta? Registrate gratis';
    }
  });

  // Handle Authentication Submit Form
  document.getElementById('form-auth').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errMsgEl = document.getElementById('auth-error-msg');
    if (errMsgEl) errMsgEl.style.display = 'none';

    if (!supabaseConnected || !supabaseClient) {
      alert('Primero debés configurar la conexión a Supabase.');
      return;
    }

    const email = document.getElementById('auth-email').value.trim();
    const password = document.getElementById('auth-password').value;

    authSubmitBtn.disabled = true;
    authSubmitBtn.textContent = isSignUpMode ? 'Registrando...' : 'Ingresando...';

    try {
      if (isSignUpMode) {
        const { error } = await supabaseClient.auth.signUp({ email, password });
        if (error) throw error;
        alert('¡Registro exitoso! Ya podés iniciar sesión con tus credenciales.');
        isSignUpMode = false;
        authTitle.textContent = '🔐 Iniciar Sesión';
        authSubtitle.textContent = 'Iniciá sesión para sincronizar tus scorecards en la nube.';
        authSubmitBtn.textContent = 'Iniciar Sesión';
        linkToggleAuth.textContent = '¿No tenés cuenta? Registrate gratis';
      } else {
        const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
        if (error) throw error;
        closeModal('modal-auth');
      }
    } catch (err) {
      console.error('Error de autenticación Supabase:', err);
      if (errMsgEl) {
        errMsgEl.textContent = err.message || JSON.stringify(err);
        errMsgEl.style.display = 'block';
      } else {
        alert('Error de Autenticación: ' + err.message);
      }
    } finally {
      authSubmitBtn.disabled = false;
      authSubmitBtn.textContent = isSignUpMode ? 'Crear Cuenta' : 'Iniciar Sesión';
    }
  });


}

// Modal open/close helpers
function openModal(id) {
  const modal = document.getElementById(id);
  modal.classList.add('active');

  if (id === 'modal-register') {
    // Populate course dropdown
    populateCourseDropdown();
    // Default date to today
    document.getElementById('reg-date').value = new Date().toISOString().split('T')[0];
    
    // Auto-select first course in list
        if (courses.length > 0) {
      const firstCourseId = courses[0].id;
      document.getElementById('reg-course-select').value = firstCourseId;
      const course = courses.find(c => c.id === firstCourseId);
      activeRegisterStrokes = Array(18).fill(0); // Start with 0 (unplayed / '-')
      activeRegisterFir = Array(18).fill('-');
      renderScorecardInputs(course);
      updateRegistrationTotals(course);
    }
  } else if (id === 'modal-course') {
    activeCustomCoursePars = Array(18).fill(4);
    renderCustomParsGrid();
    updateCustomCourseParDisplay();
  }
}

function closeModal(id) {
  document.getElementById(id).classList.remove('active');
  if (id === 'modal-register') {
    editingRoundId = null;
    const titleEl = document.getElementById('modal-register').querySelector('.modal-title');
    if (titleEl) titleEl.textContent = 'Registrar Salida';
    const submitBtn = document.getElementById('modal-register').querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.textContent = 'Registrar Salida';
  }
}

// Populate course selector in registration modal
function populateCourseDropdown() {
  const select = document.getElementById('reg-course-select');
  select.innerHTML = '';
  courses.forEach(course => {
    const opt = document.createElement('option');
    opt.value = course.id;
    opt.textContent = course.name;
    select.appendChild(opt);
  });
}

function populateLiveCourseDropdown() {
  const select = document.getElementById('live-course-select');
  if (!select) return;
  select.innerHTML = '';
  courses.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.textContent = c.name;
    select.appendChild(opt);
  });
}

// Render dynamic inputs in Registration scorecard
function renderScorecardInputs(course) {
  const frontGrid = document.getElementById('front-holes-grid');
  const backGrid = document.getElementById('back-holes-grid');
  
  frontGrid.innerHTML = '';
  backGrid.innerHTML = '';

    for (let i = 0; i < 18; i++) {
    const holeNum = i + 1;
    const par = course.holesPar[i] || 4;
    const strokes = activeRegisterStrokes[i] || 0; // Default to 0 (unplayed)
    activeRegisterStrokes[i] = strokes;

    const holeBox = document.createElement('div');
    holeBox.className = 'hole-box';
    updateHoleBoxColor(holeBox, strokes, par);

    let extraStatsHtml = '';
    if (showAdvancedStats && strokes > 0) {
      extraStatsHtml = '<div class="hole-extra-stats">' +
        '  <div class="putts-control">' +
        '    <button type="button" class="putts-btn" onclick="adjustHolePutts(' + i + ', -1)">&minus;</button>' +
        '    <input type="text" class="putts-input" id="reg-putts-h' + i + '" value="' + activeRegisterPutts[i] + '">' +
        '    <button type="button" class="putts-btn" onclick="adjustHolePutts(' + i + ', 1)">&plus;</button>' +
        '    <span style="font-size: 0.55rem; color: var(--text-muted); font-weight: bold; margin-left: 0.1rem;">P</span>' +
        '  </div>' +
        '  <div class="putts-control">' +
        '    <button type="button" class="putts-btn" onclick="adjustHolePenalty(' + i + ', -1)">&minus;</button>' +
        '    <input type="text" class="putts-input" id="reg-penalties-h' + i + '" value="' + (activeRegisterPenalties[i] || 0) + '">' +
        '    <button type="button" class="putts-btn" onclick="adjustHolePenalty(' + i + ', 1)">&plus;</button>' +
        '    <span style="font-size: 0.55rem; color: var(--text-muted); font-weight: bold; margin-left: 0.1rem;">M</span>' +
        '  </div>' +
        '</div>';
    }

    let relClass = '';
    let relText = '';
    if (strokes > 0) {
      const diff = strokes - par;
      if (diff === 0) {
        relText = '(E)';
        relClass = 'rel-even';
      } else if (diff > 0) {
        relText = '(+' + diff + ')';
        relClass = 'rel-over';
      } else {
        relText = '(' + diff + ')';
        relClass = 'rel-under';
      }
    }

    holeBox.innerHTML = 
      '<div class="hole-box-header">' +
      '  <span class="hole-num-badge">H' + holeNum + '</span>' +
      '  <span class="hole-par-badge">Par ' + par + '</span>' +
      '</div>' +
      '<div class="hole-controls">' +
      '  <button type="button" class="hole-btn" onclick="adjustHoleStroke(' + i + ', -1)">&minus;</button>' +
      '  <input type="text" class="hole-input" id="reg-strokes-h' + i + '" value="' + (strokes === 0 ? '-' : strokes) + '" readonly>' +
      '  <button type="button" class="hole-btn" onclick="adjustHoleStroke(' + i + ', 1)">&plus;</button>' +
      '</div>' +
      (relText ? '<span class="hole-rel-pill ' + relClass + '" id="reg-rel-h' + i + '">' + relText + '</span>' : '<span class="hole-rel-pill" id="reg-rel-h' + i + '" style="display:none;"></span>') +
      extraStatsHtml;

    if (i < 9) {
      frontGrid.appendChild(holeBox);
    } else {
      backGrid.appendChild(holeBox);
    }
  }

  // Segment toggle and visibility handling
  const toggleBar = document.getElementById('reg-nine-toggle-bar');
  const frontContainer = document.getElementById('front-nine-container');
  const backContainer = document.getElementById('back-nine-container');

  if (activeRoundMode === 'full') {
    if (toggleBar) toggleBar.style.display = 'flex';
    const activeNineBtn = toggleBar ? toggleBar.querySelector('.btn-reg-tab.active') : null;
    const viewNine = activeNineBtn ? activeNineBtn.getAttribute('data-nine') : 'front';
    if (frontContainer) frontContainer.style.display = (viewNine === 'front' || viewNine === 'all') ? 'block' : 'none';
    if (backContainer) backContainer.style.display = (viewNine === 'back' || viewNine === 'all') ? 'block' : 'none';
  } else {
    if (toggleBar) toggleBar.style.display = 'none';
    if (frontContainer) frontContainer.style.display = (activeRoundMode === 'front') ? 'block' : 'none';
    if (backContainer) backContainer.style.display = (activeRoundMode === 'back') ? 'block' : 'none';
  }
}

// Adjust single hole putts
window.adjustHolePutts = function(index, amount) {
  const select = document.getElementById('reg-course-select');
  const course = courses.find(c => c.id === select.value);
  if (!course) return;

  const currentPutts = activeRegisterPutts[index] || 2;
  const newPutts = Math.max(0, currentPutts + amount);
  activeRegisterPutts[index] = newPutts;

  const input = document.getElementById('reg-putts-h' + index);
  if (input) input.value = newPutts;
};

// Adjust single hole penalty
window.adjustHolePenalty = function(index, amount) {
  const select = document.getElementById('reg-course-select');
  const course = courses.find(c => c.id === select.value);
  if (!course) return;

  const currentPenalties = activeRegisterPenalties[index] || 0;
  const newPenalties = Math.max(0, currentPenalties + amount);
  activeRegisterPenalties[index] = newPenalties;

  const input = document.getElementById('reg-penalties-h' + index);
  if (input) input.value = newPenalties;
};

// Adjust single hole score
window.adjustHoleStroke = function(index, amount) {
  const select = document.getElementById('reg-course-select');
  const course = courses.find(c => c.id === select.value);
  if (!course) return;

  const currentScore = activeRegisterStrokes[index];
  
  // If starting from 0 (empty) and clicking plus, set it to the hole's par first
  let newScore = currentScore;
  if (currentScore === 0 && amount > 0) {
    newScore = course.holesPar[index];
  } else {
    newScore = Math.max(0, currentScore + amount);
  }
  
  activeRegisterStrokes[index] = newScore;

  // Update input value
  const input = document.getElementById('reg-strokes-h' + index);
  if (input) input.value = newScore === 0 ? '-' : newScore;

  // Update background box color
  const holeBox = input.closest('.hole-box');
  if (holeBox) updateHoleBoxColor(holeBox, newScore, course.holesPar[index]);

  // Update relative score span
  const relSpan = document.getElementById('reg-rel-h' + index);
  if (relSpan) {
    relSpan.className = 'hole-rel';
    if (newScore === 0) {
      relSpan.textContent = '';
    } else {
      const diff = newScore - course.holesPar[index];
      if (diff === 0) {
        relSpan.textContent = '(E)';
        relSpan.classList.add('rel-even');
      } else if (diff > 0) {
        relSpan.textContent = '(+' + diff + ')';
        relSpan.classList.add('rel-over');
      } else {
        relSpan.textContent = '(' + diff + ')';
        relSpan.classList.add('rel-under');
      }
    }
  }

  // Recalculate totals
  updateRegistrationTotals(course);
};

// Help style hole background color relative to par
function updateHoleBoxColor(element, strokes, par) {
  element.classList.remove('hole-birdie', 'hole-eagle', 'hole-bogey', 'hole-double');
  if (strokes === 0) return; // Neutral background for unplayed holes
  const diff = strokes - par;
  if (diff === -1) {
    element.classList.add('hole-birdie');
  } else if (diff <= -2) {
    element.classList.add('hole-eagle');
  } else if (diff === 1) {
    element.classList.add('hole-bogey');
  } else if (diff >= 2) {
    element.classList.add('hole-double');
  }
}

// Update scorecard totals in registration modal
function updateRegistrationTotals(course) {
  const frontStrokesList = activeRegisterStrokes.slice(0, 9);
  const backStrokesList = activeRegisterStrokes.slice(9, 18);

  const frontPenaltiesList = activeRegisterPenalties.slice(0, 9);
  const backPenaltiesList = activeRegisterPenalties.slice(9, 18);

  const frontStrokes = frontStrokesList.filter(s => s > 0).reduce((sum, v, idx) => sum + v + (frontPenaltiesList[idx] || 0), 0);
  const backStrokes = backStrokesList.filter(s => s > 0).reduce((sum, v, idx) => sum + v + (backPenaltiesList[idx] || 0), 0);
  const totalStrokes = frontStrokes + backStrokes;

  // Only sum the par of holes that were actually played
  const frontPar = course.holesPar.slice(0, 9).reduce((sum, p, idx) => sum + (frontStrokesList[idx] > 0 ? p : 0), 0);
  const backPar = course.holesPar.slice(9, 18).reduce((sum, p, idx) => sum + (backStrokesList[idx] > 0 ? p : 0), 0);
  const totalPar = frontPar + backPar;

  document.getElementById('front-summary-label').textContent = 'Par: ' + frontPar + ' | Golpes: ' + frontStrokes;
  document.getElementById('back-summary-label').textContent = 'Par: ' + backPar + ' | Golpes: ' + backStrokes;
  
  document.getElementById('summary-total-par').textContent = totalPar;
  document.getElementById('summary-total-strokes').textContent = totalStrokes;

  const scoreLabel = document.getElementById('summary-relative-score');
  scoreLabel.className = 'stat-val';

  if (totalPar === 0) {
    scoreLabel.textContent = '-';
  } else {
    const diff = totalStrokes - totalPar;
    if (diff === 0) {
      scoreLabel.textContent = 'E';
      scoreLabel.classList.add('text-amber');
    } else if (diff > 0) {
      scoreLabel.textContent = '+' + diff;
      scoreLabel.classList.add('text-red');
    } else {
      scoreLabel.textContent = diff;
      scoreLabel.classList.add('text-emerald');
    }
  }
}

// Render configuration pars grid for custom courses
function renderCustomParsGrid() {
  const grid = document.getElementById('course-pars-grid');
  grid.innerHTML = '';

  for (let i = 0; i < 18; i++) {
    const holeNum = i + 1;
    const currentPar = activeCustomCoursePars[i] || 4;

    const selectBox = document.createElement('div');
    selectBox.className = 'par-select-box';
    selectBox.innerHTML = '<span class="par-select-label">Hoyo ' + holeNum + '</span>' +
      '<div class="par-select-options">' +
      '  <button type="button" class="par-option-btn' + (currentPar === 3 ? ' active' : '') + '" onclick="setCustomHolePar(' + i + ', 3)">3</button>' +
      '  <button type="button" class="par-option-btn' + (currentPar === 4 ? ' active' : '') + '" onclick="setCustomHolePar(' + i + ', 4)">4</button>' +
      '  <button type="button" class="par-option-btn' + (currentPar === 5 ? ' active' : '') + '" onclick="setCustomHolePar(' + i + ', 5)">5</button>' +
      '</div>';
    grid.appendChild(selectBox);
  }
}

window.setCustomHolePar = function(index, parValue) {
  activeCustomCoursePars[index] = parValue;
  renderCustomParsGrid();
  updateCustomCourseParDisplay();
};

function updateCustomCourseParDisplay() {
  const total = activeCustomCoursePars.reduce((sum, v) => sum + v, 0);
  document.getElementById('course-par-display').textContent = total;
}

// Calculate handicap metrics and WHS
function updateDashboard() {
  // Sort rounds chronologically descending (newest first) for accurate calculations
  rounds.sort((a, b) => new Date(b.date) - new Date(a.date));

  const totalRounds = rounds.length;
  document.getElementById('val-rounds').textContent = totalRounds;
  document.getElementById('footer-rounds').textContent = totalRounds > 0 ? ('Desde el ' + formatDate(rounds[totalRounds - 1].date)) : 'No hay registros';

  if (totalRounds === 0) {
    document.getElementById('val-hcp').textContent = 'N/A';
    document.getElementById('footer-hcp').textContent = 'Ingresá salidas para calcular';
    document.getElementById('val-best').textContent = 'N/A';
    document.getElementById('footer-best').textContent = '-';
    document.getElementById('val-avg').textContent = 'N/A';
    return;
  }

    // 1. Promedio golpes (calculated strictly on a 9-Hole basis for intuitive reference)
  let nineHoleSegments = [];
  rounds.forEach(r => {
    const front = r.strokes.slice(0, 9);
    const back = r.strokes.slice(9, 18);
    const frontPlayed = front.filter(s => s > 0).length === 9;
    const backPlayed = back.filter(s => s > 0).length === 9;
    
    if (frontPlayed) nineHoleSegments.push(front.reduce((a, b) => a + b, 0));
    if (backPlayed) nineHoleSegments.push(back.reduce((a, b) => a + b, 0));
  });

  const avg9 = nineHoleSegments.length > 0
    ? (nineHoleSegments.reduce((a, b) => a + b, 0) / nineHoleSegments.length).toFixed(1)
    : 'N/A';
  document.getElementById('val-avg').textContent = avg9;

  // 2. Mejor ronda (lowest completed 9-hole segment across all rounds)
  let best9 = Infinity;
  let best9Course = '-';
  let best9Diff = 0;
  
  rounds.forEach(r => {
    const front = r.strokes.slice(0, 9);
    const back = r.strokes.slice(9, 18);
    const frontPlayed = front.filter(s => s > 0).length === 9;
    const backPlayed = back.filter(s => s > 0).length === 9;
    
    const courseNameShort = (r.course && r.course.name ? r.course.name : 'Cancha').split(' - ')[0];
    const holesPar = (r.course && r.course.holesPar) ? r.course.holesPar : Array(18).fill(4);

    if (frontPlayed) {
      const sum = front.reduce((a, b) => a + b, 0);
      const par = holesPar.slice(0, 9).reduce((a, b) => a + b, 0);
      if (sum < best9) {
        best9 = sum;
        best9Course = courseNameShort + ' (Ida)';
        best9Diff = sum - par;
      }
    }
    if (backPlayed) {
      const sum = back.reduce((a, b) => a + b, 0);
      const par = holesPar.slice(9, 18).reduce((a, b) => a + b, 0);
      if (sum < best9) {
        best9 = sum;
        best9Course = courseNameShort + ' (Vta)';
        best9Diff = sum - par;
      }
    }
  });

  if (best9 !== Infinity) {
    const relativeScoreText = best9Diff === 0 ? 'E' : (best9Diff > 0 ? '+' + best9Diff : best9Diff);
    document.getElementById('val-best').textContent = best9;
    document.getElementById('footer-best').textContent = best9Course + ' (' + relativeScoreText + ')';
  } else {
    document.getElementById('val-best').textContent = 'N/A';
    document.getElementById('footer-best').textContent = 'Mín. 1 salida de 9H';
  }

  // 3. Handicap Index (WHS) - Only use rounds with at least 9 holes completed
  const validHcpRounds = rounds.filter(r => r.strokes.filter(s => s > 0).length >= 9);
  const recent20 = validHcpRounds.slice(0, 20);
  const n = recent20.length;
  const sortedDiffs = recent20.map(r => r.scoreDifferential).sort((a, b) => a - b);

  let numToUse = 1;
  let adjustment = 0;

  if (n >= 20) { numToUse = 8; }
  else if (n === 19) { numToUse = 7; }
  else if (n >= 17) { numToUse = 6; }
  else if (n >= 15) { numToUse = 5; }
  else if (n >= 12) { numToUse = 4; }
  else if (n >= 9) { numToUse = 3; }
  else if (n >= 7) { numToUse = 2; }
  else if (n === 6) { numToUse = 2; adjustment = -1.0; }
  else if (n === 5) { numToUse = 1; }
  else if (n === 4) { numToUse = 1; adjustment = -1.0; }
  else if (n === 3) { numToUse = 1; adjustment = -2.0; }
  else {
    numToUse = n;
  }

  if (n === 0) {
    document.getElementById('val-hcp').textContent = 'N/A';
    document.getElementById('footer-hcp').textContent = 'Mín. 3 rondas >= 9 hoyos (actual: 0)';
  } else {
    const bestDiffs = sortedDiffs.slice(0, numToUse);
    const sum = bestDiffs.reduce((a, b) => a + b, 0);
    let indexVal = (sum / numToUse) + adjustment;

    if (indexVal > 54.0) indexVal = 54.0;
    if (indexVal < -10.0) indexVal = -10.0;

    const finalHcp = Math.round(indexVal * 10) / 10;
    document.getElementById('val-hcp').textContent = finalHcp.toFixed(1);
    
    if (n < 3) {
      document.getElementById('footer-hcp').textContent = 'Mín. 3 rondas >= 9 hoyos (actual: ' + n + ')';
    } else {
      document.getElementById('footer-hcp').textContent = 'Calculado con las mejores ' + numToUse + ' de ' + n + ' rondas';
    }
  }
}

// Render Rounds History Cards

// Helper: Parse companion scores from round notes
function getCompanionsFromRound(round) {
  if (!round || !round.notes) return [];
  const compMatch = round.notes.match(/Compa(?:ñ|\uFFFD|n)?eros:\s*([^|]+)/i);
  if (!compMatch) return [];
  
  const text = compMatch[1].trim();
  const pattern = /([^,()[\]]+(?:\([^)]*\))?)\s*\(([^)]+)\)\s*(?:\[H:([0-9,]+)\])?/g;
  const companions = [];
  let m;
  while ((m = pattern.exec(text)) !== null) {
    const name = m[1].trim();
    const summary = m[2].trim();
    let holeScores = m[3] ? m[3].split(',').map(s => parseInt(s, 10) || 0) : [];
    
    // Ensure holeScores maps correctly to the 18 holes of the course:
    // If holeScores has 9 elements and the user played on the back nine (holes 9-17), shift to back nine
    if (holeScores.length === 9 && round && round.strokes) {
      const isBackNine = round.strokes.slice(0, 9).every(s => s === 0) && round.strokes.slice(9, 18).some(s => s > 0);
      if (isBackNine) {
        holeScores = Array(9).fill(0).concat(holeScores);
      } else {
        holeScores = holeScores.concat(Array(9).fill(0));
      }
    } else if (holeScores.length > 0 && holeScores.length < 18) {
      while (holeScores.length < 18) holeScores.push(0);
    }

    companions.push({
      name: name,
      summary: summary,
      scores: holeScores
    });
  }
  return companions;
}

// Helper: Sanitize anomalous round durations (e.g. 9 hours left open -> 2h 20m)
// Helper: Sanitize anomalous round durations & synthesize missing hole times
function sanitizeRoundDurations() {
  let modified = false;
  rounds.forEach(r => {
    if (!r.notes) return;

    // 1. Sanitize anomalous durations (e.g. 9 hours left open -> 2h 20m)
    if (
      r.notes.includes('Duración: 9') || 
      r.notes.includes('Duracion: 9') || 
      r.notes.includes('Duraci?n: 9') || 
      r.notes.includes('Duración: 8h') || 
      r.notes.includes('Duración: 9h') || 
      r.notes.includes('Duración: 10h') || 
      r.notes.includes('9.10m') || 
      r.notes.includes('9h 10m') ||
      r.notes.includes('9h 0m')
    ) {
      r.notes = r.notes.replace(/Duraci(?:ó|o|\?)n:\s*[0-9]+(?:\.[0-9]+m|[hm\s0-9]+)/i, 'Duración: 2h 20m');
      modified = true;
      if (supabaseConnected && supabaseClient && userSession && userSession.user && r.id) {
        supabaseClient.from('golf_rounds').update({ notes: r.notes }).eq('id', r.id).then(() => {});
      }
    }

    // 2. Synthesize hole times if duration exists but "Hoyos: " is missing
    if (!r.notes.includes('Hoyos:') && (r.notes.includes('Duración:') || r.notes.includes('Duracion:') || r.notes.includes('Duraci?n:'))) {
      const totalMins = parseRoundDurationMinutes(r.notes);
      if (totalMins && totalMins > 0) {
        const playedCount = r.strokes ? r.strokes.filter(s => s > 0).length : 0;
        if (playedCount > 0) {
          const pars = (r.course && r.course.holesPar) ? r.course.holesPar : Array(18).fill(4);
          let sumPar = 0;
          r.strokes.forEach((s, idx) => {
            if (s > 0) sumPar += (pars[idx] || 4);
          });
          if (sumPar === 0) sumPar = playedCount * 4;

          const timesList = Array(18).fill('-');
          let allocatedMins = 0;
          const playedIndices = [];
          r.strokes.forEach((s, idx) => {
            if (s > 0) playedIndices.push(idx);
          });

          playedIndices.forEach((idx, i) => {
            if (i === playedIndices.length - 1) {
              const rem = Math.max(1, totalMins - allocatedMins);
              timesList[idx] = rem + 'm';
            } else {
              const hPar = pars[idx] || 4;
              const hMins = Math.max(1, Math.round(totalMins * (hPar / sumPar)));
              allocatedMins += hMins;
              timesList[idx] = hMins + 'm';
            }
          });

          r.notes += ' | Hoyos: ' + timesList.join(',');
          modified = true;
          if (supabaseConnected && supabaseClient && userSession && userSession.user && r.id) {
            supabaseClient.from('golf_rounds').update({ notes: r.notes }).eq('id', r.id).then(() => {});
          }
        }
      }
    }
  });

  if (modified && (!supabaseConnected || !userSession || !userSession.user)) {
    saveData('golf_tracker_rounds', rounds);
  }
}

function renderHistoryTable() {
  const listContainer = document.getElementById('history-list');
  const emptyMsg = document.getElementById('empty-table-msg');
  if (!listContainer) return;
  
  listContainer.innerHTML = '';

  // Sort rounds chronologically descending (newest first) before rendering
  rounds.sort((a, b) => new Date(b.date) - new Date(a.date));

  if (rounds.length === 0) {
    emptyMsg.style.display = 'flex';
    listContainer.style.display = 'none';
    emptyMsg.querySelector('p').textContent = 'Aún no registraste ninguna salida.';
    return;
  }

  emptyMsg.style.display = 'none';
  listContainer.style.display = 'flex';

  rounds.forEach((round) => {
    const playedHolesCount = round.strokes.filter(s => s > 0).length;
    
    // Count scores breakdown
    let birdies = 0;
    let pars = 0;
    let bogeys = 0;
    let doubles = 0;

    round.strokes.forEach((stroke, idx) => {
      if (stroke > 0) {
        const holesParArr = (round.course && round.course.holesPar) ? round.course.holesPar : Array(18).fill(4);
        const parVal = holesParArr[idx];
        const diff = stroke - parVal;
        if (diff <= -1) birdies++;
        else if (diff === 0) pars++;
        else if (diff === 1) bogeys++;
        else if (diff >= 2) doubles++;
      }
    });

    let pillsHtml = '<div class="row-scores-breakdown" style="justify-content: flex-start;">';
    if (birdies > 0) pillsHtml += '<span class="score-pill pill-birdie" title="' + birdies + ' Birdies / Eagles">' + birdies + '</span>';
    if (pars > 0) pillsHtml += '<span class="score-pill pill-par" title="' + pars + ' Pars">' + pars + '</span>';
    if (bogeys > 0) pillsHtml += '<span class="score-pill pill-bogey" title="' + bogeys + ' Bogeys">' + bogeys + '</span>';
    if (doubles > 0) pillsHtml += '<span class="score-pill pill-double" title="' + doubles + ' Dobles o peor">' + doubles + '</span>';
    pillsHtml += '</div>';

    let playedPar = 0;
    if (round.course && round.course.holesPar && round.strokes) {
      round.strokes.forEach((s, idx) => {
        if (s > 0) playedPar += (round.course.holesPar[idx] || 4);
      });
    }
    if (!playedPar) playedPar = round.playedPar || (round.course ? round.course.par : 72);
    const diff = round.totalStrokes - playedPar;
    let relativeScore = diff === 0 ? 'E' : (diff > 0 ? ('+' + diff) : diff);
    let relativeColor = 'text-amber';
    if (diff > 0) relativeColor = 'text-red';
    if (diff < 0) relativeColor = 'text-emerald';

    const card = document.createElement('div');
    card.className = 'history-card';
    
    // Parse duration from notes if available
    let durationStr = '';
    if (round.notes && round.notes.includes('Duración: ')) {
      durationStr = round.notes.split('Duración: ')[1].split(' | ')[0].trim();
    }

    const companions = getCompanionsFromRound(round);
    const hasCompanions = companions.length > 0;
    const holesLabel = playedHolesCount === 18 ? '18 Hoyos' : `${playedHolesCount} Hoyos`;

    card.innerHTML = `
      <div class="hc-header">
        <div class="hc-course-info">
          <span class="hc-course-name">${round.course.name.split(' - ')[0]}</span>
          <div class="hc-meta-line">
            <span class="hc-date">📅 ${formatDate(round.date)}</span>
            ${durationStr ? `<span class="hc-duration-badge">⏱️ ${durationStr}</span>` : ''}
            <span class="hc-holes-badge">${holesLabel}</span>
          </div>
        </div>
        <div class="hc-score-badge ${relativeColor}">${relativeScore}</div>
      </div>
      
      <div class="hc-stats-grid">
        <div class="hc-stat">
          <span class="hc-stat-label">Golpes</span>
          <span class="hc-stat-val text-white">${round.totalStrokes}</span>
        </div>
        <div class="hc-stat">
          <span class="hc-stat-label">Modalidad</span>
          <span class="hc-stat-val text-white font-bold">${holesLabel}</span>
        </div>
        <div class="hc-stat">
          <span class="hc-stat-label">Par</span>
          <span class="hc-stat-val">${playedPar}</span>
        </div>
        <div class="hc-stat">
          <span class="hc-stat-label">Diff. HCP</span>
          <span class="hc-stat-val text-blue">${round.scoreDifferential.toFixed(1)}</span>
        </div>
      </div>
      
      <div class="hc-pills">
        <span class="hc-stat-label" style="display:none;">Rendimiento</span>
        ${pillsHtml}
      </div>
      
      <div class="hc-actions">
        <button class="btn btn-outline" onclick="viewScorecard('${round.id}')">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
          Ver Detalle
        </button>
        ${hasCompanions ? `
        <button class="btn btn-outline btn-compare-pill" onclick="viewScorecardCompare('${round.id}')">
          👥 Ver vs Compañero
        </button>` : ''}
        <div class="hc-actions-group">
          <button class="btn btn-ghost" onclick="editRound('${round.id}')">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
          </button>
          <button class="btn btn-ghost text-red" onclick="promptDeleteRound('${round.id}')">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
          </button>
        </div>
      </div>
    `;
    
    listContainer.appendChild(card);
  });
}

// Render dynamic charts using Chart.js
const chartDatalabelsPlugin = {
  id: 'chartDatalabels',
  afterDatasetsDraw(chart) {
    const { ctx, chartArea } = chart;
    if (!chartArea) return;
    ctx.save();
    ctx.font = 'bold 9px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    
    chart.data.datasets.forEach((dataset, datasetIdx) => {
      // Exclude helper/reference lines from getting labels
      const lbl = (dataset.label || '').toLowerCase();
      if (lbl.includes('par')) return;
      
      const meta = chart.getDatasetMeta(datasetIdx);
      if (!meta || meta.hidden) return;
      
      meta.data.forEach((element, index) => {
        const val = dataset.data[index];
        if (val === null || val === undefined) return;
        
        const x = element.x;
        const y = element.y;
        if (typeof x !== 'number' || typeof y !== 'number' || isNaN(x) || isNaN(y)) return;
        
        const isDecimalSeries = lbl.includes('handicap') || lbl.includes('diferencial');
        const text = (isDecimalSeries && typeof val === 'number') ? val.toFixed(1) : String(val);
        const textWidth = ctx.measureText(text).width;
        const pillW = textWidth + 8;
        const pillH = 14;
        const pillX = x - pillW / 2;
        
        // If pill would go above chart area, draw BELOW the point instead
        let pillY = y - pillH - 4;
        let textY;
        if (pillY < chartArea.top) {
          pillY = y + 4;
          textY = pillY + pillH - 2;
        } else {
          textY = pillY + pillH - 2;
        }
        
        // Draw rounded pill background
        const r = 3;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
        ctx.beginPath();
        ctx.moveTo(pillX + r, pillY);
        ctx.lineTo(pillX + pillW - r, pillY);
        ctx.quadraticCurveTo(pillX + pillW, pillY, pillX + pillW, pillY + r);
        ctx.lineTo(pillX + pillW, pillY + pillH - r);
        ctx.quadraticCurveTo(pillX + pillW, pillY + pillH, pillX + pillW - r, pillY + pillH);
        ctx.lineTo(pillX + r, pillY + pillH);
        ctx.quadraticCurveTo(pillX, pillY + pillH, pillX, pillY + pillH - r);
        ctx.lineTo(pillX, pillY + r);
        ctx.quadraticCurveTo(pillX, pillY, pillX + r, pillY);
        ctx.closePath();
        ctx.fill();
        
        // Draw text
        ctx.fillStyle = '#ffffff';
        ctx.fillText(text, x, textY);
      });
    });
    ctx.restore();
  }
};

function renderCharts() {
  const canvas = document.getElementById('evolutionChart');
  const emptyMsg = document.getElementById('empty-chart-msg');

  if (rounds.length === 0) {
    emptyMsg.style.display = 'flex';
    canvas.style.display = 'none';
    return;
  }

  emptyMsg.style.display = 'none';
  canvas.style.display = 'block';

  // Sort chronological (oldest first)
  const chronologicalRounds = [...rounds].sort((a, b) => new Date(a.date) - new Date(b.date));
  const labels = chronologicalRounds.map(r => {
    const d = new Date(r.date);
    return d.getUTCDate() + '/' + (d.getUTCMonth() + 1);
  });

  // Calculate chronological running handicap index
  const runningHcps = chronologicalRounds.map((round, index) => {
    const roundsUpToNow = chronologicalRounds.slice(0, index + 1);
    const recentRounds = roundsUpToNow.slice(-20);
    const n = recentRounds.length;
    const sortedDiffs = recentRounds.map(r => r.scoreDifferential).sort((a, b) => a - b);
    
    let numToUse = 1;
    let adjustment = 0;

    if (n >= 20) { numToUse = 8; }
    else if (n === 19) { numToUse = 7; }
    else if (n >= 17) { numToUse = 6; }
    else if (n >= 15) { numToUse = 5; }
    else if (n >= 12) { numToUse = 4; }
    else if (n >= 9) { numToUse = 3; }
    else if (n >= 7) { numToUse = 2; }
    else if (n === 6) { numToUse = 2; adjustment = -1.0; }
    else if (n === 5) { numToUse = 1; }
    else if (n === 4) { numToUse = 1; adjustment = -1.0; }
    else if (n === 3) { numToUse = 1; adjustment = -2.0; }
    else {
      numToUse = n;
    }

    const bestDiffs = sortedDiffs.slice(0, numToUse);
    const sum = bestDiffs.reduce((a, b) => a + b, 0);
    let calculatedIndex = (sum / numToUse) + adjustment;

    if (calculatedIndex > 54.0) calculatedIndex = 54.0;
    if (calculatedIndex < -10.0) calculatedIndex = -10.0;

    return Math.round(calculatedIndex * 10) / 10;
  });

    const differentials = chronologicalRounds.map(r => Math.round(r.scoreDifferential * 10) / 10);
  
  // Plot strokes on a 9-hole equivalent baseline (standard Par 36)
  const strokes = chronologicalRounds.map(r => {
    const playedPar = r.playedPar || r.course.par;
    const playedHolesCount = r.strokes.filter(s => s > 0).length;
    if (playedHolesCount === 9) return r.totalStrokes;
    return Math.round(r.totalStrokes * (36 / playedPar));
  });

  const pars = chronologicalRounds.map(r => {
    const playedHolesCount = r.strokes.filter(s => s > 0).length;
    if (playedHolesCount === 9) return r.playedPar;
    return 36; // Baseline Par 36 for 18-hole rounds
  });

  if (currentChartInstance) {
    currentChartInstance.destroy();
  }

  const ctx = canvas.getContext('2d');
  
  if (currentChartType === 'hcp') {
    currentChartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Handicap Index',
            data: runningHcps,
            borderColor: '#10b981',
            backgroundColor: 'rgba(16, 185, 129, 0.1)',
            borderWidth: 3,
            fill: true,
            tension: 0.25,
            pointRadius: 4,
            pointBackgroundColor: '#10b981'
          },
          {
            label: 'Diferencial de Salida',
            data: differentials,
            borderColor: 'rgba(59, 130, 246, 0.4)',
            borderWidth: 1.5,
            borderDash: [5, 5],
            fill: false,
            tension: 0.1,
            pointRadius: 2,
            pointBackgroundColor: '#3b82f6'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            labels: { color: '#9ca3af', font: { family: 'Inter' } }
          },
          tooltip: {
            callbacks: {
              title: (context) => {
                const idx = context[0].dataIndex;
                return 'Ronda ' + (idx + 1) + ': ' + chronologicalRounds[idx].course.name.split(' - ')[0] + ' (' + formatDate(chronologicalRounds[idx].date) + ')';
              }
            }
          }
        },
        scales: {
          x: { grid: { color: '#1f2d47' }, ticks: { color: '#9ca3af' } },
          y: { grid: { color: '#1f2d47' }, ticks: { color: '#9ca3af' } }
        }
      },
      plugins: [chartDatalabelsPlugin]
    });
  } else {
    currentChartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Golpes Reales',
            data: strokes,
            borderColor: '#ef4444',
            borderWidth: 3,
            fill: false,
            tension: 0.15,
            pointRadius: 4,
            pointBackgroundColor: '#ef4444'
          },
          {
            label: 'Par de la Cancha',
            data: pars,
            borderColor: 'rgba(16, 185, 129, 0.5)',
            borderWidth: 2,
            borderDash: [4, 4],
            fill: false,
            pointRadius: 0
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            labels: { color: '#9ca3af', font: { family: 'Inter' } }
          },
          tooltip: {
            callbacks: {
              title: (context) => {
                const idx = context[0].dataIndex;
                return 'Ronda ' + (idx + 1) + ': ' + chronologicalRounds[idx].course.name.split(' - ')[0] + ' (' + formatDate(chronologicalRounds[idx].date) + ')';
              }
            }
          }
        },
        scales: {
          x: { grid: { color: '#1f2d47' }, ticks: { color: '#9ca3af' } },
          y: { grid: { color: '#1f2d47' }, ticks: { color: '#9ca3af' } }
        }
      },
      plugins: [chartDatalabelsPlugin]
    });
  }
}

// Handle Register Round Form Submit
async function handleRegisterRoundSubmit(e) {
  e.preventDefault();

  const courseId = document.getElementById('reg-course-select').value;
  const dateVal = document.getElementById('reg-date').value;
  const notesVal = document.getElementById('reg-notes').value;

  const course = courses.find(c => c.id === courseId);
  if (!course) return;

  const playedHolesCount = activeRegisterStrokes.filter(s => s > 0).length;
  if (playedHolesCount === 0) {
    alert('Por favor ingresá golpes en al menos un hoyo jugado.');
    return;
  }

  const firTextList = Array(18).fill('-');
  for (let i = 0; i < 18; i++) {
    if (activeRegisterStrokes[i] > 0) {
      firTextList[i] = activeRegisterFir[i] || '-';
    }
  }
  const firStr = firTextList.join(',');
  const cleanNotes = notesVal.trim() || 'Ronda cargada manualmente';
  
  let durationNote = '';
  const durH = parseInt(document.getElementById('reg-duration-hours')?.value, 10) || 0;
  const durM = parseInt(document.getElementById('reg-duration-mins')?.value, 10) || 0;
  if (durH > 0 || durM > 0) {
    durationNote = ' | Duración: ' + (durH > 0 ? (durH + 'h ' + durM + 'm') : (durM + 'm'));
  }
  
  const fullNotes = cleanNotes + durationNote + ' | FIR: ' + firStr;

  const totalStrokes = activeRegisterStrokes.reduce((sum, v, idx) => sum + v + (activeRegisterPenalties[idx] || 0), 0);
  const playedPar = course.holesPar.reduce((sum, p, idx) => sum + (activeRegisterStrokes[idx] > 0 ? p : 0), 0);

  // WHS scaling for partial rounds
  const scaledStrokes = totalStrokes * (course.par / playedPar);
  const scoreDiff = (scaledStrokes - course.courseRating) * 113 / course.slopeRating;

  try {
    if (supabaseConnected && supabaseClient && userSession && userSession.user) {
      const dbPayload = {
        id: editingRoundId || 'round_' + Date.now(),
        user_id: userSession.user.id,
        course_id: course.id,
        date: dateVal,
        strokes: activeRegisterStrokes,
        putts: activeRegisterPutts,
        penalties: activeRegisterPenalties,
        total_strokes: totalStrokes,
        played_par: playedPar,
        score_differential: scoreDiff,
        notes: fullNotes
      };

      if (editingRoundId) {
        const { error } = await supabaseClient
          .from('golf_rounds')
          .update(dbPayload)
          .eq('id', editingRoundId);
        if (error) throw error;
        alert('¡Cambios guardados con éxito!');
      } else {
        const { error } = await supabaseClient
          .from('golf_rounds')
          .insert(dbPayload);
        if (error) throw error;
        alert('¡Salida registrada con éxito!');
      }
      editingRoundId = null;
    } else {
      // Local Fallback
      if (editingRoundId) {
        const roundIdx = rounds.findIndex(r => r.id === editingRoundId);
        if (roundIdx !== -1) {
          rounds[roundIdx] = {
            ...rounds[roundIdx],
            courseId: course.id,
            date: dateVal,
            strokes: [...activeRegisterStrokes],
            putts: [...activeRegisterPutts],
            penalties: [...activeRegisterPenalties],
            totalStrokes: totalStrokes,
            playedPar: playedPar,
            scoreDifferential: scoreDiff,
            notes: notesVal.trim() || null,
            course: course
          };
          saveData('golf_tracker_rounds', rounds);
        }
        editingRoundId = null;
        alert('¡Cambios guardados localmente!');
      } else {
        const newRound = {
          id: 'round_' + Date.now(),
          courseId: course.id,
          date: dateVal,
          strokes: [...activeRegisterStrokes],
          putts: [...activeRegisterPutts],
          penalties: [...activeRegisterPenalties],
          totalStrokes: totalStrokes,
          playedPar: playedPar,
          scoreDifferential: scoreDiff,
          notes: notesVal.trim() || null,
          course: course
        };
        rounds.unshift(newRound);
        saveData('golf_tracker_rounds', rounds);
        alert('¡Salida registrada localmente!');
      }
    }
    
    // Reset and close
    document.getElementById('reg-notes').value = '';
    closeModal('modal-register');
    await loadData();
    
  } catch (err) {
    alert('Error al guardar datos: ' + err.message);
  }
}

// Handle Add Custom Course Form Submit
async function handleAddCourseSubmit(e) {
  e.preventDefault();

  const nameInput = document.getElementById('course-name');
  const nameVal = nameInput ? nameInput.value.trim() : '';
  if (!nameVal) {
    alert('Ingresá el nombre de la cancha.');
    return;
  }

  const rawRating = parseFloat(document.getElementById('course-rating').value);
  const rawSlope = parseInt(document.getElementById('course-slope').value, 10);
  const ratingVal = Number.isFinite(rawRating) ? rawRating : 72.0;
  const slopeVal = Number.isFinite(rawSlope) ? rawSlope : 113;

  // Collect per-hole pars from activeCustomCoursePars (button grid state)
  const holesPar = [];
  let parSum = 0;
  for (let i = 0; i < 18; i++) {
    const val = parseInt(activeCustomCoursePars[i], 10) || 4;
    holesPar.push(val);
    parSum += val;
  }

  const newCourse = {
    id: 'course_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    name: nameVal + ' (Par ' + parSum + ' | Rating: ' + ratingVal + ' / Slope: ' + slopeVal + ')',
    par: parSum,
    courseRating: ratingVal,
    slopeRating: slopeVal,
    holesPar: holesPar,
    isCustom: true
  };

  try {
    if (supabaseConnected && supabaseClient && userSession && userSession.user) {
      const { error } = await supabaseClient.from('golf_courses').insert({
        id: newCourse.id,
        user_id: userSession.user.id,
        name: newCourse.name,
        par: newCourse.par,
        course_rating: newCourse.courseRating,
        slope_rating: newCourse.slopeRating,
        holes_par: newCourse.holesPar
      });
      if (error) throw error;
      alert('¡Nueva cancha guardada en la nube!');
    } else {
      courses.push(newCourse);
      saveData('golf_tracker_courses', courses);
      alert('¡Nueva cancha guardada localmente!');
    }

    const returnTarget = courseModalReturnTarget;
    courseModalReturnTarget = null;

    closeModal('modal-course');
    const formEl = document.getElementById('form-add-course');
    if (formEl) formEl.reset();
    activeCustomCoursePars = Array(18).fill(4);
    renderCustomParsGrid();
    updateCustomCourseParDisplay();

    await loadData();

    // Ensure newCourse stays available if cloud sync didn't include it immediately
    if (!courses.some(c => c.id === newCourse.id)) {
      courses.push(newCourse);
      populateCourseDropdown();
      populateLiveCourseDropdown();
      populateAnalysisCourseDropdown();
    }

    if (returnTarget === 'register') {
      openModal('modal-register');
      const regSelect = document.getElementById('reg-course-select');
      if (regSelect) {
        regSelect.value = newCourse.id;
        activeRegisterStrokes = Array(18).fill(0);
        renderScorecardInputs(newCourse);
        updateRegistrationTotals(newCourse);
      }
    } else if (returnTarget === 'live') {
      const liveSelect = document.getElementById('live-course-select');
      if (liveSelect) liveSelect.value = newCourse.id;
    }
  } catch (err) {
    alert('Error al crear la cancha: ' + err.message);
  }
}

// View Scorecard Detail Dialog
function viewScorecard(roundId) {
  const round = rounds.find(r => r.id === roundId);
  if (!round) return;

  activeViewedRound = round;
  setSelectedRoundForCard(round);
  openModal('modal-view-card');
}
window.viewScorecard = viewScorecard;

function setSelectedRoundForCard(round) {
  const playedHolesCount = round.strokes ? round.strokes.filter(s => s > 0).length : 0;
  let playedPar = 0;
  if (round.course && round.course.holesPar && round.strokes) {
    round.strokes.forEach((s, idx) => {
      if (s > 0) playedPar += (round.course.holesPar[idx] || 4);
    });
  }
  if (!playedPar) playedPar = round.playedPar || (round.course ? round.course.par : 72);

  document.getElementById('view-card-title').textContent = '📊 Tarjeta: ' + (round.course ? round.course.name.split(' - ')[0] : 'Partida') + (playedHolesCount < 18 ? ' (' + playedHolesCount + ' Hoyos)' : '');

  const diff = round.totalStrokes - playedPar;
  const diffText = diff === 0 ? 'E' : (diff > 0 ? ('+' + diff) : diff);
  document.getElementById('view-card-score').textContent = round.totalStrokes + ' golpes (' + diffText + ')';
  document.getElementById('view-card-diff').textContent = (round.scoreDifferential !== undefined && round.scoreDifferential !== null) ? round.scoreDifferential.toFixed(1) : '-';

  const ratingsEl = document.getElementById('view-card-ratings');
  if (ratingsEl) {
    if (round.course && (round.course.courseRating || round.course.slopeRating)) {
      ratingsEl.textContent = `${round.course.courseRating || '-'} / ${round.course.slopeRating || '-'}`;
    } else {
      ratingsEl.textContent = '- / -';
    }
  }

  // Parse duration if saved in notes
  let durationStr = '';
  if (round.notes && round.notes.includes('Duración: ')) {
    durationStr = round.notes.split('Duración: ')[1].split(' | ')[0].trim();
  }

  // Parse FIR values
  let roundFir = null;
  if (round.notes && round.notes.includes(' | FIR: ')) {
    const parts = round.notes.split(' | FIR: ');
    const firPart = parts[1].split(' | ')[0];
    roundFir = firPart.split(',');
  }

  // Parse hole times
  let holeTimes = null;
  if (round.notes && round.notes.includes(' | Hoyos: ')) {
    const parts = round.notes.split(' | Hoyos: ');
    const timesPart = parts[1].split(' | ')[0];
    holeTimes = timesPart.split(',');
  }

  const dateEl = document.getElementById('view-card-date');
  if (dateEl) {
    let paceText = '';
    if (holeTimes) {
      const validTimes = holeTimes.filter(t => t && t !== '-').map(t => parseInt(t) || 0).filter(m => m > 0);
      if (validTimes.length > 0) {
        const avg = (validTimes.reduce((a, b) => a + b, 0) / validTimes.length).toFixed(1);
        paceText = ` (~${avg} min/hoyo)`;
      }
    }
    dateEl.innerHTML = formatDate(round.date) + (durationStr ? (`<br><span style="color: #60a5fa; font-size: 0.82rem; font-weight: 700;">⏱️ ${durationStr}${paceText}</span>`) : '');
  }

  // Setup Solo vs Compare tabs if companions exist
  setupCardCompanionView(round);

  // Hide front or back nine tables if no holes were played in that section
  const hasFront = round.strokes.slice(0, 9).some(s => s > 0);
  const hasBack = round.strokes.slice(9, 18).some(s => s > 0);
  
  const frontWrapper = document.getElementById('view-card-front-wrapper');
  const backWrapper = document.getElementById('view-card-back-wrapper');
  if (frontWrapper && backWrapper) {
    if (!hasFront && !hasBack) {
      frontWrapper.style.display = 'block';
      backWrapper.style.display = 'block';
    } else {
      frontWrapper.style.display = hasFront ? 'block' : 'none';
      backWrapper.style.display = hasBack ? 'block' : 'none';
    }
  }

  // Render Front pars & strokes
  const parFrontTr = document.getElementById('view-card-par-front');
  const strokesFrontTr = document.getElementById('view-card-strokes-front');
  const diffFrontTr = document.getElementById('view-card-diff-front');
  const puttsFrontTr = document.getElementById('view-card-putts-front');
  const girFrontTr = document.getElementById('view-card-gir-front');
  
  // Clear old cells
  while (parFrontTr.children.length > 1) parFrontTr.removeChild(parFrontTr.lastChild);
  while (strokesFrontTr.children.length > 1) strokesFrontTr.removeChild(strokesFrontTr.lastChild);
  if (diffFrontTr) while (diffFrontTr.children.length > 1) diffFrontTr.removeChild(diffFrontTr.lastChild);
  while (puttsFrontTr.children.length > 1) puttsFrontTr.removeChild(puttsFrontTr.lastChild);
  while (girFrontTr.children.length > 1) girFrontTr.removeChild(girFrontTr.lastChild);

  const frontParsSum = round.course.holesPar.slice(0, 9).reduce((sum, p, idx) => sum + (round.strokes[idx] > 0 ? p : 0), 0);
  // Include penalties in strokes sum
  const frontStrokesSum = round.strokes.slice(0, 9).reduce((sum, v, idx) => sum + v + (round.penalties ? (round.penalties[idx] || 0) : 0), 0);
  const frontPuttsSum = round.putts ? round.putts.slice(0, 9).reduce((sum, v, idx) => sum + (round.strokes[idx] > 0 ? v : 0), 0) : 0;
  const frontPenaltiesSum = round.penalties ? round.penalties.slice(0, 9).reduce((sum, v, idx) => sum + (round.strokes[idx] > 0 ? v : 0), 0) : 0;

  const firFrontTr = document.getElementById('view-card-fir-front');
  const realgirFrontTr = document.getElementById('view-card-realgir-front');
  if (firFrontTr && realgirFrontTr) {
    if (roundFir || round.putts) {
      firFrontTr.style.display = '';
      realgirFrontTr.style.display = '';
      while (firFrontTr.children.length > 1) firFrontTr.removeChild(firFrontTr.lastChild);
      while (realgirFrontTr.children.length > 1) realgirFrontTr.removeChild(realgirFrontTr.lastChild);
    } else {
      firFrontTr.style.display = 'none';
      realgirFrontTr.style.display = 'none';
    }
  }

  let firHitSumFront = 0;
  let firTotalSumFront = 0;
  let girSumFront = 0;

  for (let i = 0; i < 9; i++) {
    const par = round.course.holesPar[i];
    const score = round.strokes[i];
    const diff = score - par;
    const putt = round.putts ? round.putts[i] : 0;
    const pen = round.penalties ? round.penalties[i] : 0;

    if (firFrontTr && (roundFir || round.putts)) {
      const tdFir = document.createElement('td');
      const fVal = (roundFir && roundFir[i]) ? roundFir[i] : '-';
      if (par > 3 && score > 0 && fVal !== '-') {
        if (fVal === 'C') {
          tdFir.textContent = '🎯';
          firHitSumFront++;
        } else if (fVal === 'L') {
          tdFir.textContent = '⬅️';
        } else if (fVal === 'R') {
          tdFir.textContent = '➡️';
        }
        firTotalSumFront++;
      } else {
        tdFir.textContent = '-';
      }
      firFrontTr.appendChild(tdFir);

      const tdRealGir = document.createElement('td');
      if (score > 0 && round.putts) {
        const girSuccess = (score - putt) <= (par - 2);
        if (girSuccess) {
          tdRealGir.textContent = '✓';
          tdRealGir.className = 'text-emerald font-bold';
          girSumFront++;
        } else {
          tdRealGir.textContent = '-';
        }
      } else {
        tdRealGir.textContent = '-';
      }
      realgirFrontTr.appendChild(tdRealGir);
    }


    const tdPar = document.createElement('td');
    tdPar.textContent = par;
    parFrontTr.appendChild(tdPar);

    const tdStroke = document.createElement('td');
    if (score > 0) {
      tdStroke.textContent = score + (pen || 0); // Include penalties!
      applyScoreCellClass(tdStroke, diff + (pen || 0));
    } else {
      tdStroke.textContent = '-';
    }
    strokesFrontTr.appendChild(tdStroke);

    // Render diff cell
    if (diffFrontTr) {
      const tdDiff = document.createElement('td');
      if (score > 0) {
        const netDiff = diff + (pen || 0);
        const diffText = netDiff === 0 ? 'E' : (netDiff > 0 ? '+' + netDiff : netDiff);
        tdDiff.textContent = diffText;
        if (netDiff > 0) tdDiff.className = 'text-red font-bold';
        else if (netDiff < 0) tdDiff.className = 'text-emerald font-bold';
        else tdDiff.className = 'text-amber font-bold';
      } else {
        tdDiff.textContent = '-';
      }
      diffFrontTr.appendChild(tdDiff);
    }

    const tdPutt = document.createElement('td');
    tdPutt.textContent = (score > 0 && round.putts) ? putt : '-';
    puttsFrontTr.appendChild(tdPutt);

    const tdPen = document.createElement('td');
    tdPen.textContent = (score > 0 && round.penalties) ? pen : '-';
    girFrontTr.appendChild(tdPen);
  }

  // Add Front Nine Sum columns
  const tdParSumFront = document.createElement('td');
  tdParSumFront.className = 'bg-gray font-bold';
  tdParSumFront.textContent = frontParsSum;
  parFrontTr.appendChild(tdParSumFront);

  const frontDiff = frontStrokesSum - frontParsSum;
  const frontDiffText = frontDiff === 0 ? 'E' : (frontDiff > 0 ? ('+' + frontDiff) : frontDiff);
  const frontStrokesText = frontStrokesSum > 0 ? (frontStrokesSum + ' (' + frontDiffText + ')') : '0';

  const tdStrokeSumFront = document.createElement('td');
  tdStrokeSumFront.className = 'bg-gray font-bold';
  tdStrokeSumFront.textContent = frontStrokesText;
  strokesFrontTr.appendChild(tdStrokeSumFront);

  if (diffFrontTr) {
    const frontDiff = frontStrokesSum - frontParsSum;
    const frontDiffText = frontDiff === 0 ? 'E' : (frontDiff > 0 ? ('+' + frontDiff) : frontDiff);
    const tdDiffSumFront = document.createElement('td');
    tdDiffSumFront.className = 'bg-gray font-bold';
    tdDiffSumFront.textContent = frontStrokesSum > 0 ? frontDiffText : '-';
    diffFrontTr.appendChild(tdDiffSumFront);
  }

  const tdPuttsSumFront = document.createElement('td');
  tdPuttsSumFront.className = 'bg-gray font-bold';
  tdPuttsSumFront.textContent = '-';
  puttsFrontTr.appendChild(tdPuttsSumFront);

  const tdPenSumFront = document.createElement('td');
  tdPenSumFront.className = 'bg-gray font-bold';
  tdPenSumFront.textContent = round.penalties ? frontPenaltiesSum : '-';
  girFrontTr.appendChild(tdPenSumFront);

  if (firFrontTr && (roundFir || round.putts)) {
    const tdFirSumFront = document.createElement('td');
    tdFirSumFront.className = 'bg-gray font-bold';
    tdFirSumFront.textContent = firTotalSumFront > 0 ? `${firHitSumFront}/${firTotalSumFront}` : '-';
    firFrontTr.appendChild(tdFirSumFront);

    const tdRealGirSumFront = document.createElement('td');
    tdRealGirSumFront.className = 'bg-gray font-bold';
    tdRealGirSumFront.textContent = round.putts ? `${girSumFront}/9` : '-';
    realgirFrontTr.appendChild(tdRealGirSumFront);
  }


  const timeFrontTr = document.getElementById('view-card-time-front');
  if (timeFrontTr) {
    if (holeTimes) {
      timeFrontTr.style.display = '';
      while (timeFrontTr.children.length > 1) timeFrontTr.removeChild(timeFrontTr.lastChild);
      
      let frontTimeSum = 0;
      for (let i = 0; i < 9; i++) {
        const timeVal = holeTimes[i] || '-';
        const tdTime = document.createElement('td');
        tdTime.textContent = timeVal;
        timeFrontTr.appendChild(tdTime);

        if (timeVal !== '-') frontTimeSum += parseInt(timeVal) || 0;
      }
      
      const tdTimeSumFront = document.createElement('td');
      tdTimeSumFront.className = 'bg-gray font-bold';
      tdTimeSumFront.textContent = frontTimeSum > 0 ? (frontTimeSum + 'm') : '-';
      timeFrontTr.appendChild(tdTimeSumFront);
    } else {
      timeFrontTr.style.display = 'none';
    }
  }


  // Render Back pars & strokes
  const parBackTr = document.getElementById('view-card-par-back');
  const strokesBackTr = document.getElementById('view-card-strokes-back');
  const diffBackTr = document.getElementById('view-card-diff-back');
  const puttsBackTr = document.getElementById('view-card-putts-back');
  const girBackTr = document.getElementById('view-card-gir-back');

  while (parBackTr.children.length > 1) parBackTr.removeChild(parBackTr.lastChild);
  while (strokesBackTr.children.length > 1) strokesBackTr.removeChild(strokesBackTr.lastChild);
  if (diffBackTr) while (diffBackTr.children.length > 1) diffBackTr.removeChild(diffBackTr.lastChild);
  while (puttsBackTr.children.length > 1) puttsBackTr.removeChild(puttsBackTr.lastChild);
  while (girBackTr.children.length > 1) girBackTr.removeChild(girBackTr.lastChild);

  const backParsSum = round.course.holesPar.slice(9, 18).reduce((sum, p, idx) => sum + (round.strokes[idx + 9] > 0 ? p : 0), 0);
  // Include penalties in strokes sum
  const backStrokesSum = round.strokes.slice(9, 18).reduce((sum, v, idx) => sum + v + (round.penalties ? (round.penalties[idx + 9] || 0) : 0), 0);
  const backPuttsSum = round.putts ? round.putts.slice(9, 18).reduce((sum, v, idx) => sum + (round.strokes[idx + 9] > 0 ? v : 0), 0) : 0;
  const backPenaltiesSum = round.penalties ? round.penalties.slice(9, 18).reduce((sum, v, idx) => sum + (round.strokes[idx + 9] > 0 ? v : 0), 0) : 0;

  const firBackTr = document.getElementById('view-card-fir-back');
  const realgirBackTr = document.getElementById('view-card-realgir-back');
  if (firBackTr && realgirBackTr) {
    if (roundFir || round.putts) {
      firBackTr.style.display = '';
      realgirBackTr.style.display = '';
      while (firBackTr.children.length > 1) firBackTr.removeChild(firBackTr.lastChild);
      while (realgirBackTr.children.length > 1) realgirBackTr.removeChild(realgirBackTr.lastChild);
    } else {
      firBackTr.style.display = 'none';
      realgirBackTr.style.display = 'none';
    }
  }

  let firHitSumBack = 0;
  let firTotalSumBack = 0;
  let girSumBack = 0;

  for (let i = 9; i < 18; i++) {
    const par = round.course.holesPar[i];
    const score = round.strokes[i];
    const diff = score - par;
    const putt = round.putts ? round.putts[i] : 0;
    const pen = round.penalties ? round.penalties[i] : 0;

    if (firBackTr && (roundFir || round.putts)) {
      const tdFir = document.createElement('td');
      const fVal = (roundFir && roundFir[i]) ? roundFir[i] : '-';
      if (par > 3 && score > 0 && fVal !== '-') {
        if (fVal === 'C') {
          tdFir.textContent = '🎯';
          firHitSumBack++;
        } else if (fVal === 'L') {
          tdFir.textContent = '⬅️';
        } else if (fVal === 'R') {
          tdFir.textContent = '➡️';
        }
        firTotalSumBack++;
      } else {
        tdFir.textContent = '-';
      }
      firBackTr.appendChild(tdFir);

      const tdRealGir = document.createElement('td');
      if (score > 0 && round.putts) {
        const girSuccess = (score - putt) <= (par - 2);
        if (girSuccess) {
          tdRealGir.textContent = '✓';
          tdRealGir.className = 'text-emerald font-bold';
          girSumBack++;
        } else {
          tdRealGir.textContent = '-';
        }
      } else {
        tdRealGir.textContent = '-';
      }
      realgirBackTr.appendChild(tdRealGir);
    }


    const tdPar = document.createElement('td');
    tdPar.textContent = par;
    parBackTr.appendChild(tdPar);

    const tdStroke = document.createElement('td');
    if (score > 0) {
      tdStroke.textContent = score + (pen || 0); // Include penalties!
      applyScoreCellClass(tdStroke, diff + (pen || 0));
    } else {
      tdStroke.textContent = '-';
    }
    strokesBackTr.appendChild(tdStroke);

    // Render diff cell
    if (diffBackTr) {
      const tdDiff = document.createElement('td');
      if (score > 0) {
        const netDiff = diff + (pen || 0);
        const diffText = netDiff === 0 ? 'E' : (netDiff > 0 ? '+' + netDiff : netDiff);
        tdDiff.textContent = diffText;
        if (netDiff > 0) tdDiff.className = 'text-red font-bold';
        else if (netDiff < 0) tdDiff.className = 'text-emerald font-bold';
        else tdDiff.className = 'text-amber font-bold';
      } else {
        tdDiff.textContent = '-';
      }
      diffBackTr.appendChild(tdDiff);
    }

    const tdPutt = document.createElement('td');
    tdPutt.textContent = (score > 0 && round.putts) ? putt : '-';
    puttsBackTr.appendChild(tdPutt);

    const tdPen = document.createElement('td');
    tdPen.textContent = (score > 0 && round.penalties) ? pen : '-';
    girBackTr.appendChild(tdPen);
  }

  // Add Back Nine Sum
  const tdParSumBack = document.createElement('td');
  const totalPar = round.course.par;
  tdParSumBack.className = 'bg-gray font-bold';
  tdParSumBack.textContent = backParsSum;
  parBackTr.appendChild(tdParSumBack);

  const backDiff = backStrokesSum - backParsSum;
  const backDiffText = backDiff === 0 ? 'E' : (backDiff > 0 ? ('+' + backDiff) : backDiff);
  const backStrokesText = backStrokesSum > 0 ? (backStrokesSum + ' (' + backDiffText + ')') : '0';

  const tdStrokeSumBack = document.createElement('td');
  tdStrokeSumBack.className = 'bg-gray font-bold';
  tdStrokeSumBack.textContent = backStrokesText;
  strokesBackTr.appendChild(tdStrokeSumBack);

  if (diffBackTr) {
    const backDiff = backStrokesSum - backParsSum;
    const backDiffText = backDiff === 0 ? 'E' : (backDiff > 0 ? ('+' + backDiff) : backDiff);
    const tdDiffSumBack = document.createElement('td');
    tdDiffSumBack.className = 'bg-gray font-bold';
    tdDiffSumBack.textContent = backStrokesSum > 0 ? backDiffText : '-';
    diffBackTr.appendChild(tdDiffSumBack);
  }

  const tdPuttsSumBack = document.createElement('td');
  tdPuttsSumBack.className = 'bg-gray font-bold';
  tdPuttsSumBack.textContent = '-';
  puttsBackTr.appendChild(tdPuttsSumBack);

  const tdPenSumBack = document.createElement('td');
  tdPenSumBack.className = 'bg-gray font-bold';
  tdPenSumBack.textContent = round.penalties ? backPenaltiesSum : '-';
  girBackTr.appendChild(tdPenSumBack);

  if (firBackTr && (roundFir || round.putts)) {
    const tdFirSumBack = document.createElement('td');
    tdFirSumBack.className = 'bg-gray font-bold';
    tdFirSumBack.textContent = firTotalSumBack > 0 ? `${firHitSumBack}/${firTotalSumBack}` : '-';
    firBackTr.appendChild(tdFirSumBack);

    const tdRealGirSumBack = document.createElement('td');
    tdRealGirSumBack.className = 'bg-gray font-bold';
    tdRealGirSumBack.textContent = round.putts ? `${girSumBack}/9` : '-';
    realgirBackTr.appendChild(tdRealGirSumBack);

    // Set totals column overall values
    const tdTotalFir = document.getElementById('view-card-total-fir');
    if (tdTotalFir) {
      let totalHit = 0;
      let totalCount = 0;
      round.strokes.forEach((s, idx) => {
        const par = round.course.holesPar[idx];
        const fVal = (roundFir && roundFir[idx]) ? roundFir[idx] : '-';
        if (par > 3 && s > 0 && fVal !== '-') {
          totalCount++;
          if (fVal === 'C') totalHit++;
        }
      });
      tdTotalFir.textContent = totalCount > 0 ? `${totalHit}/${totalCount}` : '-';
    }

    const tdTotalRealGir = document.getElementById('view-card-total-realgir');
    if (tdTotalRealGir) {
      let totalGir = 0;
      let totalPlayed = 0;
      round.strokes.forEach((s, idx) => {
        if (s > 0 && round.putts) {
          totalPlayed++;
          const par = round.course.holesPar[idx];
          const putts = round.putts[idx];
          if ((s - putts) <= (par - 2)) totalGir++;
        }
      });
      tdTotalRealGir.textContent = round.putts ? `${totalGir}/${totalPlayed}` : '-';
    }
  }


  const timeBackTr = document.getElementById('view-card-time-back');
  if (timeBackTr) {
    if (holeTimes) {
      timeBackTr.style.display = '';
      while (timeBackTr.children.length > 1) timeBackTr.removeChild(timeBackTr.lastChild);
      
      let backTimeSum = 0;
      for (let i = 9; i < 18; i++) {
        const timeVal = holeTimes[i] || '-';
        const tdTime = document.createElement('td');
        tdTime.textContent = timeVal;
        timeBackTr.appendChild(tdTime);

        if (timeVal !== '-') backTimeSum += parseInt(timeVal) || 0;
      }
      
      const tdTimeSumBack = document.createElement('td');
      tdTimeSumBack.className = 'bg-gray font-bold';
      tdTimeSumBack.textContent = backTimeSum > 0 ? (backTimeSum + 'm') : '-';
      timeBackTr.appendChild(tdTimeSumBack);

      // Render total overall duration
      const tdTotalTime = document.getElementById('view-card-total-time');
      if (tdTotalTime) {
        let totalTimeSum = 0;
        holeTimes.forEach(t => {
          if (t !== '-') totalTimeSum += parseInt(t) || 0;
        });
        
        let formattedTotal = '-';
        if (totalTimeSum > 0) {
          const h = Math.floor(totalTimeSum / 60);
          const m = totalTimeSum % 60;
          formattedTotal = h > 0 ? (h + 'h ' + m + 'm') : (m + 'm');
        }
        tdTotalTime.textContent = formattedTotal;
      }
    } else {
      timeBackTr.style.display = 'none';
    }
  }





  // Render Notes: only display if real user notes exist
  let cleanUserNotes = (round.notes || '')
    .replace(/Duraci(?:ó|o)n:\s*[^|]+/gi, '')
    .replace(/FIR:\s*[^|]+/gi, '')
    .replace(/Hoyos:\s*[^|]+/gi, '')
    .replace(/Compa(?:ñ|\uFFFD|n)?eros:\s*[^|]+/gi, '')
    .replace(/Ronda en tiempo real/gi, '')
    .replace(/Ronda de 9 Hoyos/gi, '')
    .replace(/Ronda multijugador/gi, '')
    .replace(/\|/g, '')
    .trim();

  const notesBox = document.getElementById('view-card-notes-box');
  if (notesBox) {
    if (cleanUserNotes && cleanUserNotes !== '-' && cleanUserNotes.length > 1) {
      notesBox.style.display = 'block';
      document.getElementById('view-card-notes').textContent = '"' + cleanUserNotes + '"';
    } else {
      notesBox.style.display = 'none';
    }
  }
}

function applyScoreCellClass(element, diff) {
  if (diff === -1) element.className = 'score-cell-birdie';
  else if (diff <= -2) element.className = 'score-cell-eagle';
  else if (diff === 1) element.className = 'score-cell-bogey';
  else if (diff >= 2) element.className = 'score-cell-double';
}


// Global state for scorecard companion comparison
let currentCardRound = null;
let currentCardCompanionIdx = 0;

function setupCardCompanionView(round) {
  currentCardRound = round;
  currentCardCompanionIdx = 0;
  
  const companions = getCompanionsFromRound(round);
  const subtabs = document.getElementById('view-card-subtabs');
  const soloContent = document.getElementById('view-card-solo-content');
  const comparePanel = document.getElementById('view-card-compare-panel');
  const btnSolo = document.getElementById('btn-card-tab-solo');
  const btnCompare = document.getElementById('btn-card-tab-compare');

  if (companions.length > 0) {
    if (subtabs) subtabs.style.display = 'flex';
    if (btnSolo) {
      btnSolo.onclick = () => switchViewCardTab('solo');
      btnSolo.style.background = 'var(--border-color)';
      btnSolo.style.color = '#fff';
    }
    if (btnCompare) {
      btnCompare.onclick = () => switchViewCardTab('compare');
      btnCompare.style.background = 'transparent';
      btnCompare.style.color = 'var(--text-muted)';
    }
    renderCardCompanionSelector(companions);
    renderCardComparisonTable(round, companions[0]);
  } else {
    if (subtabs) subtabs.style.display = 'none';
  }
  
  if (soloContent) soloContent.style.display = 'block';
  if (comparePanel) comparePanel.style.display = 'none';
}

function switchViewCardTab(mode) {
  const soloContent = document.getElementById('view-card-solo-content');
  const comparePanel = document.getElementById('view-card-compare-panel');
  const btnSolo = document.getElementById('btn-card-tab-solo');
  const btnCompare = document.getElementById('btn-card-tab-compare');

  if (mode === 'compare') {
    if (soloContent) soloContent.style.display = 'none';
    if (comparePanel) comparePanel.style.display = 'flex';
    if (btnSolo) {
      btnSolo.style.background = 'transparent';
      btnSolo.style.color = 'var(--text-muted)';
    }
    if (btnCompare) {
      btnCompare.style.background = 'var(--border-color)';
      btnCompare.style.color = '#fff';
    }
  } else {
    if (soloContent) soloContent.style.display = 'block';
    if (comparePanel) comparePanel.style.display = 'none';
    if (btnSolo) {
      btnSolo.style.background = 'var(--border-color)';
      btnSolo.style.color = '#fff';
    }
    if (btnCompare) {
      btnCompare.style.background = 'transparent';
      btnCompare.style.color = 'var(--text-muted)';
    }
  }
}
window.switchViewCardTab = switchViewCardTab;

function viewScorecardCompare(roundId) {
  viewScorecard(roundId);
  switchViewCardTab('compare');
}
window.viewScorecardCompare = viewScorecardCompare;

function renderCardCompanionSelector(companions) {
  const container = document.getElementById('view-card-companion-selector');
  if (!container) return;
  container.innerHTML = '';
  
  if (companions.length <= 1) return;

  companions.forEach((comp, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-xs-template' + (idx === currentCardCompanionIdx ? ' active' : '');
    btn.textContent = '👤 ' + comp.name.split(' (')[0];
    btn.onclick = () => {
      currentCardCompanionIdx = idx;
      renderCardCompanionSelector(companions);
      renderCardComparisonTable(currentCardRound, companions[idx]);
    };
    container.appendChild(btn);
  });
}

function renderCardComparisonTable(round, companion) {
  const container = document.getElementById('view-card-compare-table-container');
  if (!container || !round || !companion) return;

  const userStrokes = round.strokes || [];
  let compStrokes = [...(companion.scores || [])];
  
  // Align companion strokes to 18-element array matching user's holes
  const isBackNine = userStrokes.slice(0, 9).every(s => s === 0) && userStrokes.slice(9, 18).some(s => s > 0);
  if (compStrokes.length === 9) {
    if (isBackNine) {
      compStrokes = Array(9).fill(0).concat(compStrokes);
    } else {
      compStrokes = compStrokes.concat(Array(9).fill(0));
    }
  } else if (compStrokes.length < 18) {
    while (compStrokes.length < 18) compStrokes.push(0);
  }

  const coursePars = (round.course && round.course.holesPar) ? round.course.holesPar : Array(18).fill(4);

  const playedIndices = [];
  for (let i = 0; i < 18; i++) {
    const s = userStrokes[i] || 0;
    const cs = compStrokes[i] || 0;
    if (s > 0 || cs > 0) playedIndices.push(i);
  }

  if (playedIndices.length === 0) {
    container.innerHTML = '<p class="text-muted text-center" style="padding: 1rem;">No hay hoyos comparativos registrados.</p>';
    return;
  }

  const compFirstName = companion.name ? companion.name.split(' ')[0] : 'Compañero';
  const hasFront = playedIndices.some(i => i < 9);
  const hasBack = playedIndices.some(i => i >= 9);

  function buildNineTable(indices, label, subtotalLabel, isBackSection) {
    let html = `
      <div class="compare-nine-section" style="margin-bottom: 1.25rem;">
        <div style="font-size: 0.82rem; font-weight: 700; color: #38bdf8; margin-bottom: 0.4rem; display: flex; align-items: center; gap: 0.35rem;">
          <span>⛳</span> <span>${label}</span>
        </div>
        <div class="table-card-wrapper" style="overflow-x: auto; -webkit-overflow-scrolling: touch; width: 100%; border-radius: 0.5rem; border: 1px solid var(--border-color); background: rgba(15, 23, 42, 0.4);">
          <table class="scorecard-view-table" style="width: 100%; min-width: 320px; font-size: 0.75rem;">
            <thead>
              <tr class="header-row">
                <th style="min-width: 65px; text-align: left; padding-left: 0.5rem;">Hoyo</th>
    `;

    indices.forEach(i => {
      html += `<th style="padding: 0.35rem 0.25rem;">${i + 1}</th>`;
    });
    html += `<th class="bg-gray font-bold" style="padding: 0.35rem 0.4rem;">${subtotalLabel}</th>`;
    if (isBackSection) {
      html += '<th class="bg-gray-dark font-extrabold" style="padding: 0.35rem 0.5rem; color: #38bdf8;">TOTAL</th>';
    }
    html += '</tr></thead><tbody>';

    // 1. Par Row
    html += '<tr><td class="row-label">Par</td>';
    let subPar = 0;
    indices.forEach(i => {
      const p = coursePars[i] || 4;
      subPar += p;
      html += `<td>${p}</td>`;
    });
    html += `<td class="bg-gray font-bold">${subPar}</td>`;
    if (isBackSection) {
      let totalAllPar = 0;
      playedIndices.forEach(i => totalAllPar += (coursePars[i] || 4));
      html += `<td class="bg-gray-dark font-extrabold">${totalAllPar}</td>`;
    }
    html += '</tr>';

    // 2. User Row (including penalties for net hole strokes)
    html += '<tr><td class="row-label text-emerald font-bold">Tú</td>';
    let subUser = 0;
    indices.forEach(i => {
      const rawStroke = userStrokes[i] || 0;
      const pen = (round.penalties && round.penalties[i]) ? round.penalties[i] : 0;
      const s = rawStroke > 0 ? (rawStroke + pen) : 0;
      subUser += s;
      const p = coursePars[i] || 4;
      const diff = s - p;
      let cls = '';
      if (s > 0) {
        if (diff <= -1) cls = 'score-cell-birdie';
        else if (diff === 0) cls = '';
        else if (diff === 1) cls = 'score-cell-bogey';
        else if (diff >= 2) cls = 'score-cell-double';
      }
      html += `<td class="${cls} font-bold">${s > 0 ? s : '-'}</td>`;
    });
    html += `<td class="bg-gray font-extrabold text-emerald">${subUser}</td>`;
    if (isBackSection) {
      let totalAllUser = 0;
      playedIndices.forEach(i => {
        const rawStroke = userStrokes[i] || 0;
        const pen = (round.penalties && round.penalties[i]) ? round.penalties[i] : 0;
        totalAllUser += (rawStroke > 0 ? (rawStroke + pen) : 0);
      });
      html += `<td class="bg-gray-dark font-extrabold text-emerald">${totalAllUser}</td>`;
    }
    html += '</tr>';

    // 3. Companion Row
    html += `<tr><td class="row-label text-blue font-bold">${compFirstName}</td>`;
    let subComp = 0;
    indices.forEach(i => {
      const cs = compStrokes[i] || 0;
      subComp += cs;
      const p = coursePars[i] || 4;
      const diff = cs - p;
      let cls = '';
      if (cs > 0) {
        if (diff <= -1) cls = 'score-cell-birdie';
        else if (diff === 0) cls = '';
        else if (diff === 1) cls = 'score-cell-bogey';
        else if (diff >= 2) cls = 'score-cell-double';
      }
      html += `<td class="${cls} font-bold">${cs > 0 ? cs : '-'}</td>`;
    });
    html += `<td class="bg-gray font-extrabold text-blue">${subComp}</td>`;
    if (isBackSection) {
      let totalAllComp = 0;
      playedIndices.forEach(i => totalAllComp += (compStrokes[i] || 0));
      html += `<td class="bg-gray-dark font-extrabold text-blue">${totalAllComp}</td>`;
    }
    html += '</tr>';

    // 4. Outcome Row (Resultado)
    html += '<tr><td class="row-label text-muted" style="font-size: 0.65rem;">Resultado</td>';
    let subUserWon = 0;
    let subCompWon = 0;
    let subTied = 0;
    indices.forEach(i => {
      const rawS = userStrokes[i] || 0;
      const pen = (round.penalties && round.penalties[i]) ? round.penalties[i] : 0;
      const s = rawS > 0 ? (rawS + pen) : 0;
      const cs = compStrokes[i] || 0;
      if (s > 0 && cs > 0) {
        if (s < cs) {
          subUserWon++;
          html += `<td style="color: #10b981; font-weight: 700; font-size: 0.72rem;">▲ +${cs - s}</td>`;
        } else if (cs < s) {
          subCompWon++;
          html += `<td style="color: #f87171; font-weight: 700; font-size: 0.72rem;">▼ -${s - cs}</td>`;
        } else {
          subTied++;
          html += '<td style="color: #94a3b8; font-weight: 600; font-size: 0.72rem;">=</td>';
        }
      } else {
        html += '<td>-</td>';
      }
    });
    html += `<td class="bg-gray font-bold" style="font-size: 0.68rem; white-space: nowrap;">${subUserWon}W - ${subCompWon}L</td>`;
    if (isBackSection) {
      let allWon = 0, allLost = 0, allTied = 0;
      playedIndices.forEach(i => {
        const rawS = userStrokes[i] || 0;
        const pen = (round.penalties && round.penalties[i]) ? round.penalties[i] : 0;
        const s = rawS > 0 ? (rawS + pen) : 0;
        const cs = compStrokes[i] || 0;
        if (s > 0 && cs > 0) {
          if (s < cs) allWon++;
          else if (cs < s) allLost++;
          else allTied++;
        }
      });
      html += `<td class="bg-gray-dark font-bold" style="font-size: 0.68rem; white-space: nowrap;">${allWon}W - ${allLost}L</td>`;
    }
    html += '</tr>';

    // 5. Cumulative Difference Row
    html += '<tr><td class="row-label text-muted font-bold" style="font-size: 0.65rem;">Dif. Acumulada</td>';
    indices.forEach(i => {
      let cumU = 0;
      let cumC = 0;
      for (let k = 0; k <= i; k++) {
        if (playedIndices.includes(k)) {
          const rawS = userStrokes[k] || 0;
          const pen = (round.penalties && round.penalties[k]) ? round.penalties[k] : 0;
          const s = rawS > 0 ? (rawS + pen) : 0;
          const cs = compStrokes[k] || 0;
          if (s > 0 && cs > 0) {
            cumU += s;
            cumC += cs;
          }
        }
      }
      const rawS = userStrokes[i] || 0;
      const pen = (round.penalties && round.penalties[i]) ? round.penalties[i] : 0;
      const s = rawS > 0 ? (rawS + pen) : 0;
      const cs = compStrokes[i] || 0;
      if (s > 0 && cs > 0) {
        const diff = cumU - cumC;
        if (diff < 0) {
          html += `<td style="color: #10b981; font-weight: 800; font-size: 0.75rem;">${diff}</td>`;
        } else if (diff > 0) {
          html += `<td style="color: #f87171; font-weight: 800; font-size: 0.75rem;">+${diff}</td>`;
        } else {
          html += '<td style="color: #94a3b8; font-weight: 700; font-size: 0.75rem;">E</td>';
        }
      } else {
        html += '<td style="color: var(--text-muted);">-</td>';
      }
    });

    const subDiff = subUser - subComp;
    let subDiffColor = '#94a3b8';
    let subDiffText = 'E';
    if (subDiff < 0) {
      subDiffColor = '#10b981';
      subDiffText = `${subDiff}`;
    } else if (subDiff > 0) {
      subDiffColor = '#f87171';
      subDiffText = `+${subDiff}`;
    }
    html += `<td class="bg-gray font-extrabold" style="color: ${subDiffColor}; font-size: 0.75rem;">${subDiffText}</td>`;

    if (isBackSection) {
      let totalAllUser = 0;
      let totalAllComp = 0;
      playedIndices.forEach(i => {
        const rawS = userStrokes[i] || 0;
        const pen = (round.penalties && round.penalties[i]) ? round.penalties[i] : 0;
        totalAllUser += (rawS > 0 ? (rawS + pen) : 0);
        totalAllComp += (compStrokes[i] || 0);
      });
      const grandDiff = totalAllUser - totalAllComp;
      let grandDiffColor = '#94a3b8';
      let grandDiffText = 'E';
      if (grandDiff < 0) {
        grandDiffColor = '#10b981';
        grandDiffText = `${grandDiff}`;
      } else if (grandDiff > 0) {
        grandDiffColor = '#f87171';
        grandDiffText = `+${grandDiff}`;
      }
      html += `<td class="bg-gray-dark font-extrabold" style="color: ${grandDiffColor}; font-size: 0.78rem;">${grandDiffText}</td>`;
    }
    html += '</tr>';

    html += '</tbody></table></div></div>';
    return html;
  }

  let finalHtml = '';
  if (hasFront && hasBack) {
    const frontIndices = playedIndices.filter(i => i < 9);
    const backIndices = playedIndices.filter(i => i >= 9);
    finalHtml += buildNineTable(frontIndices, 'Ida (Hoyos 1 al 9)', 'OUT', false);
    finalHtml += buildNineTable(backIndices, 'Vuelta (Hoyos 10 al 18)', 'IN', true);
  } else if (hasFront) {
    finalHtml += buildNineTable(playedIndices, 'Ida (Hoyos 1 al 9)', 'TOTAL', false);
  } else {
    finalHtml += buildNineTable(playedIndices, 'Vuelta (Hoyos 10 al 18)', 'TOTAL', false);
  }

  let totalUserAll = 0;
  let totalCompAll = 0;
  playedIndices.forEach(i => {
    const rawS = userStrokes[i] || 0;
    const pen = (round.penalties && round.penalties[i]) ? round.penalties[i] : 0;
    totalUserAll += (rawS > 0 ? (rawS + pen) : 0);
    totalCompAll += (compStrokes[i] || 0);
  });
  const diffTotal = totalUserAll - totalCompAll;
  let outcomeBadge = '';
  if (diffTotal < 0) {
    outcomeBadge = `<span style="background: rgba(16, 185, 129, 0.15); color: #34d399; padding: 0.35rem 0.65rem; border-radius: 9999px; font-weight: 800; font-size: 0.78rem;">🏆 Ganaste por ${Math.abs(diffTotal)} golpes</span>`;
  } else if (diffTotal > 0) {
    outcomeBadge = `<span style="background: rgba(239, 68, 68, 0.15); color: #f87171; padding: 0.35rem 0.65rem; border-radius: 9999px; font-weight: 800; font-size: 0.78rem;">${compFirstName} ganó por ${diffTotal} golpes</span>`;
  } else {
    outcomeBadge = `<span style="background: rgba(255, 255, 255, 0.08); color: #cbd5e1; padding: 0.35rem 0.65rem; border-radius: 9999px; font-weight: 800; font-size: 0.78rem;">🤝 Empate total</span>`;
  }

  finalHtml += `
    <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem; margin-top: 0.5rem; padding: 0.75rem 1rem; background: rgba(255,255,255,0.02); border: 1px solid var(--border-color); border-radius: 0.5rem;">
      <div style="font-size: 0.8rem; font-weight: 700; color: #fff;">
        Tú: <span class="text-emerald">${totalUserAll}</span> vs ${companion.name}: <span class="text-blue">${totalCompAll}</span>
      </div>
      <div>${outcomeBadge}</div>
    </div>
  `;

  container.innerHTML = finalHtml;
}

function renderLiveHole() {
  if (!liveCourse || !liveRoundActive) return;

  if (liveHolesList && liveHolesList.length === 18) {
    live18ActiveNine = liveCurrentIndex >= 9 ? 'back' : 'front';
  }

  const defCourse = DEFAULT_COURSES.find(dc => dc.id === liveCourse.id || (dc.name && liveCourse.name && dc.name.toLowerCase().includes(liveCourse.name.split(' (')[0].toLowerCase())));
  const currentCourse = (liveCourse.tees) ? liveCourse : (defCourse || liveCourse);

  const idx = liveHolesList[liveCurrentIndex];
  const par = (currentCourse.holesPar && currentCourse.holesPar[idx]) || 4;
  const holeNum = idx + 1;
  const strokeIndex = (currentCourse.strokeIndex && currentCourse.strokeIndex[idx]) || (idx + 1);

  const teeKey = liveSelectedTee || 'white';
  const teeObj = (currentCourse.tees && currentCourse.tees[teeKey]) || (currentCourse.tees && currentCourse.tees.white) || null;
  const distM = teeObj && teeObj.distances ? teeObj.distances[idx] : null;
  const distYd = distM ? Math.round(distM * 1.09361) : null;

  // Show or hide multiplayer player toggle tabs
  const tabsContainer = document.getElementById('live-multiplayer-tabs');
  const shareBtn = document.getElementById('btn-live-share-lobby');
  const codeBadge = document.getElementById('live-lobby-code-badge');
  if (activeLobbyId && lobbyState && lobbyState.players) {
    // Only show player tabs if there are companions (> 1 player); hide user's own card when playing solo
    if (tabsContainer) {
      tabsContainer.style.display = (lobbyState.players.length > 1) ? 'flex' : 'none';
    }
    if (shareBtn) shareBtn.style.display = 'inline-flex';
    // Remove lobby code badge per user request ("quita el codigo, directamente que quede lo de invitar")
    if (codeBadge) {
      codeBadge.style.display = 'none';
    }
    
    // Sync current selection
    const player = lobbyState.players[lobbyActivePlayerIndex];
    if (player) {
      liveStrokes = player.strokes;
      livePutts = player.putts;
      livePenalties = player.penalties || Array(18).fill(0);
    }
    renderLiveMultiplayerTabs();
    
    // Toggle active scorecard inputs
    const isEditable = isMyLiveScorecardActive();
    const editBtns = [
      document.getElementById('btn-live-stroke-dec'),
      document.getElementById('btn-live-stroke-inc'),
      document.getElementById('btn-live-putt-dec'),
      document.getElementById('btn-live-putt-inc'),
      document.getElementById('btn-live-penalty-dec'),
      document.getElementById('btn-live-penalty-inc'),
      document.getElementById('btn-live-fir-l'),
      document.getElementById('btn-live-fir-c'),
      document.getElementById('btn-live-fir-r')
    ];
    editBtns.forEach(btn => {
      if (btn) {
        btn.disabled = !isEditable;
        btn.style.opacity = isEditable ? '1' : '0.4';
        btn.style.cursor = isEditable ? 'pointer' : 'not-allowed';
      }
    });
  } else {
    if (tabsContainer) tabsContainer.style.display = 'none';
    if (shareBtn) shareBtn.style.display = 'none';
    if (codeBadge) codeBadge.style.display = 'none';
    
    // Ensure all inputs are enabled in single player mode
    const editBtns = [
      document.getElementById('btn-live-stroke-dec'),
      document.getElementById('btn-live-stroke-inc'),
      document.getElementById('btn-live-putt-dec'),
      document.getElementById('btn-live-putt-inc'),
      document.getElementById('btn-live-penalty-dec'),
      document.getElementById('btn-live-penalty-inc'),
      document.getElementById('btn-live-fir-l'),
      document.getElementById('btn-live-fir-c'),
      document.getElementById('btn-live-fir-r')
    ];
    editBtns.forEach(btn => {
      if (btn) {
        btn.disabled = false;
        btn.style.opacity = '1';
        btn.style.cursor = 'pointer';
      }
    });
  }

  // Update DOM labels
  document.getElementById('live-track-course-name').textContent = liveCourse.name.split(' - ')[0];
  
  document.getElementById('live-current-hole-num').textContent = holeNum;
  
  // Set Par and Strokes circle values
  const parCircleVal = document.getElementById('live-current-hole-par-val');
  if (parCircleVal) parCircleVal.textContent = par;
  
  const strokesCircleVal = document.getElementById('live-current-hole-strokes-val');
  if (strokesCircleVal) {
    strokesCircleVal.textContent = liveStrokes[idx] > 0 ? (liveStrokes[idx] + (livePenalties[idx] || 0)) : '0';
  }
  const oldParEl = document.getElementById('live-current-hole-par');
  if (oldParEl) oldParEl.textContent = 'Par ' + par;
  document.getElementById('live-stroke-val').textContent = liveStrokes[idx];
  document.getElementById('live-putt-val').textContent = livePutts[idx];

  // Update Live Penalty display
  document.getElementById('live-penalty-val').textContent = livePenalties[idx] || 0;

  // 1. Hole Meta Strip: Injected into the Hero Card
  const heroMeta = document.getElementById('live-hero-meta-container');
  const metaStrip = document.getElementById('live-hole-meta-strip');
  const teeName = (teeObj && teeObj.name) ? teeObj.name : (teeKey === 'blue' ? 'Azules' : (teeKey === 'red' ? 'Rojas' : 'Blancas'));
  const teeColorDot = teeKey === 'blue' ? '#38bdf8' : (teeKey === 'red' ? '#f43f5e' : '#ffffff');

  let distBadgeHTML = '';
  if (distYd) {
    distBadgeHTML = '<span class="live-meta-badge live-dist-badge">' +
      '<span class="tee-dot-inline" style="background-color: ' + teeColorDot + ';"></span>' +
      '<strong>' + distYd + ' yd</strong> (' + distM + 'm)' +
    '</span>';
  } else {
    distBadgeHTML = '<span class="live-meta-badge live-tee-badge">' +
      '<span class="tee-dot-inline" style="background-color: ' + teeColorDot + ';"></span>' +
      teeName +
    '</span>';
  }

  const isTrackingActive = !!activeGpsTracking;
  const gpsLabel = isTrackingActive ? '📍 Midiendo...' : '📍 GPS';
  const gpsBtnHTML = '<button type="button" class="live-meta-badge live-gps-badge' + (isTrackingActive ? ' active-tracking' : '') + '" id="btn-open-live-gps" onclick="openGpsModal()" title="Medir distancia de tiro con GPS">' +
    '<span>' + gpsLabel + '</span>' +
  '</button>';

  const combinedMetaHTML = distBadgeHTML + gpsBtnHTML;
  if (heroMeta) heroMeta.innerHTML = combinedMetaHTML;
  if (metaStrip) metaStrip.innerHTML = '';

  const btnGps = document.getElementById('btn-open-live-gps');
  if (btnGps) {
    btnGps.onclick = () => {
      openGpsModal();
    };
  }

  // Update Relative Score Tag on Hero Card
  updateLiveScoreTag(idx, liveStrokes[idx], livePenalties[idx] || 0);

  // Render recorded shots on current hole and update active banner
  renderLiveHoleShots();
  updateGpsBannerUI();

  // Subtitle update removed for clean UI



  // Navigation button states
  const prevHoleBtn = document.getElementById('btn-live-prev-hole');
  const nextHoleBtn = document.getElementById('btn-live-next-hole');
  if (prevHoleBtn) {
    prevHoleBtn.disabled = liveCurrentIndex === 0;
  }
  if (nextHoleBtn) {
    const isLastHole = liveCurrentIndex === liveHolesList.length - 1;
    if (isLastHole) {
      nextHoleBtn.innerHTML = '<span>Terminar ✓</span>';
      nextHoleBtn.classList.add('btn-finish-mode');
      nextHoleBtn.disabled = false;
    } else {
      nextHoleBtn.innerHTML = '<span>Siguiente</span> <span class="nav-arrow">▶</span>';
      nextHoleBtn.classList.remove('btn-finish-mode');
      nextHoleBtn.disabled = false;
    }
  }

  updateLiveScoreSummary();
  renderLiveHolesTopStrip();
  renderLiveJumperGrid();
}

function renderLiveHolesTopStrip() {
  const strip = document.getElementById('live-holes-top-strip');
  if (!strip || !liveHolesList) return;
  strip.innerHTML = '';

  const switchBar = document.getElementById('live-18-switch-bar');
  const btnFront = document.getElementById('btn-live-nine-front');
  const btnBack = document.getElementById('btn-live-nine-back');

  let itemsToRender = [];

  if (liveHolesList.length === 18) {
    if (switchBar) switchBar.style.display = 'flex';
    if (btnFront) btnFront.classList.toggle('active', live18ActiveNine === 'front');
    if (btnBack) btnBack.classList.toggle('active', live18ActiveNine === 'back');

    if (live18ActiveNine === 'front') {
      itemsToRender = liveHolesList.slice(0, 9).map((idx, listIdx) => ({ idx, listIdx }));
    } else {
      itemsToRender = liveHolesList.slice(9, 18).map((idx, listIdx) => ({ idx, listIdx: listIdx + 9 }));
    }
  } else {
    if (switchBar) switchBar.style.display = 'none';
    itemsToRender = liveHolesList.map((idx, listIdx) => ({ idx, listIdx }));
  }

  itemsToRender.forEach(({ idx, listIdx }) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-live-strip-hole';

    const holeNum = idx + 1;
    let badgeText = '';

    if (liveStrokes[idx] > 0) {
      const par = (liveCourse && liveCourse.holesPar && liveCourse.holesPar[idx]) || 4;
      const diff = (liveStrokes[idx] + (livePenalties[idx] || 0)) - par;
      badgeText = diff === 0 ? 'E' : (diff > 0 ? '+' + diff : `${diff}`);
    } else {
      const par = (liveCourse && liveCourse.holesPar && liveCourse.holesPar[idx]) || 4;
      badgeText = `P${par}`;
    }

    btn.innerHTML = `<span class="strip-hole-num">${holeNum}</span><span class="strip-hole-badge">${badgeText}</span>`;

    if (listIdx === liveCurrentIndex) {
      btn.classList.add('current');
    } else if (liveStrokes[idx] > 0) {
      btn.classList.add('played');
    } else if (listIdx < liveCurrentIndex) {
      btn.classList.add('missing');
    }

    btn.addEventListener('click', () => {
      const prevIdx = liveHolesList[liveCurrentIndex];
      if (liveHoleStartTime) {
        liveHolesDuration[prevIdx] += (Date.now() - liveHoleStartTime);
      }
      liveHoleStartTime = Date.now();

      liveCurrentIndex = listIdx;
      if (liveHolesList.length === 18) {
        live18ActiveNine = liveCurrentIndex >= 9 ? 'back' : 'front';
      }
      renderLiveHole();
      saveLiveRoundState();
    });

    strip.appendChild(btn);
  });
}

function updateLiveScoreSummary() {
  let totalStrokes = 0;
  let totalPar = 0;

  liveHolesList.forEach(idx => {
    if (liveStrokes[idx] > 0) {
      totalStrokes += liveStrokes[idx] + (livePenalties[idx] || 0);
      totalPar += liveCourse.holesPar[idx];
    }
  });

  const diff = totalStrokes - totalPar;
  const badge = document.getElementById('live-score-relative-badge');
  
  const formattedDiff = totalStrokes === 0 ? 'E' : (diff === 0 ? 'E' : (diff > 0 ? '+' + diff : diff));
  
  if (badge) {
    badge.textContent = formattedDiff;
    badge.className = 'live-score-badge';
    if (totalStrokes > 0) {
      if (diff > 0) badge.classList.add('bg-red');
      else if (diff < 0) badge.classList.add('bg-green');
    }
  }

  // Update live tracker summary grid
  const txtTotalStrokes = document.getElementById('live-summary-total-strokes');
  const txtTotalPar = document.getElementById('live-summary-total-par');
  const txtDiff = document.getElementById('live-summary-diff');

  if (txtTotalStrokes) txtTotalStrokes.textContent = totalStrokes;
  if (txtTotalPar) txtTotalPar.textContent = totalPar;
  if (txtDiff) {
    txtDiff.textContent = formattedDiff;
    if (totalStrokes > 0) {
      if (diff > 0) txtDiff.style.color = '#f87171'; // Red
      else if (diff < 0) txtDiff.style.color = '#34d399'; // Emerald
      else txtDiff.style.color = '#fff';
    } else {
      txtDiff.style.color = '#fff';
    }
  }
}

function updateLiveScoreTag(idx, strokeVal, penVal) {
  const tagEl = document.getElementById('live-current-hole-score-tag');
  if (!tagEl || !liveCourse || !liveCourse.holesPar) return;
  const par = liveCourse.holesPar[idx] || 4;
  tagEl.className = 'live-hero-score-tag';
  if (strokeVal === 0) {
    tagEl.textContent = 'Sin registrar';
    return;
  }
  const total = strokeVal + (penVal || 0);
  const diff = total - par;
  if (diff <= -2) {
    tagEl.textContent = '🦅 Eagle (' + diff + ')';
    tagEl.classList.add('tag-eagle');
  } else if (diff === -1) {
    tagEl.textContent = '🐦 Birdie (-1)';
    tagEl.classList.add('tag-birdie');
  } else if (diff === 0) {
    tagEl.textContent = '⚪ Par (E)';
    tagEl.classList.add('tag-par');
  } else if (diff === 1) {
    tagEl.textContent = '🟡 Bogey (+1)';
    tagEl.classList.add('tag-bogey');
  } else {
    tagEl.textContent = '🔴 +' + diff;
    tagEl.classList.add('tag-double');
  }
}

function renderLiveJumperGrid() {
  const container = document.getElementById('live-holes-grid-jumper');
  if (!container) return;
  container.innerHTML = '';

  liveHolesList.forEach((idx, listIdx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-live-jumper';
    // Display relative score in parentheses if hole has been played
    if (liveStrokes[idx] > 0) {
      const diff = (liveStrokes[idx] + (livePenalties[idx] || 0)) - liveCourse.holesPar[idx];
      const diffText = diff === 0 ? 'E' : (diff > 0 ? '+' + diff : diff);
      btn.textContent = (idx + 1) + ' (' + diffText + ')';
    } else {
      btn.textContent = idx + 1;
    }

    if (listIdx === liveCurrentIndex) {
      btn.classList.add('current');
    } else if (liveStrokes[idx] > 0) {
      btn.classList.add('played');
    } else if (listIdx < liveCurrentIndex) {
      // Prior holes with 0 strokes are marked missing (le falta)
      btn.classList.add('missing');
    }

    btn.addEventListener('click', () => {
      const prevIdx = liveHolesList[liveCurrentIndex];
      if (liveHoleStartTime) {
        liveHolesDuration[prevIdx] += (Date.now() - liveHoleStartTime);
      }
      liveHoleStartTime = Date.now();

      liveCurrentIndex = listIdx;
      renderLiveHole();
      saveLiveRoundState();
    });
    container.appendChild(btn);
  });
}

function saveLiveRoundState() {
  const state = {
    active: liveRoundActive,
    courseId: liveCourse ? liveCourse.id : null,
    tee: liveSelectedTee,
    mode: liveMode,
    holesList: liveHolesList,
    currentIndex: liveCurrentIndex,
    strokes: liveStrokes,
    putts: livePutts,
    penalties: livePenalties,
    startTime: liveRoundStartTime,
    activeLobbyId: activeLobbyId,
    lobbyActivePlayerIndex: lobbyActivePlayerIndex,
    holeStartTime: liveHoleStartTime,
    holesDuration: liveHolesDuration,
    fir: liveFir
  };
  localStorage.setItem('golf_tracker_live_round', JSON.stringify(state));
}

function checkActiveLiveRound() {
  const saved = localStorage.getItem('golf_tracker_live_round');
  if (saved) {
    try {
      const state = JSON.parse(saved);
      if (state.activeLobbyId && ['G-VACU', 'G-VJ3P', 'G-445P'].includes(state.activeLobbyId)) {
        localStorage.removeItem('golf_tracker_live_round');
        document.getElementById('live-setup-view').style.display = 'block';
        document.getElementById('live-tracker-view').style.display = 'none';
        updateLiveTrackerVisibility(false);
        return;
      }
      if (state.active) {
        liveRoundActive = true;
        liveSelectedTee = state.tee || 'white';
        liveCourse = getCourseForTee(courses.find(c => c.id === state.courseId), liveSelectedTee);
        liveMode = state.mode;
        liveHolesList = state.holesList;
        liveCurrentIndex = state.currentIndex;
        liveStrokes = state.strokes;
        livePutts = state.putts;
        livePenalties = state.penalties || Array(18).fill(0);
        
        // Restore start time and restart timer interval
        liveRoundStartTime = state.startTime || Date.now();
        if (liveTimerInterval) clearInterval(liveTimerInterval);
        liveTimerInterval = setInterval(updateLiveTimer, 1000);
        updateLiveTimer();
        
        // Restore multiplayer state and resume polling
        activeLobbyId = state.activeLobbyId || null;
        lobbyActivePlayerIndex = state.lobbyActivePlayerIndex || 0;
        if (activeLobbyId) {
          startLobbyPolling(activeLobbyId);
        }

        // Select active mode button in setup panel
        document.querySelectorAll('.btn-live-mode').forEach(b => {
          b.classList.toggle('active', b.getAttribute('data-mode') === liveMode);
        });

        // Show live pane
        document.getElementById('live-setup-view').style.display = 'none';
        document.getElementById('live-tracker-view').style.display = 'block';
        updateLiveTrackerVisibility(true);
        
        // Select the "Empezar Salida" nav tab
        document.querySelectorAll('.nav-tab').forEach(b => {
          b.classList.toggle('active', b.getAttribute('data-tab') === 'live');
        });
        document.querySelectorAll('.tab-pane').forEach(p => {
          p.classList.toggle('active', p.id === 'tab-pane-live');
        });

        renderLiveHole();
        return;
      }
    } catch (err) {
      console.error('Error parsing live round state:', err);
      localStorage.removeItem('golf_tracker_live_round');
    }
  }
  document.getElementById('live-setup-view').style.display = 'block';
  document.getElementById('live-tracker-view').style.display = 'none';
  updateLiveTrackerVisibility(false);
}

function cancelLiveRound() {
  if (confirm('¿Estás seguro de cancelar la ronda actual? Se perderán todos los golpes registrados en esta partida.')) {
    if (liveTimerInterval) {
      clearInterval(liveTimerInterval);
      liveTimerInterval = null;
    }
    if (lobbyPollInterval) {
      clearInterval(lobbyPollInterval);
      lobbyPollInterval = null;
    }
    liveRoundStartTime = null;
    activeLobbyId = null;
    lobbyState = null;
    
    liveRoundActive = false;
    liveCourse = null;
    localStorage.removeItem('golf_tracker_live_round');
    
    document.getElementById('live-setup-view').style.display = 'block';
    document.getElementById('live-tracker-view').style.display = 'none';
    updateLiveTrackerVisibility(false);
  }
}

async function finishLiveRound() {
  // If in a multiplayer lobby, ALWAYS ensure we are operating on the current authenticated user's scorecard!
  if (activeLobbyId && lobbyState && lobbyState.players) {
    const myIdx = getMyPlayerIndexInLobby();
    const myPlayer = lobbyState.players[myIdx];
    if (myPlayer) {
      if (lobbyActivePlayerIndex === myIdx) {
        myPlayer.strokes = [...liveStrokes];
        myPlayer.putts = [...livePutts];
        myPlayer.penalties = [...livePenalties];
      } else {
        // We were viewing a peer's card! Restore our own arrays into liveStrokes / livePutts / livePenalties
        liveStrokes = [...(myPlayer.strokes || Array(18).fill(0))];
        livePutts = [...(myPlayer.putts || Array(18).fill(0))];
        livePenalties = [...(myPlayer.penalties || Array(18).fill(0))];
        lobbyActivePlayerIndex = myIdx;
        updateCurrentHoleDisplay();
      }
    }
  }

  let playedHolesCount = 0;
  let totalStrokes = 0;
  let playedPar = 0;

  liveHolesList.forEach(idx => {
    if (liveStrokes[idx] > 0) {
      playedHolesCount++;
      totalStrokes += liveStrokes[idx] + (livePenalties[idx] || 0);
      playedPar += liveCourse.holesPar[idx];
    }
  });

  if (playedHolesCount === 0) {
    alert('Registrá al menos un golpe antes de terminar la salida.');
    return;
  }

  if (confirm('¿Deseas terminar y registrar esta salida?')) {
    // Clear timer interval and get final duration
    if (liveTimerInterval) {
      clearInterval(liveTimerInterval);
      liveTimerInterval = null;
    }
    
    let durationText = '';
    if (liveRoundStartTime) {
      const elapsedMs = Date.now() - liveRoundStartTime;
      const hours = Math.floor(elapsedMs / 3600000);
      const minutes = Math.floor((elapsedMs % 3600000) / 60000);
      if (hours > 0) {
        durationText = hours + 'h ' + minutes + 'm';
      } else {
        durationText = minutes + 'm';
      }
    }
    // Accumulate final hole duration
    const finalIdx = liveHolesList[liveCurrentIndex];
    if (liveHoleStartTime) {
      liveHolesDuration[finalIdx] += (Date.now() - liveHoleStartTime);
    }
    liveHoleStartTime = null;
    liveRoundStartTime = null;

    // Format hole durations
    const holeDurationsTextList = Array(18).fill('-');
    liveHolesList.forEach(idx => {
      if (liveStrokes[idx] > 0) {
        const elapsedMs = liveHolesDuration[idx] || 0;
        const mins = Math.max(1, Math.round(elapsedMs / 60000));
        holeDurationsTextList[idx] = mins + 'm';
      }
    });
    const holeDurationsStr = holeDurationsTextList.join(',');

    // Format FIR text list
    const firTextList = Array(18).fill('-');
    liveHolesList.forEach(idx => {
      if (liveStrokes[idx] > 0) {
        firTextList[idx] = liveFir[idx] || '-';
      }
    });
    const firStr = firTextList.join(',');

    // Lobby completion steps
    let companionNotes = '';
    if (activeLobbyId && lobbyState && lobbyState.players) {
      // Fetch latest remote lobby state first so companionScores includes peers' final scores
      try {
        const { data: latestLobby } = await supabaseClient
          .from('golf_live_lobbies')
          .select('*')
          .eq('id', activeLobbyId)
          .single();
        if (latestLobby && Array.isArray(latestLobby.players) && latestLobby.players.length > 0) {
          lobbyState = latestLobby;
        }
      } catch (fetchErr) {
        console.warn('Error fetching latest lobby on finish:', fetchErr);
      }

      const myIdx = getMyPlayerIndexInLobby();
      let myPlayer = lobbyState.players[myIdx];
      if (myPlayer) {
        myPlayer.finished = true;
        myPlayer.strokes = [...liveStrokes];
        myPlayer.putts = [...livePutts];
        myPlayer.penalties = [...livePenalties];
      }
      
      const allFinished = lobbyState.players.every(p => p.finished);
      try {
        await supabaseClient.from('golf_live_lobbies').update({
          players: lobbyState.players,
          status: allFinished ? 'finished' : 'active',
          updated_at: new Date().toISOString()
        }).eq('id', activeLobbyId);
      } catch (err) {
        console.error('Error marking player finished in lobby:', err);
      }
      
      const companionScores = lobbyState.players
        .filter((_, idx) => idx !== myIdx)
        .map(p => {
          const pPens = p.penalties || Array(18).fill(0);
          const pStrokesArr = p.strokes || Array(18).fill(0);
          const pStrokes = pStrokesArr.reduce((sum, s, idx) => sum + s + (pPens[idx] || 0), 0);
          const pPar = liveHolesList.reduce((sum, hIdx) => sum + (pStrokesArr[hIdx] > 0 ? liveCourse.holesPar[hIdx] : 0), 0);
          const pDiff = pStrokes - pPar;
          const pDiffText = pDiff === 0 ? 'E' : (pDiff > 0 ? ('+' + pDiff) : pDiff);
          const hStr = Array.from({length: 18}, (_, i) => (pStrokesArr[i] > 0 ? (pStrokesArr[i] + (pPens[i] || 0)) : 0)).join(',');
          const displayName = normalizeFriendName(p.name);
          return displayName + ' (' + pStrokes + ' golpes, ' + pDiffText + ')' + (hStr ? ' [H:' + hStr + ']' : '');
        });
      
      if (companionScores.length > 0) {
        companionNotes = ' | Compañeros: ' + companionScores.join(', ');
      }
      
      if (lobbyPollInterval) clearInterval(lobbyPollInterval);
      activeLobbyId = null;
      lobbyState = null;
    }

    const courseRating = liveCourse.courseRating;
    const slopeRating = liveCourse.slopeRating;

    let scoreDiff = 0;
    if (playedHolesCount === 18) {
      scoreDiff = (totalStrokes - courseRating) * (113 / slopeRating);
    } else {
      const rating9 = courseRating / 2;
      const slope9 = slopeRating;
      const diff9 = (totalStrokes - rating9) * (113 / slope9);
      scoreDiff = diff9 * 2.0;
    }

    let gpsShotsNote = '';
    if (liveRoundShots && liveRoundShots.length > 0) {
      const summaryShots = liveRoundShots.map(s => `H${s.holeNum}:${s.club}(${s.distanceM}m)`).join(', ');
      gpsShotsNote = ' | GPS: ' + summaryShots;
    }

    const newRound = {
      id: 'round_' + Date.now(),
      courseId: liveCourse.id,
      date: new Date().toISOString().split('T')[0],
      strokes: [...liveStrokes],
      putts: [...livePutts],
      penalties: [...livePenalties],
      totalStrokes: totalStrokes,
      playedPar: playedPar,
      scoreDifferential: scoreDiff,
      notes: 'Ronda en tiempo real' + (durationText ? ' | Duración: ' + durationText : '') + companionNotes + (holeDurationsStr ? ' | Hoyos: ' + holeDurationsStr : '') + (firStr ? ' | FIR: ' + firStr : '') + gpsShotsNote,
      shots: [...liveRoundShots],
      course: liveCourse
    };

    try {
      if (supabaseConnected && supabaseClient && userSession && userSession.user) {
        const { error } = await supabaseClient.from('golf_rounds').insert({
          id: newRound.id,
          user_id: userSession.user.id,
          course_id: liveCourse.id,
          date: newRound.date,
          strokes: liveStrokes,
          putts: livePutts,
          penalties: livePenalties,
          total_strokes: totalStrokes,
          played_par: playedPar,
          score_differential: scoreDiff,
          notes: newRound.notes
        });
        if (error) throw error;
        alert('¡Ronda registrada en la nube con éxito!');
      } else {
        rounds.unshift(newRound);
        saveData('golf_tracker_rounds', rounds);
        alert('¡Ronda registrada localmente!');
      }
      
      localStorage.removeItem('golf_tracker_live_round');
      liveRoundShots = [];
      localStorage.removeItem('golf_tracker_active_shots');
      if (activeGpsTracking) cancelGpsShotTracking();
      liveRoundActive = false;
      liveCourse = null;

      // Reset UI to setup view
      document.getElementById('live-setup-view').style.display = 'block';
      document.getElementById('live-tracker-view').style.display = 'none';
      updateLiveTrackerVisibility(false);

      // Reload dashboards & switch to History tab
      await loadData();

      // Trigger tab active UI switch
      document.querySelectorAll('.nav-tab').forEach(b => {
        b.classList.toggle('active', b.getAttribute('data-tab') === 'history');
      });
      document.querySelectorAll('.tab-pane').forEach(p => {
        p.classList.toggle('active', p.id === 'tab-pane-history');
      });

    } catch (err) {
      alert('Error al finalizar ronda: ' + err.message);
    }
  }
}


// ---- Achievements & Personal Records Logic ----
function updateAchievements() {
  const container = document.getElementById('achievements-container');
  if (!container) return;
  container.innerHTML = '';

  const totalRounds = rounds.length;

  // 1. Salida Histórica
  let achFirst = { unlocked: false, val: '', desc: 'Completá tu primera salida de golf', title: 'Salida Histórica', icon: '🚀' };
  if (totalRounds > 0) {
    const oldestRound = rounds[totalRounds - 1];
    achFirst.unlocked = true;
    achFirst.val = 'Registrada el ' + formatDate(oldestRound.date);
  }

  // 2. Mejor Ronda 9H (Ida)
  let achIda = { unlocked: false, val: '', desc: 'Hacé tu mejor score en el hoyo 1 al 9', title: 'Récord de Ida (9H)', icon: '⛳' };
  let bestIdaStrokes = Infinity;
  let bestIdaCourse = '';
  let bestIdaDate = '';
  
  // 3. Mejor Ronda 9H (Vuelta)
  let achVuelta = { unlocked: false, val: '', desc: 'Hacé tu mejor score en el hoyo 10 al 18', title: 'Récord de Vuelta (9H)', icon: '🏹' };
  let bestVueltaStrokes = Infinity;
  let bestVueltaCourse = '';
  let bestVueltaDate = '';

  // 4. Ronda Limpia
  let achClean = { unlocked: false, val: '', desc: 'Jugá al menos 9 hoyos con 0 tiros de multa', title: 'Ronda Limpia', icon: '🛡️' };
  let cleanRoundCourse = '';
  let cleanRoundDate = '';

  // 5. Putting Master
  let achPutt = { unlocked: false, val: '', desc: 'Hacé menos de 1.8 putts promedio (máx 16 en 9H)', title: 'Putting Master', icon: '🎯' };
  let bestPuttSum = Infinity;
  let bestPuttCourse = '';
  let bestPuttDate = '';

  // 6. Gran Par
  let achPars = { unlocked: false, val: '', desc: 'Hacé al menos 3 pars o mejores en una ronda', title: 'Gran Par', icon: '👑' };
  let bestParsCount = 0;
  let bestParsCourse = '';
  let bestParsDate = '';

  rounds.forEach(r => {
    const frontStrokes = r.strokes.slice(0, 9);
    const backStrokes = r.strokes.slice(9, 18);
    const frontPlayed = frontStrokes.filter(s => s > 0).length === 9;
    const backPlayed = backStrokes.filter(s => s > 0).length === 9;
    const playedHoles = r.strokes.filter(s => s > 0).length;

    const courseNameShort = r.course.name.split(' - ')[0];

    // Ida
    if (frontPlayed) {
      const sum = frontStrokes.reduce((a, b) => a + b, 0);
      if (sum < bestIdaStrokes) {
        bestIdaStrokes = sum;
        bestIdaCourse = courseNameShort;
        bestIdaDate = formatDate(r.date);
      }
    }
    // Vuelta
    if (backPlayed) {
      const sum = backStrokes.reduce((a, b) => a + b, 0);
      if (sum < bestVueltaStrokes) {
        bestVueltaStrokes = sum;
        bestVueltaCourse = courseNameShort;
        bestVueltaDate = formatDate(r.date);
      }
    }

    // Clean Round (0 penalties on >= 9 holes)
    if (playedHoles >= 9 && r.penalties) {
      const totalPens = r.penalties.reduce((a, b) => a + b, 0);
      if (totalPens === 0) {
        achClean.unlocked = true;
        cleanRoundCourse = courseNameShort;
        cleanRoundDate = formatDate(r.date);
      }
    }

    // Putting Master (max 16 putts in 9 holes)
    if (r.putts) {
      if (frontPlayed) {
        const sum = r.putts.slice(0, 9).reduce((a, b) => a + b, 0);
        if (sum <= 16 && sum < bestPuttSum) {
          bestPuttSum = sum;
          bestPuttCourse = courseNameShort + ' (Ida)';
          bestPuttDate = formatDate(r.date);
        }
      }
      if (backPlayed) {
        const sum = r.putts.slice(9, 18).reduce((a, b) => a + b, 0);
        if (sum <= 16 && sum < bestPuttSum) {
          bestPuttSum = sum;
          bestPuttCourse = courseNameShort + ' (Vta)';
          bestPuttDate = formatDate(r.date);
        }
      }
    }

    // Gran Par (count pars or birdies)
    let parsCount = 0;
    r.strokes.forEach((stroke, idx) => {
      if (stroke > 0) {
        const diff = stroke - r.course.holesPar[idx];
        if (diff <= 0) parsCount++;
      }
    });
    if (parsCount >= 3) {
      achPars.unlocked = true;
      if (parsCount > bestParsCount) {
        bestParsCount = parsCount;
        bestParsCourse = courseNameShort;
        bestParsDate = formatDate(r.date);
      }
    }
  });

  // Assign Unlocked data
  if (bestIdaStrokes !== Infinity) {
    achIda.unlocked = true;
    achIda.val = bestIdaStrokes + ' golpes en ' + bestIdaCourse + ' (' + bestIdaDate + ')';
  }
  if (bestVueltaStrokes !== Infinity) {
    achVuelta.unlocked = true;
    achVuelta.val = bestVueltaStrokes + ' golpes en ' + bestVueltaCourse + ' (' + bestVueltaDate + ')';
  }
  if (achClean.unlocked) {
    achClean.val = cleanRoundCourse + ' (' + cleanRoundDate + ')';
  }
  if (bestPuttSum !== Infinity) {
    achPutt.unlocked = true;
    const avg = (bestPuttSum / 9).toFixed(1);
    achPutt.val = bestPuttSum + ' putts (' + avg + '/H) en ' + bestPuttCourse + ' (' + bestPuttDate + ')';
  }
  if (achPars.unlocked) {
    achPars.val = bestParsCount + ' Pars o + en ' + bestParsCourse + ' (' + bestParsDate + ')';
  }

  const list = [achFirst, achIda, achVuelta, achClean, achPutt, achPars];

  list.forEach(ach => {
    const card = document.createElement('div');
    card.className = 'achievement-card ' + (ach.unlocked ? 'unlocked' : 'locked');
    
    card.innerHTML = `
      <div class="achievement-icon">${ach.icon}</div>
      <div class="achievement-info">
        <span class="achievement-title">${ach.title}</span>
        <span class="achievement-desc">${ach.unlocked ? ach.val : ach.desc}</span>
      </div>
    `;
    container.appendChild(card);
  });
}


// ---- Edit Round Form Populate Logic ----
window.editRound = function(roundId) {
  const round = rounds.find(r => r.id === roundId);
  if (!round) return;

  editingRoundId = roundId;

  // Open the register modal
  openModal('modal-register');

  // Change title and button text for edit mode
  const titleEl = document.getElementById('modal-register').querySelector('.modal-title');
  if (titleEl) titleEl.textContent = 'Editar Salida';
  const submitBtn = document.getElementById('modal-register').querySelector('button[type="submit"]');
  if (submitBtn) submitBtn.textContent = 'Guardar Cambios';

  // Pre-fill fields
  document.getElementById('reg-date').value = round.date;
  document.getElementById('reg-course-select').value = round.courseId;
  // Parse FIR values from notes
  let manualFir = Array(18).fill('-');
  if (round.notes && round.notes.includes(' | FIR: ')) {
    const parts = round.notes.split(' | FIR: ');
    const firPart = parts[1].split(' | ')[0];
    manualFir = firPart.split(',');
  }
  activeRegisterFir = manualFir;

  let cleanNotes = round.notes || '';
  if (cleanNotes.includes(' | FIR: ')) {
    cleanNotes = cleanNotes.split(' | FIR: ')[0];
  }
  if (cleanNotes.includes(' | Hoyos: ')) {
    cleanNotes = cleanNotes.split(' | Hoyos: ')[0];
  }
  document.getElementById('reg-notes').value = cleanNotes;

  // Determine modality (front, back, full)
  const frontStrokes = round.strokes.slice(0, 9);
  const backStrokes = round.strokes.slice(9, 18);
  const frontPlayed = frontStrokes.filter(s => s > 0).length > 0;
  const backPlayed = backStrokes.filter(s => s > 0).length > 0;

  if (frontPlayed && !backPlayed) {
    activeRoundMode = 'front';
  } else if (!frontPlayed && backPlayed) {
    activeRoundMode = 'back';
  } else {
    activeRoundMode = 'full';
  }

  // Update modality selector buttons active state
  document.querySelectorAll('.btn-modalidad').forEach(b => {
    b.classList.toggle('active', b.getAttribute('data-mode') === activeRoundMode);
  });

  // Pre-fill score grids arrays
  activeRegisterStrokes = [...round.strokes];
  activeRegisterPutts = round.putts ? [...round.putts] : Array(18).fill(2);
  activeRegisterPenalties = round.penalties ? [...round.penalties] : Array(18).fill(0);

  // Auto toggle advanced stats ON if they had putts/penalties logged
  const hasPutts = round.putts && round.putts.some(p => p !== 2 && p > 0);
  const hasPens = round.penalties && round.penalties.some(p => p > 0);
  showAdvancedStats = hasPutts || hasPens;
  const advBtn = document.getElementById('btn-toggle-advanced-stats');
  if (advBtn) advBtn.classList.toggle('active', showAdvancedStats);

  // Render inputs and update sums
  renderScorecardInputs(round.course);
  updateRegistrationTotals(round.course);
};


// ---- Supabase Cloud Database integration Helpers ----
function loadLocalDataFallback() {
  const savedCourses = localStorage.getItem('golf_tracker_courses');
  const savedRounds = localStorage.getItem('golf_tracker_rounds');

  if (savedCourses) {
    const parsed = JSON.parse(savedCourses);
    courses = parsed.map(c => {
      const def = DEFAULT_COURSES.find(dc => dc.id === c.id || dc.name.toLowerCase().includes(c.name.split(' (')[0].toLowerCase()));
      if (def) {
        return {
          ...c,
          par: def.par ?? c.par,
          courseRating: def.courseRating ?? c.courseRating,
          slopeRating: def.slopeRating ?? c.slopeRating,
          holesPar: def.holesPar || c.holesPar,
          strokeIndex: def.strokeIndex || c.strokeIndex,
          tees: def.tees || c.tees
        };
      }
      return c;
    });
    DEFAULT_COURSES.forEach(dc => {
      if (!courses.some(mc => mc.id === dc.id)) {
        courses.push(dc);
      }
    });
  } else {
    courses = [...DEFAULT_COURSES];
  }

  if (savedRounds) rounds = JSON.parse(savedRounds);
  else rounds = [];

  rounds.forEach(r => {
    r.course = courses.find(c => c.id === r.courseId) || DEFAULT_COURSES[0];
  });
}

function initSupabase() {
  const url = "https://vqwyrzydgcjndopcdfga.supabase.co";
  const key = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZxd3lyenlkZ2NqbmRvcGNkZmdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY4MzY5NjMsImV4cCI6MjA5MjQxMjk2M30.D71zmKDrVhSN9HjwOhBiBqyryqe_EV6Rtsk7uCdVSWc";
  
  try {
    supabaseClient = window.supabase.createClient(url, key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    });
    supabaseConnected = true;
    checkUserSession();
  } catch (err) {
    console.error('Error al inicializar Supabase:', err);
    supabaseConnected = false;
  }
}



async function checkUserSession() {
  if (!supabaseClient) return;
  
  const { data: { session }, error } = await supabaseClient.auth.getSession();
  if (error) {
    console.error('Error al obtener sesión:', error);
    return;
  }
  
  handleAuthStateChange(session);
  
  // Listen to auth changes
  supabaseClient.auth.onAuthStateChange((event, session) => {
    handleAuthStateChange(session);
  });
}

function handleAuthStateChange(session) {
  userSession = session;
  updateAccountUI();
  
  if (session && session.user) {
    syncLocalDataToCloud();
  }
  
  loadData();
}

function updateAccountUI() {
  const authBtn = document.getElementById('btn-auth-action');
  const emailDisplay = document.getElementById('user-email-display');
  const card = document.getElementById('account-status-card');

  if (userSession && userSession.user) {
    const userEmail = userSession.user.email || 'Usuario';

    if (authBtn) {
      authBtn.innerHTML = '<span>👤 Salir</span>';
      authBtn.classList.remove('btn-outline');
      authBtn.classList.add('hover-red');
      authBtn.title = `Sesión iniciada como ${userEmail} (Tocar para cerrar sesión)`;
    }
    if (emailDisplay) {
      emailDisplay.textContent = userEmail;
      emailDisplay.style.display = 'inline-block';
    }

    if (card) {
      card.innerHTML = `
        <div style="display: flex; align-items: center; gap: 0.5rem;">
          <span style="font-size: 1.15rem;">🟢</span>
          <div>
            <span style="font-size: 0.62rem; color: #34d399; text-transform: uppercase; font-weight: 800; display: block; letter-spacing: 0.03em;">Sesión Cloud Activa</span>
            <strong style="font-size: 0.8rem; color: #ffffff;">${userEmail}</strong>
          </div>
        </div>
        <button type="button" class="btn btn-xs btn-outline" id="btn-card-logout" style="border-color: rgba(239, 68, 68, 0.4); color: #f87171; font-weight: 700; padding: 0.35rem 0.75rem; border-radius: 0.35rem;">
          Cerrar Sesión
        </button>
      `;
      const btnLogout = document.getElementById('btn-card-logout');
      if (btnLogout) {
        btnLogout.addEventListener('click', async () => {
          if (confirm('¿Deseas cerrar la sesión?')) {
            await supabaseClient.auth.signOut();
            alert('Sesión cerrada.');
          }
        });
      }
    }
  } else {
    if (authBtn) {
      authBtn.innerHTML = '<span>🔐 Iniciar Sesión</span>';
      authBtn.classList.add('btn-outline');
      authBtn.classList.remove('hover-red');
      authBtn.title = 'Iniciar sesión en GolfeAR';
    }
    if (emailDisplay) {
      emailDisplay.style.display = 'none';
    }

    if (card) {
      card.innerHTML = `
        <div style="display: flex; align-items: center; gap: 0.5rem;">
          <span style="font-size: 1.15rem;">☁️</span>
          <div>
            <span style="font-size: 0.62rem; color: #fbbf24; text-transform: uppercase; font-weight: 800; display: block; letter-spacing: 0.03em;">Modo Local (Sin Conectar)</span>
            <span style="font-size: 0.72rem; color: var(--text-muted); display: block;">Iniciá sesión para ver tus salidas sincronizadas en la nube.</span>
          </div>
        </div>
        <button type="button" class="btn btn-xs btn-primary" id="btn-card-login" style="font-weight: 700; padding: 0.38rem 0.85rem; border-radius: 0.35rem; background: linear-gradient(135deg, #2563eb, #1d4ed8);">
          🔐 Iniciar Sesión
        </button>
      `;
      const btnLogin = document.getElementById('btn-card-login');
      if (btnLogin) {
        btnLogin.addEventListener('click', () => {
          const errMsgEl = document.getElementById('auth-error-msg');
          if (errMsgEl) errMsgEl.style.display = 'none';
          openModal('modal-auth');
        });
      }
    }
  }
}

async function syncLocalDataToCloud() {
  if (!supabaseConnected || !supabaseClient || !userSession || !userSession.user) return;
  
  const savedCourses = localStorage.getItem('golf_tracker_courses');
  const savedRounds = localStorage.getItem('golf_tracker_rounds');
  
  let localCourses = [];
  let localRounds = [];
  
  if (savedCourses) localCourses = JSON.parse(savedCourses);
  if (savedRounds) localRounds = JSON.parse(savedRounds);
  
  // 1. Sync all possible courses (both default and custom) using bulk upsert to prevent race conditions
  const allCoursesToSync = [...DEFAULT_COURSES, ...localCourses];
  
  // Deduplicate courses by id to prevent PostgreSQL Cardinality Violation (21000)
  const uniqueCoursesMap = new Map();
  allCoursesToSync.forEach(c => {
    uniqueCoursesMap.set(c.id, c);
  });
  const uniqueCourses = Array.from(uniqueCoursesMap.values());

  const coursesData = uniqueCourses.map(c => ({
    id: c.id,
    user_id: userSession.user.id,
    name: c.name,
    par: c.par,
    course_rating: c.courseRating,
    slope_rating: c.slopeRating,
    holes_par: c.holesPar
  }));
  
  try {
    const { error } = await supabaseClient.from('golf_courses').upsert(coursesData);
    if (error) throw error;
  } catch (err) {
    console.error('Error al sincronizar canchas:', err);
  }

  // 2. Sync local rounds
  if (localRounds.length > 0) {
    let syncedCount = 0;
    for (const r of localRounds) {
      try {
        const { data } = await supabaseClient.from('golf_rounds').select('id').eq('id', r.id).maybeSingle();
        if (!data) {
          const { error } = await supabaseClient.from('golf_rounds').insert({
            id: r.id,
            user_id: userSession.user.id,
            course_id: r.courseId,
            date: r.date,
            strokes: r.strokes,
            putts: r.putts,
            penalties: r.penalties,
            total_strokes: r.totalStrokes,
            played_par: r.playedPar,
            score_differential: r.scoreDifferential,
            notes: r.notes || null
          });
          if (!error) syncedCount++;
        }
      } catch (err) {
        console.error('Error al sincronizar ronda:', err);
      }
    }
    
    if (syncedCount > 0) {
      alert('¡Sincronización completa! Se subieron ' + syncedCount + ' rondas locales a tu cuenta en la nube.');
      localStorage.removeItem('golf_tracker_rounds');
    }
  }
}

// Automatically trigger Supabase Client setup on page load
initSupabase();


// ====================================================================
// MULTIPLAYER LIVE LOBBY FUNCTIONS (👥 Jugar con Amigos)
// ====================================================================

function startMultiplayerRoundSetup() {
  if (!supabaseConnected || !supabaseClient || !userSession || !userSession.user) {
    alert('¡Iniciá sesión en la nube para poder jugar con amigos!');
    return;
  }
  const courseId = document.getElementById('live-course-select').value;
  createMultiplayerLobby(courseId);
}

async function createMultiplayerLobby(courseId) {
  const course = courses.find(c => c.id === courseId);
  if (!course) return;

  // Read current active modality button from the UI
  const activeBtn = document.querySelector('.btn-live-mode.active');
  liveMode = activeBtn ? activeBtn.getAttribute('data-mode') : 'front';

  liveHoleStartTime = Date.now();
  liveHolesDuration = Array(18).fill(0);
  const lobbyId = generateShortLobbyId();
  const myName = userSession.user.email.split('@')[0];

  let holesForLobby = Array.from({length: 18}, (_, i) => i);
  if (liveMode === 'front') {
    holesForLobby = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  } else if (liveMode === 'back') {
    holesForLobby = [9, 10, 11, 12, 13, 14, 15, 16, 17];
  }

  const lobbyObj = {
    id: lobbyId,
    course_id: courseId,
    creator_id: userSession.user.id,
    creator_name: myName,
    status: 'active',
    players: [
      {
        name: myName,
        user_id: userSession.user.id,
        strokes: Array(18).fill(0),
        putts: Array(18).fill(0),
        penalties: Array(18).fill(0),
        live_mode: liveMode,
        holes_list: holesForLobby
      }
    ]
  };

  try {
    const { error } = await supabaseClient.from('golf_live_lobbies').insert(lobbyObj);
    if (error) throw error;

    liveCourse = getCourseForTee(course, liveSelectedTee);
    liveRoundActive = true;
    liveCurrentIndex = 0;
    activeLobbyId = lobbyId;
    lobbyState = lobbyObj;
    lobbyActivePlayerIndex = 0;

    // Configure holes list based on modality
    if (liveMode === 'front') {
      liveHolesList = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    } else if (liveMode === 'back') {
      liveHolesList = [9, 10, 11, 12, 13, 14, 15, 16, 17];
    } else {
      liveHolesList = Array.from({length: 18}, (_, i) => i);
    }

    // Reset arrays locally
    liveStrokes = Array(18).fill(0);
    livePutts = Array(18).fill(0);
    livePenalties = Array(18).fill(0);

    liveRoundStartTime = Date.now();
    if (liveTimerInterval) clearInterval(liveTimerInterval);
    liveTimerInterval = setInterval(updateLiveTimer, 1000);
    updateLiveTimer();

    // UI transition
    document.getElementById('live-setup-view').style.display = 'none';
    document.getElementById('live-tracker-view').style.display = 'block';

    startLobbyPolling(lobbyId);
    renderLiveHole();
    saveLiveRoundState();
  } catch (err) {
    alert('Error al crear partida multijugador: ' + err.message);
  }
}

function startLobbyPolling(lobbyId) {
  if (lobbyPollInterval) clearInterval(lobbyPollInterval);
  lobbyPollInterval = setInterval(async () => {
    await syncLobby(lobbyId);
  }, 4000);
  syncLobby(lobbyId);
}

async function syncLobby(lobbyId) {
  if (!supabaseClient || !liveRoundActive) return;

  try {
    const { data, error } = await supabaseClient
      .from('golf_live_lobbies')
      .select('*')
      .eq('id', lobbyId)
      .single();

    if (error || !data || !data.players) return;

    const myIdx = getMyPlayerIndexInLobby();

    // Notify if creator finished and we haven't been notified
    const creatorFinished = data.players[0] && data.players[0].finished;
    if (creatorFinished && myIdx !== 0 && !window._creatorFinishedToastShown) {
      window._creatorFinishedToastShown = true;
      showPremiumToast('⛳ El creador finalizó su tarjeta. Podés seguir jugando y terminar a tu ritmo.');
    }

    if (data.status === 'finished' && data.players[myIdx] && data.players[myIdx].finished) {
      if (lobbyPollInterval) clearInterval(lobbyPollInterval);
      return;
    }

    // Merge remote peer player data while preserving our own local active state!
    if (!lobbyState) lobbyState = data;
    data.players.forEach((remotePlayer, pIdx) => {
      if (pIdx !== myIdx) {
        if (!lobbyState.players[pIdx]) {
          lobbyState.players[pIdx] = remotePlayer;
        } else {
          lobbyState.players[pIdx].strokes = remotePlayer.strokes;
          lobbyState.players[pIdx].putts = remotePlayer.putts;
          lobbyState.players[pIdx].penalties = remotePlayer.penalties;
          lobbyState.players[pIdx].finished = remotePlayer.finished;
        }
      }
    });

    // If currently viewing another player's scorecard, update view from their remote scores
    if (lobbyActivePlayerIndex !== myIdx) {
      const peer = lobbyState.players[lobbyActivePlayerIndex];
      if (peer) {
        liveStrokes = [...peer.strokes];
        livePutts = [...peer.putts];
        livePenalties = [...(peer.penalties || Array(18).fill(0))];
        updateCurrentHoleDisplay();
      }
    } else {
      // We are viewing our own card: ensure local arrays match our player entry
      if (lobbyState.players[myIdx]) {
        lobbyState.players[myIdx].strokes = [...liveStrokes];
        lobbyState.players[myIdx].putts = [...livePutts];
        lobbyState.players[myIdx].penalties = [...livePenalties];
      }
      renderLiveMultiplayerTabs();
    }

    // If the live group leaderboard modal is currently open, refresh it with latest scores
    const liveLeaderboardModal = document.getElementById('modal-live-leaderboard');
    if (liveLeaderboardModal && liveLeaderboardModal.style.display === 'flex') {
      openLiveLeaderboardModal();
    }
  } catch (err) {
    console.error('Error in lobby sync:', err);
  }
}

async function joinMultiplayerLobby(lobbyId) {
  if (!supabaseClient) {
    alert('Iniciá sesión en la nube antes de poder unirte a un juego.');
    return;
  }

  try {
    const { data, error } = await supabaseClient
      .from('golf_live_lobbies')
      .select('*')
      .eq('id', lobbyId)
      .single();

    if (error || !data) {
      alert('No se pudo encontrar la partida multijugador.');
      return;
    }

    if (data.status === 'finished') {
      openFinishedLobbyLeaderboard(data);
      return;
    }

    // Retrieve course
    // If courses aren't loaded yet, wait 1.5 seconds and retry
    if (courses.length === 0) {
      setTimeout(() => joinMultiplayerLobby(lobbyId), 1500);
      return;
    }

    const lobbyCourse = courses.find(c => c.id === data.course_id);
    if (!lobbyCourse) {
      alert('No tenés agregada la cancha en la que se juega la partida.');
      return;
    }

    // Check if player is already in lobby
    let myIndex = -1;
    const localName = localStorage.getItem('golf_tracker_lobby_player_name');
    if (userSession && userSession.user) {
      myIndex = data.players.findIndex(p => p.user_id === userSession.user.id);
    } else if (localName) {
      myIndex = data.players.findIndex(p => p.name === localName);
    }

    // Determine creator's selected modality & holes
    const creatorPlayer = data.players && data.players[0] ? data.players[0] : null;
    const creatorMode = (creatorPlayer && creatorPlayer.live_mode) ? creatorPlayer.live_mode : (data.live_mode || 'front');
    const creatorHoles = (creatorPlayer && creatorPlayer.holes_list) ? creatorPlayer.holes_list : (data.holes_list || null);

    let assignedHolesList = Array.from({length: 18}, (_, i) => i);
    let assignedMode = 'full';
    if (creatorHoles && Array.isArray(creatorHoles) && creatorHoles.length > 0) {
      assignedHolesList = [...creatorHoles];
      assignedMode = creatorMode || (assignedHolesList.length === 18 ? 'full' : (assignedHolesList[0] === 0 ? 'front' : 'back'));
    } else if (creatorMode === 'front') {
      assignedHolesList = [0, 1, 2, 3, 4, 5, 6, 7, 8];
      assignedMode = 'front';
    } else if (creatorMode === 'back') {
      assignedHolesList = [9, 10, 11, 12, 13, 14, 15, 16, 17];
      assignedMode = 'back';
    }

    if (myIndex !== -1) {
      // Resume round
      liveCourse = getCourseForTee(lobbyCourse, liveSelectedTee);
      liveRoundActive = true;
      liveCurrentIndex = 0;
      activeLobbyId = lobbyId;
      lobbyState = data;
      lobbyActivePlayerIndex = myIndex;
      
      liveHolesList = assignedHolesList;
      liveMode = assignedMode;
      liveRoundStartTime = new Date(data.created_at).getTime();

      // UI Transitions
      document.getElementById('live-setup-view').style.display = 'none';
      document.getElementById('live-tracker-view').style.display = 'block';

      // Sync active mode buttons in UI
      document.querySelectorAll('.btn-live-mode').forEach(b => {
        b.classList.toggle('active', b.getAttribute('data-mode') === liveMode);
      });

      // Switch active tab view
      document.querySelectorAll('.nav-tab').forEach(b => {
        b.classList.toggle('active', b.getAttribute('data-tab') === 'live');
      });
      document.querySelectorAll('.tab-pane').forEach(p => {
        p.classList.toggle('active', p.id === 'tab-pane-live');
      });

      startLobbyPolling(lobbyId);
      renderLiveHole();
      saveLiveRoundState();
      return;
    }

    // Ask to Join Modal
    document.getElementById('modal-join-lobby').style.display = 'flex';
    
    let modeText = '18 Hoyos';
    if (assignedMode === 'front') modeText = 'Ida (H1-9)';
    else if (assignedMode === 'back') modeText = 'Vuelta (H10-18)';
    
    document.getElementById('join-lobby-message').innerHTML = 'Te invitaron a jugar una ronda de golf con <strong>"' + data.creator_name + '"</strong> en la cancha <strong>' + lobbyCourse.name.split(' - ')[0] + '</strong> (' + modeText + ').';
    
    const loggedInBox = document.getElementById('join-logged-in-box');
    const loggedInEmail = document.getElementById('join-logged-in-email');
    const choiceBox = document.getElementById('join-auth-choice-box');
    const nameGroup = document.getElementById('join-player-name-group');
    const nameInput = document.getElementById('join-player-name');
    const btnChoiceLogin = document.getElementById('btn-choice-login');
    const btnChoiceGuest = document.getElementById('btn-choice-guest');

    if (userSession && userSession.user) {
      if (loggedInBox) loggedInBox.style.display = 'block';
      if (loggedInEmail) loggedInEmail.textContent = userSession.user.email;
      if (choiceBox) choiceBox.style.display = 'none';
      if (nameGroup) nameGroup.style.display = 'none';
      if (nameInput) nameInput.value = userSession.user.email.split('@')[0];
    } else {
      if (loggedInBox) loggedInBox.style.display = 'none';
      if (choiceBox) choiceBox.style.display = 'flex';
      if (nameGroup) nameGroup.style.display = 'none';
      if (nameInput) nameInput.value = '';

      if (btnChoiceGuest) {
        btnChoiceGuest.onclick = () => {
          choiceBox.style.display = 'none';
          nameGroup.style.display = 'flex';
          nameInput.focus();
        };
      }

      if (btnChoiceLogin) {
        btnChoiceLogin.onclick = () => {
          localStorage.setItem('golf_tracker_pending_join_lobby', lobbyId);
          document.getElementById('modal-join-lobby').style.display = 'none';
          openModal('modal-auth');
        };
      }
    }

    // Set confirm join listener
    const confirmBtn = document.getElementById('btn-confirm-join-lobby');
    confirmBtn.onclick = async () => {
      let enteredName = '';
      if (userSession && userSession.user) {
        enteredName = userSession.user.email.split('@')[0];
      } else {
        enteredName = nameInput.value.trim();
        if (!enteredName) {
          choiceBox.style.display = 'none';
          nameGroup.style.display = 'flex';
          nameInput.focus();
          alert('Por favor ingresá tu nombre antes de entrar.');
          return;
        }
      }

      const newPlayer = {
        name: enteredName,
        user_id: (userSession && userSession.user) ? userSession.user.id : null,
        strokes: Array(18).fill(0),
        putts: Array(18).fill(0),
        penalties: Array(18).fill(0),
        live_mode: assignedMode,
        holes_list: assignedHolesList
      };

      const updatedPlayers = [...data.players, newPlayer];

      try {
        const { error: updErr } = await supabaseClient
          .from('golf_live_lobbies')
          .update({ players: updatedPlayers, updated_at: new Date().toISOString() })
          .eq('id', lobbyId);

        if (updErr) throw updErr;

        localStorage.setItem('golf_tracker_lobby_player_name', enteredName);
        document.getElementById('modal-join-lobby').style.display = 'none';

        // Load into state
        liveCourse = getCourseForTee(lobbyCourse, liveSelectedTee);
        liveRoundActive = true;
        liveCurrentIndex = 0;
        activeLobbyId = lobbyId;
        lobbyActivePlayerIndex = updatedPlayers.length - 1; // Focus on ourselves
        lobbyState = { ...data, players: updatedPlayers };

        liveHolesList = assignedHolesList;
        liveMode = assignedMode;
        liveRoundStartTime = Date.now();

        // UI transitions
        document.getElementById('live-setup-view').style.display = 'none';
        document.getElementById('live-tracker-view').style.display = 'block';

        document.querySelectorAll('.btn-live-mode').forEach(b => {
          b.classList.toggle('active', b.getAttribute('data-mode') === liveMode);
        });

        document.querySelectorAll('.nav-tab').forEach(b => {
          b.classList.toggle('active', b.getAttribute('data-tab') === 'live');
        });
        document.querySelectorAll('.tab-pane').forEach(p => {
          p.classList.toggle('active', p.id === 'tab-pane-live');
        });

        startLobbyPolling(lobbyId);
        renderLiveHole();
        saveLiveRoundState();
      } catch (err) {
        alert('Error al unirse a la partida: ' + err.message);
      }
    };
  } catch (err) {
    alert('Error al conectar con la invitación: ' + err.message);
  }
}


// ==========================================
// ROBUST LOCAL-FIRST MULTIPLAYER SYNC & UI
// ==========================================

let lobbyDbUpdateTimeout = null;
let isDbUpdateInProgress = false;
let hasPendingDbUpdate = false;

function getMyPlayerIndexInLobby() {
  if (!lobbyState || !lobbyState.players) return 0;
  if (userSession && userSession.user) {
    const idx = lobbyState.players.findIndex(p => p.user_id === userSession.user.id);
    if (idx !== -1) return idx;
  }
  const localName = localStorage.getItem('golf_tracker_lobby_player_name');
  if (localName) {
    const idx = lobbyState.players.findIndex(p => p.name && p.name.toLowerCase() === localName.toLowerCase());
    if (idx !== -1) return idx;
  }
  return 0;
}

function updateCurrentHoleDisplay() {
  if (!liveRoundActive || !liveCourse) return;
  const idx = liveHolesList[liveCurrentIndex];
  const strokeVal = liveStrokes[idx] || 0;
  const puttVal = livePutts[idx] || 0;
  const penVal = livePenalties[idx] || 0;
  const totalHoleStrokes = strokeVal > 0 ? (strokeVal + penVal) : 0;

  // 1. Hole controls
  const elStroke = document.getElementById('live-stroke-val');
  if (elStroke) elStroke.textContent = strokeVal;

  const elPutt = document.getElementById('live-putt-val');
  if (elPutt) elPutt.textContent = puttVal;

  const elPen = document.getElementById('live-penalty-val');
  if (elPen) elPen.textContent = penVal;

  // 2. Big circle value & relative tag
  const elCircle = document.getElementById('live-current-hole-strokes-val');
  if (elCircle) elCircle.textContent = totalHoleStrokes;
  updateLiveScoreTag(idx, strokeVal, penVal);

  // 3. Totals summary
  updateLiveScoreSummary();

  // 4. Hole jumper map & top strip
  renderLiveHolesTopStrip();
  renderLiveJumperGrid();

  // 5. Multiplayer tabs
  renderLiveMultiplayerTabs();
}

function scheduleLobbyDatabaseUpdate() {
  if (!activeLobbyId || !lobbyState || !supabaseClient) return;

  // Immediately mirror our local changes into local lobbyState
  const myIdx = getMyPlayerIndexInLobby();
  if (lobbyState.players && lobbyState.players[myIdx]) {
    lobbyState.players[myIdx].strokes = [...liveStrokes];
    lobbyState.players[myIdx].putts = [...livePutts];
    lobbyState.players[myIdx].penalties = [...livePenalties];
  }

  if (lobbyDbUpdateTimeout) clearTimeout(lobbyDbUpdateTimeout);
  lobbyDbUpdateTimeout = setTimeout(() => {
    executeLobbyDatabaseUpdate();
  }, 250);
}

async function executeLobbyDatabaseUpdate() {
  if (!activeLobbyId || !lobbyState || !supabaseClient) return;
  if (isDbUpdateInProgress) {
    hasPendingDbUpdate = true;
    return;
  }

  isDbUpdateInProgress = true;
  try {
    const myIdx = getMyPlayerIndexInLobby();

    // 1. Fetch latest remote lobby state to avoid wiping out peers' recent scores
    let remotePlayers = null;
    try {
      const { data: latestLobby } = await supabaseClient
        .from('golf_live_lobbies')
        .select('players')
        .eq('id', activeLobbyId)
        .single();
      if (latestLobby && Array.isArray(latestLobby.players) && latestLobby.players.length > 0) {
        remotePlayers = latestLobby.players;
      }
    } catch (fetchErr) {
      console.warn('Could not fetch latest lobby before update:', fetchErr);
    }

    let playersToUpdate = remotePlayers || lobbyState.players || [];

    // Find our player in playersToUpdate (by user_id first, then by name, fallback to myIdx)
    let targetIdx = -1;
    if (userSession && userSession.user) {
      targetIdx = playersToUpdate.findIndex(p => p.user_id === userSession.user.id);
    }
    if (targetIdx === -1) {
      const localName = localStorage.getItem('golf_tracker_lobby_player_name');
      if (localName) {
        targetIdx = playersToUpdate.findIndex(p => p.name && p.name.toLowerCase() === localName.toLowerCase());
      }
    }
    if (targetIdx === -1) targetIdx = myIdx;

    if (playersToUpdate[targetIdx]) {
      playersToUpdate[targetIdx].strokes = [...liveStrokes];
      playersToUpdate[targetIdx].putts = [...livePutts];
      playersToUpdate[targetIdx].penalties = [...livePenalties];
    }

    lobbyState.players = playersToUpdate;

    await supabaseClient
      .from('golf_live_lobbies')
      .update({
        players: playersToUpdate,
        updated_at: new Date().toISOString()
      })
      .eq('id', activeLobbyId);
  } catch (err) {
    console.error('Error updating lobby in DB:', err);
  } finally {
    isDbUpdateInProgress = false;
    if (hasPendingDbUpdate) {
      hasPendingDbUpdate = false;
      executeLobbyDatabaseUpdate();
    }
  }
}

async function updateLobbyDatabase() {
  if (!activeLobbyId || !lobbyState || !supabaseClient) return;

  // Find our player index
  let myIdx = lobbyActivePlayerIndex;
  const localName = localStorage.getItem('golf_tracker_lobby_player_name');
  if (userSession && userSession.user) {
    const idx = lobbyState.players.findIndex(p => p.user_id === userSession.user.id);
    if (idx !== -1) myIdx = idx;
  } else if (localName) {
    const idx = lobbyState.players.findIndex(p => p.name === localName);
    if (idx !== -1) myIdx = idx;
  }

  // Update current active player score in lobby State
  const player = lobbyState.players[lobbyActivePlayerIndex];
  if (player) {
    player.strokes = liveStrokes;
    player.putts = livePutts;
    player.penalties = livePenalties;
  }

  try {
    await supabaseClient
      .from('golf_live_lobbies')
      .update({
        players: lobbyState.players,
        updated_at: new Date().toISOString()
      })
      .eq('id', activeLobbyId);
  } catch (err) {
    console.error('Error updating lobby score:', err);
  }
}

function renderLiveMultiplayerTabs() {
  const container = document.getElementById('live-multiplayer-tabs');
  const banner = document.getElementById('live-peer-view-banner');
  const bannerText = document.getElementById('live-peer-view-text');
  if (!container) return;

  // Solo check: do not render tabs if 1 or fewer players
  if (!lobbyState || !lobbyState.players || lobbyState.players.length <= 1) {
    container.innerHTML = '';
    container.style.display = 'none';
    if (banner) banner.style.display = 'none';
    return;
  }

  const myIdx = getMyPlayerIndexInLobby();

  // Peer view banner visibility & text
  if (banner && bannerText) {
    if (lobbyActivePlayerIndex !== myIdx) {
      const viewingPlayer = lobbyState.players[lobbyActivePlayerIndex];
      const peerName = viewingPlayer ? normalizeFriendName(viewingPlayer.name) : 'compañero';
      bannerText.textContent = `Viendo tarjeta de ${peerName} (Solo lectura)`;
      banner.style.display = 'flex';
    } else {
      banner.style.display = 'none';
    }
  }

  container.style.display = 'flex';
  container.innerHTML = '';

  lobbyState.players.forEach((player, idx) => {
    let totalStrokes = 0;
    let totalPar = 0;

    const pPens = player.penalties || Array(18).fill(0);
    liveHolesList.forEach(hIdx => {
      const hTotal = (player.strokes[hIdx] || 0) + (pPens[hIdx] || 0);
      if (hTotal > 0) {
        totalStrokes += hTotal;
        totalPar += liveCourse.holesPar[hIdx];
      }
    });

    const diff = totalStrokes - totalPar;
    const diffText = totalStrokes === 0 ? 'E' : (diff === 0 ? 'E' : (diff > 0 ? '+' + diff : diff));
    const statusSuffix = player.finished ? ' 🏁' : '';
    const isMe = (idx === myIdx);
    const prefix = isMe ? '👤 ' : '👥 ';
    const labelName = isMe ? `${player.name} (Tú)` : player.name;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-xs-template' + (idx === lobbyActivePlayerIndex ? ' active' : '');
    btn.textContent = `${prefix}${labelName} (${diffText})${statusSuffix}`;
    btn.addEventListener('click', () => {
      // If switching away from user's card, save user's latest state to local player entry
      if (lobbyActivePlayerIndex === myIdx && lobbyState.players[myIdx]) {
        lobbyState.players[myIdx].strokes = [...liveStrokes];
        lobbyState.players[myIdx].putts = [...livePutts];
        lobbyState.players[myIdx].penalties = [...livePenalties];
      }

      lobbyActivePlayerIndex = idx;
      
      // Load selected player scorecards into local active arrays
      liveStrokes = [...player.strokes];
      livePutts = [...player.putts];
      livePenalties = [...(player.penalties || Array(18).fill(0))];
      
      // Render
      renderLiveHole();
      saveLiveRoundState();
    });

    container.appendChild(btn);
  });

  // Add Group Leaderboard Button
  const boardBtn = document.createElement('button');
  boardBtn.type = 'button';
  boardBtn.className = 'btn-xs-template';
  boardBtn.style.cssText = 'background: rgba(56, 189, 248, 0.15); border: 1px solid rgba(56, 189, 248, 0.4); color: #38bdf8; font-weight: 700;';
  boardBtn.innerHTML = '📊 Marcador Grupal';
  boardBtn.addEventListener('click', () => {
    openLiveLeaderboardModal();
  });
  container.appendChild(boardBtn);
}

function openLiveLeaderboardModal() {
  if (!lobbyState || !lobbyState.players) return;
  const modal = document.getElementById('modal-live-leaderboard');
  const body = document.getElementById('live-leaderboard-body');
  const title = document.getElementById('live-leaderboard-title');
  if (!modal || !body) return;

  const course = liveCourse || courses.find(c => c.id === lobbyState.course_id) || DEFAULT_COURSES.find(c => c.id === lobbyState.course_id);
  const coursePars = (course && course.holesPar) ? course.holesPar : Array(18).fill(4);
  const myIdx = getMyPlayerIndexInLobby();

  let holesList = liveHolesList;
  if (!holesList || holesList.length === 0) {
    if (lobbyState.players[0] && lobbyState.players[0].holes_list) {
      holesList = lobbyState.players[0].holes_list;
    } else {
      holesList = Array.from({length: 18}, (_, i) => i);
    }
  }

  if (title) {
    title.textContent = '📊 Marcador: ' + (course ? course.name.split(' - ')[0] : 'Partida') + ' (' + holesList.length + ' Hoyos)';
  }

  // Calculate totals and ranks for all players
  const playerStats = lobbyState.players.map((p, idx) => {
    const pens = p.penalties || Array(18).fill(0);
    const strokes = p.strokes || Array(18).fill(0);
    let totalStrokes = 0;
    let playedPar = 0;
    holesList.forEach(h => {
      const s = strokes[h] || 0;
      const pen = pens[h] || 0;
      if (s > 0) {
        totalStrokes += (s + pen);
        playedPar += coursePars[h];
      }
    });
    const diff = totalStrokes - playedPar;
    const diffText = totalStrokes === 0 ? 'E' : (diff === 0 ? 'E' : (diff > 0 ? '+' + diff : String(diff)));
    const isMe = (idx === myIdx);
    return {
      player: p,
      idx: idx,
      name: isMe ? (p.name + ' (Tú)') : p.name,
      totalStrokes: totalStrokes,
      diff: diff,
      diffText: diffText,
      finished: p.finished
    };
  });

  // Sort by totalStrokes for standings summary
  const sortedStats = [...playerStats].sort((a, b) => {
    if (a.totalStrokes === 0 && b.totalStrokes > 0) return 1;
    if (b.totalStrokes === 0 && a.totalStrokes > 0) return -1;
    return a.totalStrokes - b.totalStrokes;
  });

  let html = '<div style="display: flex; gap: 0.5rem; flex-wrap: wrap; margin-bottom: 1rem; justify-content: center;">';

  sortedStats.forEach((st, rank) => {
    const medal = rank === 0 ? '🥇' : (rank === 1 ? '🥈' : (rank === 2 ? '🥉' : ('#' + (rank + 1))));
    const badgeColor = st.diff < 0 ? '#10b981' : (st.diff > 0 ? '#f87171' : '#94a3b8');
    html += '<div style="background: rgba(255,255,255,0.04); border: 1px solid var(--border-color); border-radius: 0.5rem; padding: 0.4rem 0.65rem; display: flex; align-items: center; gap: 0.4rem; font-size: 0.78rem;">' +
      '<span>' + medal + '</span>' +
      '<strong>' + st.name + '</strong>' +
      '<span style="color: #fff; font-weight: 800;">' + st.totalStrokes + '</span>' +
      '<span style="color: ' + badgeColor + '; font-weight: 700; font-size: 0.72rem;">(' + st.diffText + ')</span>' +
      (st.finished ? '<span>🏁</span>' : '') +
      '</div>';
  });

  html += '</div>' +
    '<div class="table-card-wrapper" style="overflow-x: auto; -webkit-overflow-scrolling: touch; width: 100%; border-radius: 0.5rem; border: 1px solid var(--border-color); background: rgba(15, 23, 42, 0.4);">' +
    '<table class="scorecard-view-table" style="width: 100%; min-width: ' + Math.max(360, (holesList.length + 3) * 36) + 'px; font-size: 0.75rem;">' +
    '<thead><tr class="header-row">' +
    '<th style="min-width: 65px; text-align: left; padding-left: 0.5rem;">Hoyo</th>';

  holesList.forEach(h => {
    html += '<th style="padding: 0.35rem 0.25rem;">' + (h + 1) + '</th>';
  });
  html += '<th class="bg-gray font-bold" style="padding: 0.35rem 0.5rem;">TOTAL</th></tr></thead><tbody>';

  // Par row
  html += '<tr><td class="row-label">Par</td>';
  let totalPar = 0;
  holesList.forEach(h => {
    const p = coursePars[h];
    totalPar += p;
    html += '<td>' + p + '</td>';
  });
  html += '<td class="bg-gray font-bold">' + totalPar + '</td></tr>';

  // Each player row
  playerStats.forEach(st => {
    const pPens = st.player.penalties || Array(18).fill(0);
    const pStrokes = st.player.strokes || Array(18).fill(0);
    const isMe = (st.idx === myIdx);
    const nameColor = isMe ? '#10b981' : '#38bdf8';

    html += '<tr><td class="row-label font-bold" style="color: ' + nameColor + '; white-space: nowrap;">' + st.name + '</td>';
    holesList.forEach(h => {
      const rawS = pStrokes[h] || 0;
      const pen = pPens[h] || 0;
      const s = rawS > 0 ? (rawS + pen) : 0;
      const p = coursePars[h];
      const diff = s - p;
      let cls = '';
      if (s > 0) {
        if (diff <= -1) cls = 'score-cell-birdie';
        else if (diff === 0) cls = '';
        else if (diff === 1) cls = 'score-cell-bogey';
        else if (diff >= 2) cls = 'score-cell-double';
      }
      html += '<td class="' + cls + ' font-bold">' + (s > 0 ? s : '-') + '</td>';
    });
    html += '<td class="bg-gray font-extrabold" style="color: ' + nameColor + '; font-size: 0.8rem;">' + st.totalStrokes + '</td></tr>';
  });

  html += '</tbody></table></div>';

  body.innerHTML = html;
  modal.style.display = 'flex';
}
window.openLiveLeaderboardModal = openLiveLeaderboardModal;

function closeLiveLeaderboardModal() {
  const modal = document.getElementById('modal-live-leaderboard');
  if (modal) modal.style.display = 'none';
}
window.closeLiveLeaderboardModal = closeLiveLeaderboardModal;

function openFinishedLobbyLeaderboard(lobbyData) {
  lobbyState = lobbyData;
  openLiveLeaderboardModal();
}
window.openFinishedLobbyLeaderboard = openFinishedLobbyLeaderboard;

function returnToMyLiveScorecard() {
  if (!lobbyState || !lobbyState.players) return;
  const myIdx = getMyPlayerIndexInLobby();
  if (lobbyActivePlayerIndex === myIdx) return;

  const myPlayer = lobbyState.players[myIdx];
  if (!myPlayer) return;

  lobbyActivePlayerIndex = myIdx;
  liveStrokes = [...myPlayer.strokes];
  livePutts = [...myPlayer.putts];
  livePenalties = [...(myPlayer.penalties || Array(18).fill(0))];

  renderLiveHole();
  saveLiveRoundState();
}
window.returnToMyLiveScorecard = returnToMyLiveScorecard;

function shareLobbyInvite() {
  if (!activeLobbyId) return;
  const inviteUrl = window.location.origin + window.location.pathname + '?lobby=' + activeLobbyId;
  if (navigator.share) {
    navigator.share({
      title: 'Partida en GolfeAR',
      text: `Sumate a mi partida de golf en ${liveCourse ? liveCourse.name : 'GolfeAR'}:`,
      url: inviteUrl
    }).catch(() => {});
  } else if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(inviteUrl).then(() => {
      alert('¡Link de invitación copiado! Envíaselo a tu compañero para que juegue con vos.');
    }).catch(() => {
      prompt('Copiá este link y envíaselo a tu compañero para jugar:', inviteUrl);
    });
  } else {
    prompt('Copiá este link y envíaselo a tu compañero para jugar:', inviteUrl);
  }
}

async function saveLobbyRoundLocally() {
  if (!lobbyState || !liveCourse) return;

  let myIdx = lobbyActivePlayerIndex;
  const localName = localStorage.getItem('golf_tracker_lobby_player_name');
  if (userSession && userSession.user) {
    const idx = lobbyState.players.findIndex(p => p.user_id === userSession.user.id);
    if (idx !== -1) myIdx = idx;
  } else if (localName) {
    const idx = lobbyState.players.findIndex(p => p.name === localName);
    if (idx !== -1) myIdx = idx;
  }

  const myPlayer = lobbyState.players[myIdx];
  if (!myPlayer) return;

  const myStrokes = myPlayer.strokes;
  const myPutts = myPlayer.putts;
  const myPenalties = myPlayer.penalties || Array(18).fill(0);

  let playedHoles = 0;
  let totalStrokes = 0;
  let playedPar = 0;

  liveHolesList.forEach(idx => {
    if (myStrokes[idx] > 0) {
      playedHoles++;
      totalStrokes += myStrokes[idx] + (myPenalties[idx] || 0);
      playedPar += liveCourse.holesPar[idx];
    }
  });

  if (playedHoles === 0) {
    cancelLiveRoundSilent();
    return;
  }

  // Calculate Differential
  const courseRating = liveCourse.courseRating;
  const slopeRating = liveCourse.slopeRating;
  let scoreDiff = 0;
  if (playedHoles === 18) {
    scoreDiff = (totalStrokes - courseRating) * (113 / slopeRating);
  } else {
    const rating9 = courseRating / 2;
    const slope9 = slopeRating;
    const diff9 = (totalStrokes - rating9) * (113 / slope9);
    scoreDiff = diff9 * 2.0;
  }

  // Duration
  let durationText = '';
  if (liveRoundStartTime) {
    const elapsedMs = Date.now() - liveRoundStartTime;
    const hours = Math.floor(elapsedMs / 3600000);
    const minutes = Math.floor((elapsedMs % 3600000) / 60000);
    durationText = hours > 0 ? (hours + 'h ' + minutes + 'm') : (minutes + 'm');
  }

  // Companions
  const companionScores = lobbyState.players
    .filter((_, idx) => idx !== myIdx)
    .map(p => {
      const pPenalties = p.penalties || Array(18).fill(0);
      const pStrokes = p.strokes.reduce((sum, s, hIdx) => sum + s + (pPenalties[hIdx] || 0), 0);
      const pPar = liveHolesList.reduce((sum, hIdx) => sum + (p.strokes[hIdx] > 0 ? liveCourse.holesPar[hIdx] : 0), 0);
      const pDiff = pStrokes - pPar;
      const pDiffText = pDiff === 0 ? 'E' : (pDiff > 0 ? ('+' + pDiff) : pDiff);
      const hScores = liveHolesList.map(hIdx => p.strokes[hIdx] > 0 ? (p.strokes[hIdx] + (pPenalties[hIdx] || 0)) : 0).join(',');
      return p.name + ' (' + pStrokes + ' golpes, ' + pDiffText + ') [H:' + hScores + ']';
    });

  const notesVal = 'Ronda multijugador' +
                   (durationText ? ' | Duración: ' + durationText : '') +
                   (companionScores.length > 0 ? ' | Compañeros: ' + companionScores.join(', ') : '');

  const newRound = {
    id: 'round_' + Date.now(),
    courseId: liveCourse.id,
    date: new Date().toISOString().split('T')[0],
    strokes: [...myStrokes],
    putts: [...myPutts],
    penalties: [...myPenalties],
    totalStrokes: totalStrokes,
    playedPar: playedPar,
    scoreDifferential: scoreDiff,
    notes: notesVal,
    course: liveCourse
  };

  try {
    if (supabaseConnected && supabaseClient && userSession && userSession.user) {
      const { error } = await supabaseClient.from('golf_rounds').insert({
        id: newRound.id,
        user_id: userSession.user.id,
        course_id: liveCourse.id,
        date: newRound.date,
        strokes: myStrokes,
        putts: myPutts,
        penalties: myPenalties,
        total_strokes: totalStrokes,
        played_par: playedPar,
        score_differential: scoreDiff,
        notes: notesVal
      });
      if (error) throw error;
    } else {
      rounds.unshift(newRound);
      saveData('golf_tracker_rounds', rounds);
    }
  } catch (err) {
    console.error('Error saving round locally for peer:', err);
  }

  cancelLiveRoundSilent();
  await loadData();
}

function cancelLiveRoundSilent() {
  if (liveTimerInterval) {
    clearInterval(liveTimerInterval);
    liveTimerInterval = null;
  }
  if (lobbyPollInterval) {
    clearInterval(lobbyPollInterval);
    lobbyPollInterval = null;
  }
  liveRoundStartTime = null;
  activeLobbyId = null;
  lobbyState = null;
  liveRoundActive = false;
  liveCourse = null;

  localStorage.removeItem('golf_tracker_live_round');
  document.getElementById('live-setup-view').style.display = 'block';
  document.getElementById('live-tracker-view').style.display = 'none';
  updateLiveTrackerVisibility(false);
}


// ---- Advanced Stats & Gamification Helpers ----

function setLiveFir(val) {
  if (!isMyLiveScorecardActive()) return;
  const idx = liveHolesList[liveCurrentIndex];
  if (liveFir[idx] === val) {
    liveFir[idx] = '-';
  } else {
    liveFir[idx] = val;
  }
  updateLiveFirButtons();
  saveLiveRoundState();
}

function updateLiveFirButtons() {
  const idx = liveHolesList[liveCurrentIndex];
  const val = liveFir[idx] || '-';
  
  const btnL = document.getElementById('btn-live-fir-l');
  const btnC = document.getElementById('btn-live-fir-c');
  const btnR = document.getElementById('btn-live-fir-r');
  
  if (!btnL || !btnC || !btnR) return;
  
  btnL.classList.remove('active');
  btnC.classList.remove('active');
  btnR.classList.remove('active');
  
  if (val === 'L') btnL.classList.add('active');
  else if (val === 'C') btnC.classList.add('active');
  else if (val === 'R') btnR.classList.add('active');
}

window.cycleHoleFir = function(i) {
  const current = activeRegisterFir[i] || '-';
  let next = '-';
  if (current === '-') next = 'C';
  else if (current === 'C') next = 'L';
  else if (current === 'L') next = 'R';
  else if (current === 'R') next = '-';
  
  activeRegisterFir[i] = next;
  
  const btn = document.getElementById('reg-fir-h' + i);
  if (btn) {
    btn.className = 'fir-cycle-btn';
    if (next === 'C') {
      btn.textContent = '🎯';
      btn.classList.add('fir-c');
    } else if (next === 'L') {
      btn.textContent = '⬅️';
      btn.classList.add('fir-l');
    } else if (next === 'R') {
      btn.textContent = '➡️';
      btn.classList.add('fir-r');
    } else {
      btn.textContent = '-';
    }
  }
};

const ALL_ACHIEVEMENTS = [
  {
    id: "birdie",
    title: "Bajo Par",
    desc: "Hacer un hoyo en menos del Par (Birdie o mejor)",
    icon: "🦅",
    check: (roundsList) => {
      return roundsList.some(r => r.strokes.some((stroke, i) => stroke > 0 && (stroke - r.course.holesPar[i]) <= -1));
    }
  },
  {
    id: "putt-master",
    title: "Putt Maestro",
    desc: "Completar 9 hoyos con 15 putts o menos",
    icon: "🎯",
    check: (roundsList) => {
      return roundsList.some(r => {
        if (!r.putts) return false;
        const frontPutts = r.putts.slice(0, 9);
        const backPutts = r.putts.slice(9, 18);
        const frontPlayed = r.strokes.slice(0, 9).filter(s => s > 0).length === 9;
        const backPlayed = r.strokes.slice(9, 18).filter(s => s > 0).length === 9;
        if (frontPlayed && frontPutts.reduce((sum, p) => sum + p, 0) <= 15) return true;
        if (backPlayed && backPutts.reduce((sum, p) => sum + p, 0) <= 15) return true;
        return false;
      });
    }
  },
  {
    id: "break-90",
    title: "Rompe Barreras",
    desc: "Hacer menos de 45 golpes en 9 hoyos o menos de 90 en 18 hoyos",
    icon: "⚡",
    check: (roundsList) => {
      return roundsList.some(r => {
        const playedCount = r.strokes.filter(s => s > 0).length;
        if (playedCount === 9 && r.totalStrokes < 45) return true;
        if (playedCount === 18 && r.totalStrokes < 90) return true;
        return false;
      });
    }
  },
  {
    id: "birdie-train",
    title: "Birdie Train",
    desc: "Lograr dos birdies consecutivos en una misma ronda",
    icon: "🔥",
    check: (roundsList) => {
      return roundsList.some(r => {
        let birdiesConsec = 0;
        for (let i = 0; i < 18; i++) {
          if (r.strokes[i] > 0) {
            const diff = r.strokes[i] - r.course.holesPar[i];
            if (diff <= -1) {
              birdiesConsec++;
              if (birdiesConsec >= 2) return true;
            } else {
              birdiesConsec = 0;
            }
          }
        }
        return false;
      });
    }
  },
  {
    id: "clean-card",
    title: "Ronda Limpia",
    desc: "Completar al menos 9 hoyos sin registrar triples bogeys o peor",
    icon: "🛡️",
    check: (roundsList) => {
      return roundsList.some(r => {
        const playedCount = r.strokes.filter(s => s > 0).length;
        if (playedCount < 9) return false;
        
        let clean = true;
        r.strokes.forEach((stroke, i) => {
          if (stroke > 0) {
            const par = r.course.holesPar[i];
            const pen = r.penalties ? r.penalties[i] : 0;
            if ((stroke + pen - par) >= 3) clean = false;
          }
        });
        return clean;
      });
    }
  },
  {
    id: "streak-pars",
    title: "Racha de Pares",
    desc: "Lograr hacer 3 pares o birdies seguidos en una ronda",
    icon: "💎",
    check: (roundsList) => {
      return roundsList.some(r => {
        let parsConsec = 0;
        for (let i = 0; i < 18; i++) {
          if (r.strokes[i] > 0) {
            const diff = r.strokes[i] - r.course.holesPar[i];
            if (diff <= 0) {
              parsConsec++;
              if (parsConsec >= 3) return true;
            } else {
              parsConsec = 0;
            }
          }
        }
        return false;
      });
    }
  },
  // ====== LOGROS PARA PRINCIPIANTES ======
  {
    id: "first-round",
    title: "Primera Vuelta",
    desc: "Completar tu primera salida de golf registrada",
    icon: "🏌️",
    check: (roundsList) => {
      return roundsList.length >= 1;
    }
  },
  {
    id: "five-rounds",
    title: "Jugador Habitual",
    desc: "Completar 5 salidas registradas",
    icon: "💪",
    check: (roundsList) => {
      return roundsList.length >= 5;
    }
  },
  {
    id: "ten-rounds",
    title: "Veterano del Campo",
    desc: "Completar 10 salidas registradas",
    icon: "🏆",
    check: (roundsList) => {
      return roundsList.length >= 10;
    }
  },
  {
    id: "first-par",
    title: "Primer Par",
    desc: "Hacer un hoyo exactamente en Par por primera vez",
    icon: "✅",
    check: (roundsList) => {
      return roundsList.some(r => r.strokes.some((stroke, i) => stroke > 0 && stroke === r.course.holesPar[i]));
    }
  },
  {
    id: "no-penalties",
    title: "Sin Multas",
    desc: "Completar al menos 9 hoyos sin registrar ningún tiro de multa",
    icon: "😎",
    check: (roundsList) => {
      return roundsList.some(r => {
        const playedCount = r.strokes.filter(s => s > 0).length;
        if (playedCount < 9) return false;
        if (!r.penalties) return true;
        const totalPenalties = r.penalties.reduce((sum, p) => sum + (p || 0), 0);
        return totalPenalties === 0;
      });
    }
  },
  {
    id: "bogey-or-better",
    title: "Bogey o Mejor",
    desc: "Hacer al menos un hoyo en Bogey o mejor en cada ronda",
    icon: "👍",
    check: (roundsList) => {
      return roundsList.some(r => {
        const played = r.strokes.filter((s, i) => s > 0);
        if (played.length < 1) return false;
        return r.strokes.some((stroke, i) => stroke > 0 && (stroke - r.course.holesPar[i]) <= 1);
      });
    }
  },
  {
    id: "break-60-nine",
    title: "Sub-60 en 9 Hoyos",
    desc: "Completar 9 hoyos con menos de 60 golpes",
    icon: "🔥",
    check: (roundsList) => {
      return roundsList.some(r => {
        const front = r.strokes.slice(0, 9);
        const back = r.strokes.slice(9, 18);
        const frontPlayed = front.filter(s => s > 0).length === 9;
        const backPlayed = back.filter(s => s > 0).length === 9;
        if (frontPlayed && front.reduce((a, b) => a + b, 0) < 60) return true;
        if (backPlayed && back.reduce((a, b) => a + b, 0) < 60) return true;
        return false;
      });
    }
  },
  {
    id: "improving",
    title: "En Mejora",
    desc: "Lograr un score total menor que tu primera ronda registrada",
    icon: "📈",
    check: (roundsList) => {
      if (roundsList.length < 2) return false;
      const sorted = [...roundsList].sort((a, b) => new Date(a.date) - new Date(b.date));
      const firstScore = sorted[0].totalStrokes;
      return sorted.some((r, idx) => idx > 0 && r.totalStrokes < firstScore);
    }
  },
  {
    id: "double-digit-pars",
    title: "Doble Dígito de Pares",
    desc: "Acumular 10 o más pares en total a lo largo de todas tus rondas",
    icon: "🌟",
    check: (roundsList) => {
      let totalPars = 0;
      roundsList.forEach(r => {
        r.strokes.forEach((stroke, i) => {
          if (stroke > 0 && stroke === r.course.holesPar[i]) totalPars++;
        });
      });
      return totalPars >= 10;
    }
  },
  {
    id: "social-golfer",
    title: "Golfista Social",
    desc: "Jugar una ronda en modo multijugador con al menos un amigo",
    icon: "🤝",
    check: (roundsList) => {
      return roundsList.some(r => r.lobbyId || r.lobbyCode);
    }
  },
  {
    id: "multi-course",
    title: "Explorador de Canchas",
    desc: "Jugar en al menos 2 canchas diferentes",
    icon: "🗺️",
    check: (roundsList) => {
      const uniqueCourses = new Set(roundsList.map(r => r.courseId));
      return uniqueCourses.size >= 2;
    }
  }
];

function renderAchievements() {
  const grid = document.getElementById('achievements-grid');
  if (!grid) return;
  
  grid.innerHTML = '';
  
  ALL_ACHIEVEMENTS.forEach(ach => {
    const isUnlocked = ach.check(rounds);
    
    const card = document.createElement('div');
    card.className = 'achievement-card ' + (isUnlocked ? 'unlocked' : 'locked');
    
    card.innerHTML = `
      <div class="achievement-icon">${ach.icon}</div>
      <div class="achievement-title">${ach.title}</div>
      <div class="achievement-desc">${ach.desc}</div>
    `;
    grid.appendChild(card);
  });
}


function normalizeFriendName(name) {
  if (!name) return '';
  const trimmed = name.trim();
  const lower = trimmed.toLowerCase();
  if (lower === 'boya' || lower === 'ignaciogelosi' || lower === 'ignacio gelosi' || lower.includes('boya') || lower.includes('gelosi')) {
    return 'Boya (Ignacio Gelosi)';
  }
  if (lower === 'patriciomferrari' || lower.includes('patricio') || lower.includes('ferrari')) {
    return 'Patricio Ferrari';
  }
  if (lower.includes('castro') || lower.includes('juan')) {
    return 'Juan Castro';
  }
  return trimmed;
}

function isSameFriend(nameA, nameB) {
  return normalizeFriendName(nameA).toLowerCase() === normalizeFriendName(nameB).toLowerCase();
}

function extractCompanionsFromNotes(notes, round) {
  if (!notes) return [];
  const compaMatch = notes.match(/Compa(?:ñ|\uFFFD|n)?eros:\s*([^|]+)/i);
  if (!compaMatch) return [];
  const parts = compaMatch[1].trim();
  
  const companions = [];
  const regex = /([^\n\r,]+?)\s*\(\s*(\d+)\s*golpes(?:,\s*([+-]?\d+|E))?\s*\)(?:\s*\[H:([0-9,]+)\])?/gi;
  let match;
  while ((match = regex.exec(parts)) !== null) {
    const rawName = match[1].trim();
    const strokes = parseInt(match[2], 10);
    const diffText = match[3] || 'E';
    const holeStrokesStr = match[4];
    let holeStrokes = holeStrokesStr ? holeStrokesStr.split(',').map(s => parseInt(s, 10) || 0) : null;
    
    if (holeStrokes && holeStrokes.length === 9 && round && round.strokes) {
      const isBackNine = round.strokes.slice(0, 9).every(s => s === 0) && round.strokes.slice(9, 18).some(s => s > 0);
      if (isBackNine) {
        holeStrokes = Array(9).fill(0).concat(holeStrokes);
      } else {
        holeStrokes = holeStrokes.concat(Array(9).fill(0));
      }
    } else if (holeStrokes && holeStrokes.length > 0 && holeStrokes.length < 18) {
      while (holeStrokes.length < 18) holeStrokes.push(0);
    }
    
    // Ignore invalid names like standalone numbers or brackets
    if (rawName && !/^[+-\d\s)]+$/.test(rawName) && rawName.length > 1) {
      companions.push({
        name: rawName,
        totalStrokes: strokes,
        diffText: diffText,
        holeStrokes: holeStrokes
      });
    }
  }
  return companions;
}

function parseCompanionFromRound(round, friendName) {
  const companions = extractCompanionsFromNotes(round.notes, round);
  return companions.find(c => isSameFriend(c.name, friendName)) || null;
}

function populateDuelosCompanions() {
  const select = document.getElementById('select-duelo-friend');
  if (!select) return;
  
  const currentVal = select.value;
  const namesSet = new Set();
  
  rounds.forEach(round => {
    const companions = extractCompanionsFromNotes(round.notes);
    companions.forEach(c => {
      namesSet.add(normalizeFriendName(c.name));
    });
  });
  
  select.innerHTML = '<option value="">-- Seleccionar Amigo --</option>';
  Array.from(namesSet).sort().forEach(name => {
    const opt = document.createElement('option');
    opt.value = name;
    opt.textContent = name;
    select.appendChild(opt);
  });
  
  if (namesSet.has(currentVal)) {
    select.value = currentVal;
    renderDueloComparison(currentVal);
  } else if (namesSet.size > 0) {
    const firstFriend = Array.from(namesSet).sort()[0];
    select.value = firstFriend;
    renderDueloComparison(firstFriend);
  } else {
    document.getElementById('duelo-dashboard').style.display = 'none';
    document.getElementById('duelo-empty-state').style.display = 'block';
  }
}


// ==========================================
// DUELOS VS AMIGOS CHARTS & ANALYSIS ENGINE
// ==========================================

let chartDueloTotalsInstance = null;
let chartDueloCumulativeInstance = null;
let chartDueloHoleByHoleInstance = null;
let chartDueloTrendInstance = null;
let currentDueloFriend = '';
let currentDueloMatches = [];

// parseCompanionFromRound is defined above

function renderDueloComparison(friend) {
  currentDueloFriend = friend;
  let wins = 0;
  let losses = 0;
  let ties = 0;
  let totalDiff = 0;
  let countDiff = 0;
  currentDueloMatches = [];
  
  const matchesList = document.getElementById('duelo-matches-list');
  const selectRound = document.getElementById('select-duelo-round');
  if (!matchesList) return;
  
  matchesList.innerHTML = '';
  
  // Sort rounds chronologically descending
  const sortedRounds = [...rounds].sort((a, b) => new Date(b.date) - new Date(a.date));
  
  sortedRounds.forEach(round => {
    const compData = parseCompanionFromRound(round, friend);
    if (compData && compData.totalStrokes !== null) {
      const myScore = round.totalStrokes;
      const friendScore = compData.totalStrokes;
      
      let resultText = '';
      let resultClass = '';
      
      if (myScore < friendScore) {
        wins++;
        resultText = 'Victoria';
        resultClass = 'text-emerald font-bold';
      } else if (myScore > friendScore) {
        losses++;
        resultText = 'Derrota';
        resultClass = 'text-red font-bold';
      } else {
        ties++;
        resultText = 'Empate';
        resultClass = 'text-amber font-bold';
      }
      
      totalDiff += (myScore - friendScore);
      countDiff++;
      
      currentDueloMatches.push({
        round: round,
        myScore: myScore,
        friendScore: friendScore,
        compData: compData,
        resultText: resultText,
        resultClass: resultClass
      });
      
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${formatDate(round.date)}</td>
        <td>${round.course.name.split(' - ')[0]}</td>
        <td class="text-center font-bold">${myScore}</td>
        <td class="text-center font-bold">${friendScore}</td>
        <td class="text-center ${resultClass}">${resultText}</td>
      `;
      matchesList.appendChild(tr);
    }
  });
  
  if (countDiff > 0) {
    document.getElementById('duelo-dashboard').style.display = 'flex';
    document.getElementById('duelo-empty-state').style.display = 'none';
    
    document.getElementById('duelo-kpi-record').textContent = `${wins} - ${losses} - ${ties}`;
    document.getElementById('duelo-kpi-record-desc').textContent = `${wins} victorias, ${losses} derrotas, ${ties} empates`;
    
    const avgDiff = totalDiff / countDiff;
    const formattedDiff = avgDiff === 0 ? 'E' : (avgDiff > 0 ? ('+' + avgDiff.toFixed(1)) : avgDiff.toFixed(1));
    
    const kpiDiff = document.getElementById('duelo-kpi-diff');
    kpiDiff.textContent = formattedDiff;
    kpiDiff.className = 'kpi-value ' + (avgDiff < 0 ? 'text-emerald' : (avgDiff > 0 ? 'text-red' : 'text-amber'));
    document.getElementById('duelo-kpi-diff-desc').textContent = avgDiff < 0 
      ? 'golpes menos por ronda en promedio' 
      : (avgDiff > 0 ? 'golpes más por ronda en promedio' : 'mismo promedio de golpes');

    // Populate Match Selector
    if (selectRound) {
      selectRound.innerHTML = '';
      currentDueloMatches.forEach((m, idx) => {
        const opt = document.createElement('option');
        opt.value = m.round.id;
        const myDiff = m.myScore - (m.round.playedPar || m.round.course.par);
        const frDiff = m.friendScore - (m.round.playedPar || m.round.course.par);
        const myDiffTxt = myDiff === 0 ? 'E' : (myDiff > 0 ? '+' + myDiff : myDiff);
        const frDiffTxt = frDiff === 0 ? 'E' : (frDiff > 0 ? '+' + frDiff : frDiff);
        opt.textContent = `${formatDate(m.round.date)} - ${m.round.course.name.split(' - ')[0]} (${myDiffTxt} vs ${frDiffTxt})`;
        selectRound.appendChild(opt);
      });
      
      selectRound.onchange = () => {
        const selectedMatch = currentDueloMatches.find(m => m.round.id === selectRound.value) || currentDueloMatches[0];
        renderDueloChartsForMatch(selectedMatch, friend);
      };
    }

    // Render charts for the most recent match
    renderDueloChartsForMatch(currentDueloMatches[0], friend);
    
    // Render historical trend chart if there are 2 or more matches
    renderDueloHistoricalTrend(currentDueloMatches, friend);
  } else {
    document.getElementById('duelo-dashboard').style.display = 'none';
    document.getElementById('duelo-empty-state').style.display = 'block';
  }
}

function renderDueloChartsForMatch(matchData, friendName) {
  if (!matchData) return;
  const round = matchData.round;
  const course = round.course;
  const myStrokes = round.strokes;
  const myPenalties = round.penalties || Array(18).fill(0);
  
  // Determine active played holes range
  const playedHolesIndices = [];
  round.strokes.forEach((s, idx) => {
    if (s > 0) playedHolesIndices.push(idx);
  });
  if (playedHolesIndices.length === 0) return;

  const totalPlayedPar = playedHolesIndices.reduce((sum, idx) => sum + course.holesPar[idx], 0);
  const myTotal = matchData.myScore;
  const friendTotal = matchData.friendScore;

  // Synthesize or use friend's hole-by-hole array
  let friendHoles = matchData.compData.holeStrokes;
  if (!friendHoles || friendHoles.filter(s => s > 0).length === 0) {
    const diff = friendTotal - myTotal;
    const extraPerHole = diff / playedHolesIndices.length;
    friendHoles = Array(18).fill(0);
    let distributed = 0;
    playedHolesIndices.forEach((hIdx, i) => {
      let add = Math.round(extraPerHole);
      if (i === playedHolesIndices.length - 1) {
        add = diff - distributed;
      } else {
        distributed += add;
      }
      friendHoles[hIdx] = Math.max(1, (myStrokes[hIdx] + myPenalties[hIdx]) + add);
    });
  }

  // Helper to draw clean rounded pill badges
  function drawBadge(ctx, text, x, y, textColor, bgColor, borderColor) {
    ctx.save();
    ctx.font = 'bold 8.5px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    const textWidth = ctx.measureText(text).width;
    const pillW = textWidth + 8;
    const pillH = 14;
    const pillX = x - pillW / 2;
    const pillY = y - pillH / 2;
    const r = 3;

    ctx.fillStyle = bgColor || 'rgba(15, 23, 42, 0.9)';
    ctx.beginPath();
    ctx.moveTo(pillX + r, pillY);
    ctx.lineTo(pillX + pillW - r, pillY);
    ctx.quadraticCurveTo(pillX + pillW, pillY, pillX + pillW, pillY + r);
    ctx.lineTo(pillX + pillW, pillY + pillH - r);
    ctx.quadraticCurveTo(pillX + pillW, pillY + pillH, pillX + pillW - r, pillY + pillH);
    ctx.lineTo(pillX + r, pillY + pillH);
    ctx.quadraticCurveTo(pillX, pillY + pillH, pillX, pillY + pillH - r);
    ctx.lineTo(pillX, pillY + r);
    ctx.quadraticCurveTo(pillX, pillY, pillX + r, pillY);
    ctx.closePath();
    ctx.fill();

    if (borderColor) {
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.fillStyle = textColor || '#ffffff';
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  // -------------------------------------------------------------
  // 1. Chart Totals vs Par (Bar Chart)
  // -------------------------------------------------------------
  const ctxTotals = document.getElementById('chart-duelo-totals-bar');
  if (ctxTotals) {
    if (chartDueloTotalsInstance) chartDueloTotalsInstance.destroy();
    
    const myDiff = myTotal - totalPlayedPar;
    const frDiff = friendTotal - totalPlayedPar;
    const myDiffTxt = myDiff === 0 ? 'E' : (myDiff > 0 ? '+' + myDiff : myDiff);
    const frDiffTxt = frDiff === 0 ? 'E' : (frDiff > 0 ? '+' + frDiff : frDiff);

    const labels = [`Yo (${myDiffTxt})`, 'Par Cancha', `${friendName} (${frDiffTxt})`];
    const data = [myTotal, totalPlayedPar, friendTotal];
    const bgColors = ['#10b981', '#64748b', '#38bdf8'];

    chartDueloTotalsInstance = new Chart(ctxTotals, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          data: data,
          backgroundColor: bgColors,
          borderRadius: 6,
          maxBarThickness: 45
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: {
          padding: { top: 22, bottom: 5, left: 5, right: 5 }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.formattedValue} golpes`
            }
          }
        },
        scales: {
          y: {
            grace: '18%',
            grid: { color: 'rgba(255,255,255,0.05)' },
            ticks: { color: '#94a3b8', font: { size: 9 } }
          },
          x: {
            grid: { display: false },
            ticks: { color: '#ffffff', font: { weight: 'bold', size: 9.5 } }
          }
        }
      },
      plugins: [{
        id: 'dueloTotalsDatalabels',
        afterDatasetsDraw(chart) {
          const { ctx } = chart;
          const meta = chart.getDatasetMeta(0);
          meta.data.forEach((bar, index) => {
            const val = String(data[index]);
            drawBadge(ctx, val, bar.x, bar.y - 10, '#ffffff', 'rgba(15, 23, 42, 0.85)', bgColors[index]);
          });
        }
      }]
    });
  }

  // -------------------------------------------------------------
  // 2. Chart Cumulative Score vs Par (Line Chart)
  // -------------------------------------------------------------
  const ctxCum = document.getElementById('chart-duelo-cumulative-line');
  if (ctxCum) {
    if (chartDueloCumulativeInstance) chartDueloCumulativeInstance.destroy();

    const holeLabels = playedHolesIndices.map(hIdx => 'H' + (hIdx + 1));
    const cumParData = [];
    const cumMyData = [];
    const cumFriendData = [];

    let runPar = 0;
    let runMy = 0;
    let runFr = 0;

    playedHolesIndices.forEach(hIdx => {
      runPar += course.holesPar[hIdx];
      runMy += (myStrokes[hIdx] + myPenalties[hIdx]);
      runFr += (friendHoles[hIdx] || course.holesPar[hIdx]);

      cumParData.push(runPar);
      cumMyData.push(runMy);
      cumFriendData.push(runFr);
    });

    chartDueloCumulativeInstance = new Chart(ctxCum, {
      type: 'line',
      data: {
        labels: holeLabels,
        datasets: [
          {
            label: 'Mis Tiros',
            data: cumMyData,
            borderColor: '#10b981',
            backgroundColor: '#10b981',
            borderWidth: 2.5,
            pointRadius: 4.5,
            pointHoverRadius: 6,
            tension: 0.15
          },
          {
            label: 'Par Acumulado',
            data: cumParData,
            borderColor: 'rgba(148, 163, 184, 0.6)',
            borderDash: [4, 4],
            backgroundColor: 'rgba(16, 185, 129, 0.04)',
            fill: true,
            borderWidth: 1.5,
            pointRadius: 3.5,
            pointHoverRadius: 5
          },
          {
            label: friendName,
            data: cumFriendData,
            borderColor: '#38bdf8',
            backgroundColor: '#38bdf8',
            borderWidth: 2.5,
            pointRadius: 4.5,
            pointHoverRadius: 6,
            tension: 0.15
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: {
          padding: { top: 22, bottom: 8, left: 6, right: 6 }
        },
        plugins: {
          legend: {
            display: true,
            position: 'top',
            labels: { boxWidth: 10, color: '#94a3b8', font: { size: 9 } }
          },
          tooltip: {
            callbacks: {
              title: (ctx) => 'Hoyo ' + (playedHolesIndices[ctx[0].dataIndex] + 1),
              label: (ctx) => `${ctx.dataset.label}: ${ctx.raw} golpes acumulados`
            }
          }
        },
        scales: {
          y: {
            grace: '18%',
            grid: { color: 'rgba(255,255,255,0.05)' },
            ticks: { color: '#94a3b8', font: { size: 9 } }
          },
          x: {
            grid: { color: 'rgba(255,255,255,0.04)' },
            ticks: {
              color: '#ffffff',
              font: { weight: 'bold', size: 10 },
              autoSkip: false,
              maxRotation: 0
            }
          }
        }
      },
      plugins: [{
        id: 'dueloCumDatalabels',
        afterDatasetsDraw(chart) {
          const { ctx, chartArea } = chart;
          if (!chartArea) return;

          const metaMy = chart.getDatasetMeta(0);
          const metaPar = chart.getDatasetMeta(1);
          const metaFr = chart.getDatasetMeta(2);
          if (!metaMy || !metaPar || !metaFr) return;

          playedHolesIndices.forEach((_, idx) => {
            const elMy = metaMy.data[idx];
            const elPar = metaPar.data[idx];
            const elFr = metaFr.data[idx];
            if (!elMy || !elPar || !elFr) return;

            const myVal = String(cumMyData[idx]);
            const parVal = String(cumParData[idx]);
            const frVal = String(cumFriendData[idx]);
            const x = elMy.x;

            // 1. Par is always placed cleanly below the Par line
            let parX = x;
            let parY = elPar.y + 13;
            if (parY > chartArea.bottom - 6) parY = elPar.y - 13;

            // 2. Anti-collision between My and Friend labels
            let myX = x;
            let myY = elMy.y - 13;
            let frX = x;
            let frY = elFr.y - 13;

            const yDist = Math.abs(elMy.y - elFr.y);

            if (yDist < 20) {
              // Scores are tied or within 1 stroke of each other -> Stagger horizontally!
              // Yo to the left, Friend to the right
              const commonY = Math.min(elMy.y, elFr.y) - 13;
              
              if (idx === 0) {
                // First hole: shift slightly inward
                myX = x - 5;
                frX = x + 16;
              } else if (idx === playedHolesIndices.length - 1) {
                // Last hole: shift slightly leftward
                myX = x - 16;
                frX = x + 5;
              } else {
                myX = x - 13;
                frX = x + 13;
              }

              myY = commonY;
              frY = commonY;
            } else {
              // Well separated vertically
              myX = x;
              frX = x;
              myY = elMy.y - 13;
              frY = elFr.y - 13;
            }

            // Top boundary check
            if (myY < chartArea.top + 8) myY = chartArea.top + 8;
            if (frY < chartArea.top + 8) frY = chartArea.top + 8;

            // Draw all 3 labels with crisp background pills
            drawBadge(ctx, parVal, parX, parY, '#cbd5e1', 'rgba(15, 23, 42, 0.94)', 'rgba(148, 163, 184, 0.45)');
            drawBadge(ctx, myVal, myX, myY, '#10b981', 'rgba(15, 23, 42, 0.94)', 'rgba(16, 185, 129, 0.6)');
            drawBadge(ctx, frVal, frX, frY, '#38bdf8', 'rgba(15, 23, 42, 0.94)', 'rgba(56, 189, 248, 0.6)');
          });
        }
      }]
    });
  }

  // -------------------------------------------------------------
  // 3. Chart Hole by Hole Comparison (Grouped Bar Chart)
  // -------------------------------------------------------------
  const ctxHoles = document.getElementById('chart-duelo-hole-by-hole');
  if (ctxHoles) {
    if (chartDueloHoleByHoleInstance) chartDueloHoleByHoleInstance.destroy();

    const holeLabels = playedHolesIndices.map(hIdx => 'H' + (hIdx + 1));
    const parHolesData = playedHolesIndices.map(hIdx => course.holesPar[hIdx]);
    const myHolesData = playedHolesIndices.map(hIdx => myStrokes[hIdx] + myPenalties[hIdx]);
    const friendHolesData = playedHolesIndices.map(hIdx => friendHoles[hIdx] || course.holesPar[hIdx]);

    chartDueloHoleByHoleInstance = new Chart(ctxHoles, {
      type: 'bar',
      data: {
        labels: holeLabels,
        datasets: [
          {
            label: 'Mis Golpes',
            data: myHolesData,
            backgroundColor: '#10b981',
            borderRadius: 4,
            categoryPercentage: 0.85,
            barPercentage: 0.9
          },
          {
            label: 'Par',
            data: parHolesData,
            backgroundColor: '#475569',
            borderRadius: 4,
            categoryPercentage: 0.85,
            barPercentage: 0.9
          },
          {
            label: friendName,
            data: friendHolesData,
            backgroundColor: '#38bdf8',
            borderRadius: 4,
            categoryPercentage: 0.85,
            barPercentage: 0.9
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: {
          padding: { top: 20, bottom: 5, left: 5, right: 5 }
        },
        plugins: {
          legend: {
            display: true,
            position: 'top',
            labels: { boxWidth: 10, color: '#94a3b8', font: { size: 9 } }
          },
          tooltip: {
            callbacks: {
              title: (ctx) => 'Hoyo ' + (playedHolesIndices[ctx[0].dataIndex] + 1) + ' (Par ' + parHolesData[ctx[0].dataIndex] + ')',
              label: (ctx) => `${ctx.dataset.label}: ${ctx.raw} golpes`
            }
          }
        },
        scales: {
          y: {
            grace: '18%',
            grid: { color: 'rgba(255,255,255,0.05)' },
            ticks: { stepSize: 1, color: '#94a3b8', font: { size: 9 } }
          },
          x: {
            grid: { display: false },
            ticks: {
              color: '#ffffff',
              font: { weight: 'bold', size: 10 },
              autoSkip: false,
              maxRotation: 0
            }
          }
        }
      },
      plugins: [{
        id: 'dueloHolesDatalabels',
        afterDatasetsDraw(chart) {
          const { ctx } = chart;
          ctx.save();
          ctx.font = 'bold 8px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillStyle = '#ffffff';

          [0, 1, 2].forEach(dIdx => {
            const meta = chart.getDatasetMeta(dIdx);
            if (!meta || meta.hidden) return;
            const ds = chart.data.datasets[dIdx];
            meta.data.forEach((bar, index) => {
              const val = ds.data[index];
              ctx.fillText(val, bar.x, bar.y - 2);
            });
          });
          ctx.restore();
        }
      }]
    });
  }
}

function renderDueloHistoricalTrend(matches, friendName) {
  const trendCard = document.getElementById('duelo-history-trend-card');
  const ctxTrend = document.getElementById('chart-duelo-history-trend');
  if (!trendCard || !ctxTrend) return;

  if (matches.length < 2) {
    trendCard.style.display = 'none';
    if (chartDueloTrendInstance) {
      chartDueloTrendInstance.destroy();
      chartDueloTrendInstance = null;
    }
    return;
  }

  trendCard.style.display = 'flex';
  if (chartDueloTrendInstance) chartDueloTrendInstance.destroy();

  const chron = [...matches].sort((a, b) => new Date(a.round.date) - new Date(b.round.date));

  const labels = chron.map(m => {
    const d = new Date(m.round.date);
    return isNaN(d.getTime()) ? m.round.date : `${d.getDate()}/${d.getMonth() + 1}`;
  });
  const myScores = chron.map(m => m.myScore);
  const friendScores = chron.map(m => m.friendScore);

  function drawBadge(ctx, text, x, y, textColor, bgColor, borderColor) {
    ctx.save();
    ctx.font = 'bold 8.5px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    const textWidth = ctx.measureText(text).width;
    const pillW = textWidth + 8;
    const pillH = 14;
    const pillX = x - pillW / 2;
    const pillY = y - pillH / 2;
    const r = 3;

    ctx.fillStyle = bgColor || 'rgba(15, 23, 42, 0.9)';
    ctx.beginPath();
    ctx.moveTo(pillX + r, pillY);
    ctx.lineTo(pillX + pillW - r, pillY);
    ctx.quadraticCurveTo(pillX + pillW, pillY, pillX + pillW, pillY + r);
    ctx.lineTo(pillX + pillW, pillY + pillH - r);
    ctx.quadraticCurveTo(pillX + pillW, pillY + pillH, pillX + pillW - r, pillY + pillH);
    ctx.lineTo(pillX + r, pillY + pillH);
    ctx.quadraticCurveTo(pillX, pillY + pillH, pillX, pillY + pillH - r);
    ctx.lineTo(pillX, pillY + r);
    ctx.quadraticCurveTo(pillX, pillY, pillX + r, pillY);
    ctx.closePath();
    ctx.fill();

    if (borderColor) {
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.fillStyle = textColor || '#ffffff';
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  chartDueloTrendInstance = new Chart(ctxTrend, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Mis Golpes',
          data: myScores,
          borderColor: '#10b981',
          backgroundColor: '#10b981',
          borderWidth: 2.5,
          pointRadius: 5,
          pointHoverRadius: 7,
          tension: 0.2
        },
        {
          label: friendName,
          data: friendScores,
          borderColor: '#38bdf8',
          backgroundColor: '#38bdf8',
          borderWidth: 2.5,
          pointRadius: 5,
          pointHoverRadius: 7,
          tension: 0.2
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: {
        padding: { top: 22, bottom: 8, left: 6, right: 6 }
      },
      plugins: {
        legend: {
          display: true,
          position: 'top',
          labels: { boxWidth: 10, color: '#94a3b8', font: { size: 9 } }
        },
        tooltip: {
          callbacks: {
            title: (ctx) => {
              const m = chron[ctx[0].dataIndex];
              return `${m.round.course.name.split(' - ')[0]} (${formatDate(m.round.date)})`;
            },
            label: (ctx) => `${ctx.dataset.label}: ${ctx.raw} golpes`
          }
        }
      },
      scales: {
        y: {
          grace: '18%',
          grid: { color: 'rgba(255,255,255,0.05)' },
          ticks: { color: '#94a3b8', font: { size: 9 } }
        },
        x: {
          grid: { color: 'rgba(255,255,255,0.04)' },
          ticks: {
            color: '#ffffff',
            font: { weight: 'bold', size: 10 },
            autoSkip: false,
            maxRotation: 0
          }
        }
      }
    },
    plugins: [{
      id: 'dueloTrendDatalabels',
      afterDatasetsDraw(chart) {
        const { ctx, chartArea } = chart;
        if (!chartArea) return;

        const metaMy = chart.getDatasetMeta(0);
        const metaFr = chart.getDatasetMeta(1);
        if (!metaMy || !metaFr) return;

        chron.forEach((_, idx) => {
          const elMy = metaMy.data[idx];
          const elFr = metaFr.data[idx];
          if (!elMy || !elFr) return;

          const myVal = String(myScores[idx]);
          const frVal = String(friendScores[idx]);

          const yDist = Math.abs(elMy.y - elFr.y);
          let myBadgeY = elMy.y - 13;
          let frBadgeY = elFr.y + 13;

          if (yDist > 22) {
            myBadgeY = elMy.y - 13;
            frBadgeY = elFr.y - 13;
          }

          if (myBadgeY < chartArea.top + 8) myBadgeY = elMy.y + 13;
          if (frBadgeY < chartArea.top + 8) frBadgeY = elFr.y + 13;
          if (frBadgeY > chartArea.bottom - 8) frBadgeY = elFr.y - 13;

          drawBadge(ctx, myVal, elMy.x, myBadgeY, '#10b981', 'rgba(15, 23, 42, 0.92)', 'rgba(16, 185, 129, 0.4)');
          drawBadge(ctx, frVal, elFr.x, frBadgeY, '#38bdf8', 'rgba(15, 23, 42, 0.92)', 'rgba(56, 189, 248, 0.4)');
        });
      }
    }]
  });
}


function generateSocialCard(round) {
  const canvas = document.getElementById('canvas-social-card');
  if (!canvas) return;
  
  const ctx = canvas.getContext('2d');
  
  // 1. Background gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 600);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(0.5, '#1e293b');
  grad.addColorStop(1, '#020617');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 400, 600);
  
  // Design elements
  ctx.fillStyle = 'rgba(16, 185, 129, 0.04)';
  ctx.beginPath();
  ctx.arc(400, 0, 220, 0, Math.PI * 2);
  ctx.fill();
  
  ctx.fillStyle = 'rgba(59, 130, 246, 0.03)';
  ctx.beginPath();
  ctx.arc(0, 600, 280, 0, Math.PI * 2);
  ctx.fill();
  
  // 2. Header
  ctx.fillStyle = '#10b981';
  ctx.font = 'bold 9px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('GOLF TRACKER', 200, 30);
  
  // Course name
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px sans-serif';
  const name = round.course.name.split(' - ')[0];
  ctx.fillText(name, 200, 48);
  
  // Date
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 10px sans-serif';
  ctx.fillText(formatDate(round.date), 200, 74);
  
  // Divider
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(60, 95);
  ctx.lineTo(340, 95);
  ctx.stroke();
  
  // 3. Central Trophy Badge
  ctx.font = '50px sans-serif';
  ctx.fillText('🏆', 200, 115);
  
  // 4. Main Score
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 50px sans-serif';
  ctx.fillText(round.totalStrokes, 200, 180);
  
  const scoreDiff = round.totalStrokes - round.playedPar;
  const scoreDiffText = scoreDiff === 0 ? 'E' : (scoreDiff > 0 ? ('+' + scoreDiff) : scoreDiff);
  ctx.fillStyle = scoreDiff <= 0 ? '#34d399' : '#f87171';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(scoreDiffText + ' sobre par', 200, 238);
  
  // 5. Grid Box
  ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
  roundRect(ctx, 40, 275, 320, 220, 8, true, true);
  
  // Sub-stats labels & values
  ctx.textAlign = 'left';
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 8px sans-serif';
  
  ctx.fillText('PAR JUGADO', 60, 295);
  ctx.fillText('PUTTS TOTALES', 60, 360);
  ctx.fillText('DIFERENCIAL WHS', 60, 425);
  
  ctx.fillText('DURACIÓN DE RONDA', 210, 295);
  ctx.fillText('GOLPES TOTALES', 210, 360);
  ctx.fillText('MULTAS TOTALES', 210, 425);
  
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px sans-serif';
  
  ctx.fillText(round.playedPar, 60, 315);
  
  const puttsCount = round.putts ? round.putts.reduce((sum, p) => sum + p, 0) : '-';
  ctx.fillText(puttsCount, 60, 380);
  
  ctx.fillText(round.scoreDifferential.toFixed(1), 60, 445);
  
  // Duration
  let durationVal = 'No registrada';
  if (round.notes && round.notes.includes('Duración: ')) {
    durationVal = round.notes.split('Duración: ')[1].split(' | ')[0];
  }
  ctx.fillText(durationVal, 210, 315);
  
  // Golpes Totales
  ctx.fillText(round.totalStrokes, 210, 380);
  
  // Multas Totales
  const penaltiesCount = round.penalties ? round.penalties.reduce((sum, p) => sum + p, 0) : 0;
  ctx.fillText(penaltiesCount, 210, 445);
  
  ctx.textAlign = 'center';
  ctx.fillStyle = '#475569';
  ctx.font = '500 8px sans-serif';
  ctx.fillText('Generado por Golf Tracker • golftracker-sable.vercel.app', 200, 565);
}

function roundRect(ctx, x, y, width, height, radius, fill, stroke) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
  if (fill) ctx.fill();
  if (stroke) ctx.stroke();
}



// ---- Multiplayer Short ID and Toast Notification Helpers ----

function generateShortLobbyId() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Evitar caracteres ambiguos
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return 'G-' + code;
}

function showPremiumToast(message, duration = 3500) {
  const toast = document.getElementById('premium-toast');
  if (!toast) return;
  toast.innerHTML = '✨ ' + message;
  toast.classList.add('show');
  setTimeout(() => {
    toast.classList.remove('show');
  }, duration);
}



// ---- Cloud Lobby Active Session Recovery Helpers ----

async function checkActiveCloudLobby() {
  if (liveRoundActive) return; // Don't query or prompt if they already have an active local/restored round
  if (!supabaseConnected || !supabaseClient || !userSession || !userSession.user) return;

  try {
    const { data, error } = await supabaseClient
      .from('golf_live_lobbies')
      .select('*')
      .eq('status', 'active')
      .contains('players', [{ user_id: userSession.user.id }]);

    if (error) throw error;

    if (data && data.length > 0) {
      const activeLobby = data[0];
      const lobbyCourse = courses.find(c => c.id === activeLobby.course_id);
      const courseName = lobbyCourse ? lobbyCourse.name.split(' - ')[0] : 'Cancha';
      showLobbyRecoveryPrompt(activeLobby.id, courseName);
    } else {
      // Hide prompt if no active cloud lobby is found
      const card = document.getElementById('lobby-recovery-card');
      if (card) card.style.display = 'none';
    }
  } catch (err) {
    console.error('Error checking active cloud lobbies:', err);
  }
}

function showLobbyRecoveryPrompt(lobbyId, courseName) {
  const card = document.getElementById('lobby-recovery-card');
  const txtCourse = document.getElementById('recovery-course-name');
  const txtCode = document.getElementById('recovery-lobby-code');
  const btnResume = document.getElementById('btn-recovery-resume');
  const btnDismiss = document.getElementById('btn-recovery-dismiss');

  if (!card || !txtCourse || !txtCode || !btnResume || !btnDismiss) return;

  txtCourse.textContent = courseName;
  txtCode.textContent = lobbyId;
  card.style.display = 'flex';

  btnResume.onclick = () => {
    card.style.display = 'none';
    joinMultiplayerLobby(lobbyId);
  };

  btnDismiss.onclick = async () => {
    if (confirm('¿Estás seguro de que deseas descartar esta partida pendiente? No podrás recuperarla.')) {
      card.style.display = 'none';
      try {
        if (supabaseClient) {
          const { error } = await supabaseClient
            .from('golf_live_lobbies')
            .update({
              status: 'finished',
              updated_at: new Date().toISOString()
            })
            .eq('id', lobbyId);
          if (error) throw error;
          showPremiumToast('Partida pendiente descartada.');
        }
      } catch (err) {
        console.error('Error dismissing lobby:', err);
      }
    }
  };
}


function isMyLiveScorecardActive() {
  if (!activeLobbyId || !lobbyState) return true;
  const myIdx = getMyPlayerIndexInLobby();
  return lobbyActivePlayerIndex === myIdx;
}


// ---- Detailed Course & Hole Analytics Helpers ----


// ---- Time Evolution Analytics State & Helpers ----
let currentTimeHolesFilter = 9; // 9 or 18
let chartTimeEvolutionInstance = null;

function parseRoundDurationMinutes(notes) {
  if (!notes || !notes.includes('Duración: ')) return null;
  try {
    const part = notes.split('Duración: ')[1].split(' | ')[0].trim();
    let totalMins = 0;
    if (part.includes('h')) {
      const hours = parseInt(part.split('h')[0].trim(), 10) || 0;
      const rest = part.split('h')[1];
      const mins = parseInt(rest.replace('m', '').trim(), 10) || 0;
      totalMins = hours * 60 + mins;
    } else if (part.includes('m')) {
      totalMins = parseInt(part.replace('m', '').trim(), 10) || 0;
    }
    return totalMins > 0 ? totalMins : null;
  } catch(e) {
    return null;
  }
}

function formatMinutesToDuration(totalMinutes) {
  if (!totalMinutes || isNaN(totalMinutes) || totalMinutes <= 0) return '-';
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours > 0) {
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  }
  return `${mins}m`;
}

function renderTimeEvolutionChart() {
  const container = document.getElementById('time-analysis-chart-container');
  const emptyMsg = document.getElementById('time-analysis-empty');
  const kpiAvg = document.getElementById('kpi-time-avg');
  const kpiMin = document.getElementById('kpi-time-min');
  const kpiMax = document.getElementById('kpi-time-max');
  const ctx = document.getElementById('chart-time-evolution');

  if (!ctx) return;

  // Auto-detect: if current filter has 0 records but the other has records, auto-switch
  const chronological = [...rounds].sort((a, b) => new Date(a.date) - new Date(b.date));
  
  const count9 = chronological.filter(r => {
    const p = r.strokes ? r.strokes.filter(s => s > 0).length : 0;
    return p < 18 && parseRoundDurationMinutes(r.notes) !== null;
  }).length;

  const count18 = chronological.filter(r => {
    const p = r.strokes ? r.strokes.filter(s => s > 0).length : 0;
    return p === 18 && parseRoundDurationMinutes(r.notes) !== null;
  }).length;

  if (currentTimeHolesFilter === 9 && count9 === 0 && count18 > 0) {
    currentTimeHolesFilter = 18;
    const b9 = document.getElementById('btn-time-filter-9');
    const b18 = document.getElementById('btn-time-filter-18');
    if (b9 && b18) {
      b9.classList.remove('active');
      b18.classList.add('active');
    }
  } else if (currentTimeHolesFilter === 18 && count18 === 0 && count9 > 0) {
    currentTimeHolesFilter = 9;
    const b9 = document.getElementById('btn-time-filter-9');
    const b18 = document.getElementById('btn-time-filter-18');
    if (b9 && b18) {
      b18.classList.remove('active');
      b9.classList.add('active');
    }
  }

  const targetHoles = currentTimeHolesFilter; // 9 or 18
  const validRounds = [];

  chronological.forEach(r => {
    const playedCount = r.strokes ? r.strokes.filter(s => s > 0).length : 0;
    const matchesHoles = (targetHoles === 9 && playedCount < 18) || (targetHoles === 18 && playedCount === 18);
    if (matchesHoles) {
      const durMins = parseRoundDurationMinutes(r.notes);
      if (durMins !== null) {
        validRounds.push({
          date: r.date,
          courseName: r.course ? r.course.name.split(' - ')[0] : 'Cancha',
          durationMins: durMins,
          durationFormatted: formatMinutesToDuration(durMins)
        });
      }
    }
  });

  if (validRounds.length === 0) {
    if (container) container.style.display = 'none';
    if (emptyMsg) emptyMsg.style.display = 'block';
    if (kpiAvg) kpiAvg.textContent = '-';
    if (kpiMin) kpiMin.textContent = '-';
    if (kpiMax) kpiMax.textContent = '-';
    if (chartTimeEvolutionInstance) {
      chartTimeEvolutionInstance.destroy();
      chartTimeEvolutionInstance = null;
    }
    return;
  }

  if (container) container.style.display = 'block';
  if (emptyMsg) emptyMsg.style.display = 'none';

  // Calculate KPIs
  const allMins = validRounds.map(v => v.durationMins);
  const sumMins = allMins.reduce((a, b) => a + b, 0);
  const avgMins = Math.round(sumMins / allMins.length);
  const minMins = Math.min(...allMins);
  const maxMins = Math.max(...allMins);

  if (kpiAvg) kpiAvg.textContent = formatMinutesToDuration(avgMins);
  if (kpiMin) kpiMin.textContent = formatMinutesToDuration(minMins);
  if (kpiMax) kpiMax.textContent = formatMinutesToDuration(maxMins);

  const labels = validRounds.map(v => {
    const d = new Date(v.date);
    return isNaN(d.getTime()) ? v.date : `${d.getDate()}/${d.getMonth() + 1}`;
  });
  const data = validRounds.map(v => v.durationMins);

  if (chartTimeEvolutionInstance) chartTimeEvolutionInstance.destroy();

  chartTimeEvolutionInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Duración (min)',
          data: data,
          borderColor: '#38bdf8',
          backgroundColor: 'rgba(56, 189, 248, 0.08)',
          borderWidth: 2.5,
          pointRadius: 4,
          pointBackgroundColor: '#38bdf8',
          tension: 0.2,
          fill: true
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            title: (context) => {
              const idx = context[0].dataIndex;
              const r = validRounds[idx];
              return `${r.courseName} (${formatDate(r.date)})`;
            },
            label: (context) => {
              const mins = context.raw;
              return `Duración: ${formatMinutesToDuration(mins)}`;
            }
          }
        }
      },
      scales: {
        y: {
          grid: { color: 'rgba(255,255,255,0.05)' },
          ticks: {
            color: '#94a3b8',
            font: { size: 9 },
            callback: (val) => formatMinutesToDuration(val)
          }
        },
        x: {
          grid: { display: false },
          ticks: { color: '#94a3b8', font: { size: 9 } }
        }
      }
    }
  });
}


function findBestDefaultAnalysisFilters() {
  if (rounds.length === 0) return { courseId: '', nineType: 'both' };
  
  const counts = {};
  rounds.forEach(r => {
    const courseId = r.courseId;
    if (!counts[courseId]) {
      counts[courseId] = { both: 0, front: 0, back: 0 };
    }
    
    const frontPlayed = r.strokes.slice(0, 9).filter(s => s > 0).length === 9;
    const backPlayed = r.strokes.slice(9, 18).filter(s => s > 0).length === 9;
    
    if (frontPlayed && backPlayed) {
      counts[courseId].both++;
      counts[courseId].front++;
      counts[courseId].back++;
    } else if (frontPlayed) {
      counts[courseId].front++;
    } else if (backPlayed) {
      counts[courseId].back++;
    }
  });
  
  let bestCourseId = '';
  let bestNineType = 'both';
  let maxCount = -1;
  
  Object.keys(counts).forEach(cId => {
    const c = counts[cId];
    if (c.both > maxCount) { maxCount = c.both; bestCourseId = cId; bestNineType = 'both'; }
    if (c.back > maxCount) { maxCount = c.back; bestCourseId = cId; bestNineType = 'back'; }
    if (c.front > maxCount) { maxCount = c.front; bestCourseId = cId; bestNineType = 'front'; }
  });
  
  if (!bestCourseId && rounds.length > 0) {
    bestCourseId = rounds[0].courseId;
    bestNineType = 'both';
  }
  
  return { courseId: bestCourseId, nineType: bestNineType };
}

function populateAnalysisCourseDropdown() {
  const select = document.getElementById('analysis-course-select');
  const selectNine = document.getElementById('analysis-nine-select');
  if (!select) return;
  
  const currentSelection = select.value;
  select.innerHTML = '<option value="">-- Seleccionar Cancha --</option>';
  
  // Get all unique course IDs from registered rounds
  const uniqueCourseIds = [...new Set(rounds.map(r => r.courseId))];
  const coursesWithRounds = courses.filter(c => uniqueCourseIds.includes(c.id));
  
  coursesWithRounds.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.textContent = c.name.split(' - ')[0];
    select.appendChild(opt);
  });
  
  if (currentSelection && uniqueCourseIds.includes(currentSelection)) {
    select.value = currentSelection;
  } else if (uniqueCourseIds.length > 0) {
    const best = findBestDefaultAnalysisFilters();
    select.value = best.courseId;
    if (selectNine) selectNine.value = best.nineType;
  }
}

function renderHoleAnalysisCharts() {
  const courseId = document.getElementById('analysis-course-select').value;
  if (!courseId) return;
  
  const course = courses.find(c => c.id === courseId);
  if (!course) return;
  
  const courseRounds = rounds
    .filter(r => r.courseId === courseId)
    .sort((a, b) => new Date(a.date) - new Date(b.date)); // Chronological order
    
  if (courseRounds.length === 0) {
    document.getElementById('course-analysis-content').style.display = 'none';
    document.getElementById('course-analysis-empty').style.display = 'block';
    document.getElementById('course-analysis-empty').querySelector('p').textContent = 'No hay salidas registradas en esta cancha.';
    return;
  }
  
  document.getElementById('course-analysis-content').style.display = 'flex';
  document.getElementById('course-analysis-empty').style.display = 'none';
  
  // Get selected Nine selection (both, front, back)
  const nineType = document.getElementById('analysis-nine-select').value || 'both';
  
  let holesRange = [];
  if (nineType === 'front') {
    for (let i = 0; i < 9; i++) holesRange.push(i);
  } else if (nineType === 'back') {
    for (let i = 9; i < 18; i++) holesRange.push(i);
  } else {
    for (let i = 0; i < 18; i++) holesRange.push(i);
  }
  
  // 1. Calculate hole averages & extract latest round
  const holeLabels = [];
  const holeAverages = [];
  const holePars = [];
  
  holesRange.forEach(i => {
    holeLabels.push('H' + (i + 1));
    holePars.push(course.holesPar[i]);
    
    let sum = 0;
    let count = 0;
    courseRounds.forEach(r => {
      if (r.strokes[i] > 0) {
        sum += r.strokes[i] + (r.penalties[i] || 0);
        count++;
      }
    });
    holeAverages.push(count > 0 ? parseFloat((sum / count).toFixed(1)) : null);
  });

  // Extract latest round on this course
  const latestRound = courseRounds.length > 0 ? courseRounds[courseRounds.length - 1] : null;
  const latestRoundStrokes = [];
  if (latestRound) {
    holesRange.forEach(i => {
      const s = (latestRound.strokes && latestRound.strokes[i] > 0)
        ? (latestRound.strokes[i] + (latestRound.penalties && latestRound.penalties[i] ? latestRound.penalties[i] : 0))
        : null;
      latestRoundStrokes.push(s);
    });
  }
  
  // Plot Averages with Latest Round Red Line
  const ctxAvg = document.getElementById('chart-hole-averages');
  if (ctxAvg) {
    if (chartHoleAveragesInstance) chartHoleAveragesInstance.destroy();

    const datasets = [
      {
        label: 'Promedio Golpes',
        data: holeAverages,
        backgroundColor: 'rgba(59, 130, 246, 0.75)',
        borderColor: '#3b82f6',
        borderWidth: 1,
        borderRadius: 4,
        order: 3
      },
      {
        label: 'Par de Hoyo',
        data: holePars,
        type: 'line',
        borderColor: '#34d399',
        backgroundColor: 'transparent',
        borderWidth: 2,
        borderDash: [4, 4],
        pointRadius: 3,
        pointBackgroundColor: '#34d399',
        tension: 0.1,
        fill: false,
        order: 2
      }
    ];

    if (latestRound) {
      datasets.push({
        label: 'Última Salida (' + formatDate(latestRound.date) + ')',
        data: latestRoundStrokes,
        type: 'line',
        borderColor: '#ef4444',
        backgroundColor: 'rgba(239, 68, 68, 0.08)',
        borderWidth: 2.5,
        pointBackgroundColor: '#ef4444',
        pointBorderColor: '#ffffff',
        pointBorderWidth: 1.5,
        pointRadius: 4,
        pointHoverRadius: 6,
        tension: 0.15,
        fill: false,
        order: 1
      });
    }
    
    chartHoleAveragesInstance = new Chart(ctxAvg, {
      type: 'bar',
      data: {
        labels: holeLabels,
        datasets: datasets
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: true,
            labels: { color: '#94a3b8', font: { size: 9 } }
          }
        },
        scales: {
          y: {
            grid: { color: 'rgba(255,255,255,0.05)' },
            ticks: { color: '#94a3b8', font: { size: 9 } },
            min: 1
          },
          x: {
            grid: { display: false },
            ticks: { color: '#94a3b8', font: { size: 9 } }
          }
        }
      },
      plugins: [chartDatalabelsPlugin]
    });
  }
  
  // 2. Render Hole Evolution Grid
  renderHoleEvolutionGrid(course, courseRounds, holesRange);
}

function renderHoleEvolutionGrid(course, courseRounds, holesRange) {
  const gridContainer = document.getElementById('hole-evolution-grid');
  if (!gridContainer) return;
  
  // Destroy existing mini chart instances
  Object.keys(chartMiniInstances).forEach(key => {
    if (chartMiniInstances[key]) {
      chartMiniInstances[key].destroy();
    }
  });
  chartMiniInstances = {};
  
  // Clear container
  gridContainer.innerHTML = '';
  
  // Set custom grid layout classes/properties
  // gridTemplateColumns managed by CSS now
  
  holesRange.forEach(holeIdx => {
    const holeNum = holeIdx + 1;
    const parVal = course.holesPar[holeIdx];
    
    // Create mini card
    const card = document.createElement('div');
    card.style.background = 'rgba(15, 23, 42, 0.4)';
    card.style.border = '1px solid rgba(255,255,255,0.04)';
    card.style.borderRadius = '0.35rem';
    card.style.padding = '0.4rem';
    card.style.display = 'flex';
    card.style.flexDirection = 'column';
    
    card.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.25rem;">
        <span style="font-size: 0.65rem; color: #fbbf24; font-weight: 700;">Hoyo ${holeNum}</span>
        <span style="font-size: 0.55rem; color: var(--text-muted);">Par ${parVal}</span>
      </div>
      <div style="position: relative; height: 130px; width: 100%;">
        <canvas id="chart-mini-h-${holeIdx}"></canvas>
      </div>
    `;
    
    gridContainer.appendChild(card);
    
    // Prepare data
    const xLabels = [];
    const scores = [];
    const pars = [];
    
    // Filter rounds where strokes on this hole are recorded
    courseRounds.forEach(r => {
      if (r.strokes[holeIdx] > 0) {
        const d = new Date(r.date);
        const dateStr = d.getDate() + '/' + (d.getMonth() + 1);
        xLabels.push(dateStr);
        scores.push(r.strokes[holeIdx] + (r.penalties[holeIdx] || 0));
        pars.push(parVal);
      }
    });
    
    if (scores.length === 0) {
      // Draw simple empty message inside canvas container
      const canvasEl = document.getElementById('chart-mini-h-' + holeIdx);
      if (canvasEl) {
        const ctx = canvasEl.getContext('2d');
        ctx.fillStyle = '#64748b';
        ctx.font = '8.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Sin datos', canvasEl.width / 2, canvasEl.height / 2);
      }
      return;
    }
    
    const canvasEl = document.getElementById('chart-mini-h-' + holeIdx);
    if (canvasEl) {
      const ctx = canvasEl.getContext('2d');
      const chartInstance = new Chart(ctx, {
        type: 'line',
        data: {
          labels: xLabels,
          datasets: [
            {
              label: 'Golpes',
              data: scores,
              borderColor: '#f59e0b',
              backgroundColor: 'rgba(245, 158, 11, 0.05)',
              borderWidth: 1.5,
              pointBackgroundColor: '#fbbf24',
              pointRadius: 2.5,
              pointHoverRadius: 4,
              fill: true,
              tension: 0.15
            },
            {
              label: 'Par',
              data: pars,
              borderColor: '#34d399',
              backgroundColor: 'rgba(16, 185, 129, 0.04)',
              borderWidth: 1,
              borderDash: [3, 3],
              pointRadius: 0,
              fill: true
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                title: (context) => {
                  const idx = context[0].dataIndex;
                  let matchCount = 0;
                  let originalRound = null;
                  for (let rIndex = 0; rIndex < courseRounds.length; rIndex++) {
                    if (courseRounds[rIndex].strokes[holeIdx] > 0) {
                      if (matchCount === idx) {
                        originalRound = courseRounds[rIndex];
                        break;
                      }
                      matchCount++;
                    }
                  }
                  if (originalRound) {
                    return 'Salida: ' + formatDate(originalRound.date);
                  }
                  return 'Ronda ' + (idx + 1);
                }
              }
            }
          },
          scales: {
            y: {
              grid: { color: 'rgba(255,255,255,0.03)' },
              ticks: { color: '#64748b', font: { size: 7.5 } },
              min: 1
            },
            x: {
              grid: { display: false },
              ticks: { color: '#64748b', font: { size: 7.5 } }
            }
          }
        },
        plugins: [chartDatalabelsPlugin]
      });
      
      chartMiniInstances[holeIdx] = chartInstance;
    }
  });
}


function getHoleStrategyTip(par, distance, strokeIndex, holeNum) {
  let tip = '';
  const distYd = distance ? Math.round(distance * 1.09361) : null;
  const distText = distance ? (distance + 'm / ' + distYd + ' yd') : '';

  if (par === 3) {
    if (distance && distance < 140) {
      tip = '🎯 <strong>Oportunidad de Birdie:</strong> Par 3 corto (' + distText + '). Salida directa a la bandera con hierro corto o wedge. Jugá con confianza a dejarte un putt cuesta arriba.';
    } else if (distance && distance > 170) {
      tip = '🛡️ <strong>Defensa inteligente:</strong> Par 3 largo (' + distText + '). Apuntá al centro amplio del green sin forzar la bandera. Asegurá el green en regulación o un approach seguro.';
    } else {
      tip = '🎯 <strong>Precisión al centro:</strong> Par 3 (' + distText + '). Elegí el palo que llegue cómodo al corazón del green. Dos putts garantizan el Par.';
    }
  } else if (par === 4) {
    if (distance && distance < 325) {
      tip = '🚀 <strong>Ataque o Posición:</strong> Par 4 corto (' + distText + '). Madera 3 o Híbrido al centro te deja un tiro pleno de 80-100m. Si vas con Driver, asegurá fairway.';
    } else if ((distance && distance > 380) || strokeIndex <= 3) {
      tip = '🔥 <strong>Hoyo de máximo respeto (Dif. #' + strokeIndex + '):</strong> Par 4 largo (' + distText + '). Salida firme con Driver buscando fairway. Si el 2do tiro queda largo, jugá a la entrada para salvar el 4 o 5.';
    } else {
      tip = '⛳ <strong>Estrategia sólida:</strong> Par 4 (' + distText + '). Salida con Driver al sector amplio del fairway. Segundo tiro enfocado en el centro del green para garantizar el Par.';
    }
  } else if (par === 5) {
    if ((distance && distance < 475) && strokeIndex > 6) {
      tip = '🦅 <strong>Oportunidad de Score:</strong> Par 5 accesible (' + distText + '). Buen tiro de salida abre la opción de dejar un approach corto. Planificá tu 3er tiro con confianza para buscar el Birdie.';
    } else {
      tip = '🛡️ <strong>Estrategia en 3 tiros (Dif. #' + strokeIndex + '):</strong> Par 5 (' + distText + '). Driver al fairway, 2do tiro de colocación a tu distancia favorita (80-100m) y 3er golpe al centro del green.';
    }
  } else {
    tip = '⛳ Buscá el centro del fairway y asegurá el centro del green.';
  }

  return tip;
}

window.cycleLiveTee = function() {
  const currentCourse = (liveCourse && liveCourse.tees) ? liveCourse : null;
  const hasYellow = currentCourse && currentCourse.tees && currentCourse.tees.yellow;
  
  if (liveSelectedTee === 'white') {
    liveSelectedTee = hasYellow ? 'yellow' : 'blue';
  } else if (liveSelectedTee === 'yellow') {
    liveSelectedTee = 'blue';
  } else if (liveSelectedTee === 'blue') {
    liveSelectedTee = 'red';
  } else {
    liveSelectedTee = 'white';
  }
  if (liveCourse) liveCourse = getCourseForTee(courses.find(c => c.id === liveCourse.id) || liveCourse, liveSelectedTee);
  renderLiveHole();
};

window.toggleCaddieBody = function() {
  const textEl = document.getElementById('live-ai-caddie-text');
  const iconEl = document.getElementById('ai-caddie-toggle-icon');
  if (!textEl) return;
  if (textEl.style.display === 'none') {
    textEl.style.display = 'block';
    if (iconEl) iconEl.textContent = '▼';
  } else {
    textEl.style.display = 'none';
    if (iconEl) iconEl.textContent = '▲';
  }
};


// ====================================================================
// GPS RANGEFINDER & SHOT DISTANCE TRACKER MODULE
// ====================================================================

let activeGpsTracking = null;
let gpsWatchId = null;
let liveRoundShots = [];
let selectedGpsClub = 'Driver';

function calculateHaversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371000; // Earth's radius in meters
  const toRad = deg => deg * Math.PI / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * 
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

function openGpsModal() {
  updateGpsModalUI();
  openModal('modal-gps-tracker');
  checkGpsSignal();
}
window.openGpsModal = openGpsModal;

function checkGpsSignal() {
  if (!navigator.geolocation) {
    setGpsStatus('error', 'GPS no soportado en este dispositivo');
    return;
  }
  
  setGpsStatus('ready', 'Conectando satélites...');
  navigator.geolocation.getCurrentPosition(
    pos => {
      const acc = Math.round(pos.coords.accuracy);
      const accText = '±' + acc + 'm';
      if (acc <= 8) setGpsStatus('ready', 'Señal Satelital Óptima', accText);
      else if (acc <= 20) setGpsStatus('ready', 'Señal Satelital Buena', accText);
      else setGpsStatus('ready', 'Señal Satelital Regular', accText);
    },
    err => {
      console.warn('GPS signal check:', err);
      if (err.code === 1) {
        setGpsStatus('error', 'Permiso de ubicación denegado');
      } else if (err.code === 3) {
        setGpsStatus('ready', 'Buscando satélites...', 'esperando señal');
      } else {
        setGpsStatus('error', 'Señal satelital no disponible');
      }
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
  );
}

function setGpsStatus(type, text, detail = '') {
  const dot = document.getElementById('gps-status-dot');
  const txt = document.getElementById('gps-status-text');
  const accEl = document.getElementById('gps-modal-accuracy');
  if (dot) dot.className = 'gps-status-dot ' + type;
  if (txt) txt.textContent = text;
  if (accEl) accEl.textContent = detail ? '(' + detail + ')' : '';
}

let gpsWarmupWatchId = null;

function startGpsShotTracking(club = selectedGpsClub) {
  if (!navigator.geolocation) {
    alert('Tu dispositivo o navegador no soporta GPS.');
    return;
  }

  const startBtn = document.getElementById('btn-gps-start-shot');
  if (startBtn) {
    startBtn.disabled = true;
    startBtn.innerHTML = '<span>📡 Fijando salida GPS...</span>';
  }
  setGpsStatus('tracking', 'Sincronizando satélites GPS...', 'buscando señal');

  let bestPos = null;
  let locked = false;

  const lockPointA = (pos) => {
    if (locked) return;
    locked = true;

    if (gpsWarmupWatchId !== null) {
      navigator.geolocation.clearWatch(gpsWarmupWatchId);
      gpsWarmupWatchId = null;
    }

    const lat = pos.coords.latitude;
    const lon = pos.coords.longitude;
    const acc = Math.round(pos.coords.accuracy);
    const currentHoleNum = (liveRoundActive && liveHolesList) ? (liveHolesList[liveCurrentIndex] + 1) : 1;

    activeGpsTracking = {
      startLat: lat,
      startLon: lon,
      startTime: Date.now(),
      club: club || selectedGpsClub,
      holeIdx: liveCurrentIndex,
      holeNum: currentHoleNum,
      lastLat: lat,
      lastLon: lon,
      distanceM: 0,
      distanceYd: 0,
      accuracy: acc,
      manualOffsetM: 0
    };

    if (navigator.vibrate) navigator.vibrate([40, 80, 40]);

    startGpsWatch();
    updateGpsModalUI();
    updateGpsBannerUI();

    if (typeof showPremiumToast === 'function') {
      showPremiumToast('📍 Salida fijada (±' + acc + 'm) con ' + activeGpsTracking.club + '. ¡Caminá a tu bola!');
    }
    closeModal('modal-gps-tracker');
  };

  // Immediate attempt using getCurrentPosition with cache fallback
  navigator.geolocation.getCurrentPosition(
    pos => {
      bestPos = pos;
      const acc = Math.round(pos.coords.accuracy);
      if (acc <= 40) {
        lockPointA(pos);
      }
    },
    err => {
      console.warn('GPS initial fast lock fallback:', err);
    },
    { enableHighAccuracy: true, timeout: 6000, maximumAge: 10000 }
  );

  gpsWarmupWatchId = navigator.geolocation.watchPosition(
    pos => {
      const acc = Math.round(pos.coords.accuracy);
      setGpsStatus('tracking', 'Sincronizando satélites...', '±' + acc + 'm');

      if (!bestPos || acc < bestPos.coords.accuracy) {
        bestPos = pos;
      }

      if (acc <= 40 || bestPos) {
        lockPointA(bestPos || pos);
      }
    },
    err => {
      console.warn('GPS warmup error:', err);
      if (bestPos) {
        lockPointA(bestPos);
      } else {
        if (err.code === 1) {
          alert('Permiso de GPS denegado. Habilitá la ubicación en tu navegador para medir distancias.');
        } else {
          alert('Buscando satélites GPS. Asegurate de tener la ubicación activada en tu teléfono.');
        }
        if (startBtn) {
          startBtn.disabled = false;
          startBtn.innerHTML = '<span>📍 Marcar Salida del Tiro</span>';
        }
        setGpsStatus('error', 'Error de señal GPS');
      }
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
  );

  setTimeout(() => {
    if (!locked && bestPos) {
      lockPointA(bestPos);
    }
  }, 3500);
}

function startGpsWatch() {
  if (gpsWatchId !== null) {
    navigator.geolocation.clearWatch(gpsWatchId);
    gpsWatchId = null;
  }

  gpsWatchId = navigator.geolocation.watchPosition(
    pos => {
      if (!activeGpsTracking) return;

      const currentLat = pos.coords.latitude;
      const currentLon = pos.coords.longitude;
      const currentAcc = Math.round(pos.coords.accuracy);

      // Only discard wildly inaccurate fixes (> 55m)
      if (currentAcc > 55) {
        activeGpsTracking.accuracy = currentAcc;
        setGpsStatus('tracking', 'Buscando mejor señal...', '±' + currentAcc + 'm');
        updateGpsLiveDisplays();
        return;
      }

      const rawDist = calculateHaversineDistance(
        activeGpsTracking.startLat,
        activeGpsTracking.startLon,
        currentLat,
        currentLon
      );

      // Deadzone smoothing
      let smoothedDist = rawDist;
      const currentBaseM = (activeGpsTracking.distanceM || 0) - (activeGpsTracking.manualOffsetM || 0);
      if (currentBaseM > 0 && Math.abs(rawDist - currentBaseM) < 1.0) {
        smoothedDist = currentBaseM;
      }

      const finalM = Math.max(0, smoothedDist + (activeGpsTracking.manualOffsetM || 0));

      activeGpsTracking.lastLat = currentLat;
      activeGpsTracking.lastLon = currentLon;
      activeGpsTracking.distanceM = finalM;
      activeGpsTracking.distanceYd = Math.round(finalM * 1.09361);
      activeGpsTracking.accuracy = currentAcc;

      if (currentAcc <= 6) {
        setGpsStatus('tracking', 'Señal Satelital Óptima', '±' + currentAcc + 'm');
      } else if (currentAcc <= 18) {
        setGpsStatus('tracking', 'Midiendo en vivo', '±' + currentAcc + 'm');
      } else {
        setGpsStatus('tracking', 'Midiendo (precisión estándar)', '±' + currentAcc + 'm');
      }

      updateGpsLiveDisplays();
    },
    err => {
      console.warn('GPS watch error:', err);
    },
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 3000 }
  );
}

// Manual calibration adjustment (+ / - meters)
window.adjustActiveGpsDistance = function(deltaM) {
  if (!activeGpsTracking) {
    if (typeof showPremiumToast === 'function') {
      showPremiumToast('Iniciá la medición de tiro para poder calibrar.');
    }
    return;
  }
  activeGpsTracking.manualOffsetM = (activeGpsTracking.manualOffsetM || 0) + deltaM;
  activeGpsTracking.distanceM = Math.max(0, (activeGpsTracking.distanceM || 0) + deltaM);
  activeGpsTracking.distanceYd = Math.round(activeGpsTracking.distanceM * 1.09361);
  updateGpsLiveDisplays();
  if (navigator.vibrate) navigator.vibrate(25);
  if (typeof showPremiumToast === 'function') {
    showPremiumToast('📏 Distancia ajustada: ' + activeGpsTracking.distanceM + 'm (' + activeGpsTracking.distanceYd + ' yd)');
  }
};

function finishGpsShotTracking() {
  if (gpsWarmupWatchId !== null) {
    navigator.geolocation.clearWatch(gpsWarmupWatchId);
    gpsWarmupWatchId = null;
  }
  if (!activeGpsTracking) return;

  if (gpsWatchId !== null) {
    navigator.geolocation.clearWatch(gpsWatchId);
    gpsWatchId = null;
  }

  const recorded = {
    id: 'shot_' + Date.now(),
    holeNum: activeGpsTracking.holeNum,
    club: activeGpsTracking.club,
    distanceM: activeGpsTracking.distanceM,
    distanceYd: activeGpsTracking.distanceYd,
    accuracyM: activeGpsTracking.accuracy,
    timestamp: new Date().toISOString()
  };

  liveRoundShots.push(recorded);
  saveData('golf_tracker_active_shots', liveRoundShots);

  const finalM = recorded.distanceM;
  const finalYd = recorded.distanceYd;
  const finalClub = recorded.club;

  activeGpsTracking = null;

  if (navigator.vibrate) navigator.vibrate([60, 100, 60, 100, 60]);

  updateGpsModalUI();
  updateGpsBannerUI();
  renderLiveHoleShots();
  closeModal('modal-gps-tracker');

  if (typeof showPremiumToast === 'function') {
    showPremiumToast('🎯 ¡Tiro registrado! ' + finalM + 'm (' + finalYd + ' yd) con ' + finalClub);
  }
}

function cancelGpsShotTracking() {
  if (gpsWarmupWatchId !== null) {
    navigator.geolocation.clearWatch(gpsWarmupWatchId);
    gpsWarmupWatchId = null;
  }
  if (gpsWatchId !== null) {
    navigator.geolocation.clearWatch(gpsWatchId);
    gpsWatchId = null;
  }
  activeGpsTracking = null;
  updateGpsModalUI();
  updateGpsBannerUI();
  if (typeof showPremiumToast === 'function') {
    showPremiumToast('Medición de tiro cancelada.');
  }
}
window.startGpsShotTracking = startGpsShotTracking;
window.finishGpsShotTracking = finishGpsShotTracking;
window.cancelGpsShotTracking = cancelGpsShotTracking;

function updateGpsLiveDisplays() {
  if (!activeGpsTracking) return;

  const m = activeGpsTracking.distanceM || 0;
  const yd = activeGpsTracking.distanceYd || 0;
  const acc = activeGpsTracking.accuracy || 3;

  let accPill = '🟢 ±' + acc + 'm';
  if (acc > 12) accPill = '🟠 ±' + acc + 'm';
  else if (acc > 7) accPill = '🟡 ±' + acc + 'm';

  const bDist = document.getElementById('gps-banner-dist');
  const bYd = document.getElementById('gps-banner-yd');
  const bAcc = document.getElementById('gps-banner-accuracy');
  if (bDist) bDist.textContent = m;
  if (bYd) bYd.textContent = '(' + yd + ' yd)';
  if (bAcc) bAcc.textContent = accPill;

  const mDist = document.getElementById('gps-modal-dist');
  const mYd = document.getElementById('gps-modal-yd');
  if (mDist) mDist.textContent = m;
  if (mYd) mYd.textContent = yd + ' yardas';
}

function updateGpsBannerUI() {
  const banner = document.getElementById('live-gps-tracking-banner');
  const gpsBadge = document.getElementById('btn-open-live-gps');

  if (!banner) return;

  if (activeGpsTracking) {
    banner.style.display = 'flex';
    const cEl = document.getElementById('gps-banner-club');
    const hEl = document.getElementById('gps-banner-hole');
    if (cEl) cEl.textContent = activeGpsTracking.club;
    if (hEl) hEl.textContent = activeGpsTracking.holeNum;
    updateGpsLiveDisplays();
    if (gpsBadge) gpsBadge.classList.add('active-tracking');
  } else {
    banner.style.display = 'none';
    if (gpsBadge) gpsBadge.classList.remove('active-tracking');
  }
}

function updateGpsModalUI() {
  const startBtn = document.getElementById('btn-gps-start-shot');
  const finishBtn = document.getElementById('btn-gps-finish-shot');
  const cancelBtn = document.getElementById('btn-gps-cancel-shot');
  const clubWrap = document.getElementById('gps-club-selector-wrap');
  const activeBadge = document.getElementById('gps-modal-active-club-badge');
  const instructions = document.getElementById('gps-instructions-text');

  if (activeGpsTracking) {
    if (startBtn) startBtn.style.display = 'none';
    if (finishBtn) finishBtn.style.display = 'block';
    if (cancelBtn) cancelBtn.style.display = 'block';
    if (clubWrap) clubWrap.style.display = 'none';
    if (activeBadge) {
      activeBadge.textContent = 'Palo: ' + activeGpsTracking.club + ' (Hoyo ' + activeGpsTracking.holeNum + ')';
      activeBadge.style.display = 'inline-block';
    }
    if (instructions) {
      instructions.innerHTML = '🚶 <strong>Caminando hacia la bola...</strong> La distancia se actualiza a cada paso. Al llegar, tocá <strong>"Llegué a la Bola"</strong>.';
    }
    setGpsStatus('tracking', 'Midiendo en vivo', '±' + (activeGpsTracking.accuracy || 3) + 'm');
    updateGpsLiveDisplays();
  } else {
    if (startBtn) {
      startBtn.style.display = 'block';
      startBtn.disabled = false;
      startBtn.innerHTML = '<span>📍 Marcar Salida del Tiro</span>';
    }
    if (finishBtn) finishBtn.style.display = 'none';
    if (cancelBtn) cancelBtn.style.display = 'none';
    if (clubWrap) clubWrap.style.display = 'block';
    if (activeBadge) {
      activeBadge.textContent = 'Palo: ' + selectedGpsClub;
      activeBadge.style.display = 'inline-block';
    }
    if (instructions) {
      instructions.innerHTML = 'Parate donde vas a ejecutar el tiro, elegí tu palo y tocá <strong>"Marcar Salida"</strong>. Luego caminá hacia donde cayó la bola para ver la distancia en tiempo real.';
    }
    const mDist = document.getElementById('gps-modal-dist');
    const mYd = document.getElementById('gps-modal-yd');
    if (mDist) mDist.textContent = '0';
    if (mYd) mYd.textContent = '0 yardas';
    setGpsStatus('ready', 'Listo para medir');
  }

  renderGpsShotsHistoryList();
}

function renderLiveHoleShots() {
  const container = document.getElementById('live-hole-shots-container');
  if (!container) return;

  const currentHoleNum = (liveRoundActive && liveHolesList) ? (liveHolesList[liveCurrentIndex] + 1) : 1;
  const holeShots = liveRoundShots.filter(s => s.holeNum === currentHoleNum);

  if (holeShots.length === 0) {
    container.style.display = 'none';
    container.innerHTML = '';
    return;
  }

  container.style.display = 'flex';
  container.innerHTML = holeShots.map(s => (
    '<span class="shot-pill">' +
      '<span>📍 ' + s.club + ':</span> ' +
      '<strong>' + s.distanceM + 'm</strong> ' +
      '<span style="opacity: 0.7;">(' + s.distanceYd + 'yd)</span>' +
    '</span>'
  )).join('');
}

function renderGpsShotsHistoryList() {
  const container = document.getElementById('gps-shots-history-container');
  const list = document.getElementById('gps-shots-history-list');
  if (!container || !list) return;

  if (liveRoundShots.length === 0) {
    container.style.display = 'none';
    list.innerHTML = '';
    return;
  }

  container.style.display = 'block';
  list.innerHTML = liveRoundShots.map((s, idx) => (
    '<div class="gps-history-item">' +
      '<div>' +
        '<span class="gps-history-club">' + s.club + '</span>' +
        '<span style="color: var(--text-muted); font-size: 0.7rem; margin-left: 0.35rem;">Hoyo ' + s.holeNum + '</span>' +
      '</div>' +
      '<div style="display: flex; align-items: center; gap: 0.5rem;">' +
        '<span class="gps-history-dist">' + s.distanceM + 'm <span style="font-size: 0.68rem; font-weight: normal; color: #94a3b8;">(' + s.distanceYd + 'yd)</span></span>' +
        '<button type="button" onclick="deleteRecordedShot(' + idx + ')" style="background: none; border: none; color: #f87171; cursor: pointer; font-size: 0.8rem; padding: 0.15rem 0.3rem;" title="Eliminar tiro">✕</button>' +
      '</div>' +
    '</div>'
  )).join('');
}

window.deleteRecordedShot = function(idx) {
  if (confirm('¿Eliminar este tiro registrado?')) {
    liveRoundShots.splice(idx, 1);
    saveData('golf_tracker_active_shots', liveRoundShots);
    renderGpsShotsHistoryList();
    renderLiveHoleShots();
  }
};

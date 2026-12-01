"use strict";

/* ---------- Intro exhibit: scan a claim, then stamp it ---------- */
const demoClaims = [
    { text: "Aether City officials deleted the emergency announcement on purpose.", stamp: "Unverified" },
    { text: "Every citizen saw the warning before it vanished.", stamp: "Misleading" },
    { text: "The announcement was removed from the city feed at 6:02 pm.", stamp: "Supported" },
    { text: "An AI assistant says no announcement ever existed.", stamp: "Contradicted" }
];

const exhibit = document.querySelector(".exhibit");
const demoText = document.getElementById("demoText");
const demoStamp = document.getElementById("demoStamp");
let demoIndex = 0;
let demoTimers = [];

function runDemo() {
    if (!exhibit || !demoText || !demoStamp) return;
    const claim = demoClaims[demoIndex];
    exhibit.classList.add("swap");
    demoStamp.className = "stamp";

    demoTimers.push(setTimeout(() => {
        demoText.textContent = claim.text;
        exhibit.classList.remove("swap");
        exhibit.classList.remove("scanning");
        void exhibit.offsetWidth; // restart the scan animation
        exhibit.classList.add("scanning");
    }, 400));

    demoTimers.push(setTimeout(() => {
        demoStamp.textContent = claim.stamp;
        demoStamp.className = "stamp show " + claim.stamp.toLowerCase();
    }, 2300));

    demoTimers.push(setTimeout(() => {
        demoIndex = (demoIndex + 1) % demoClaims.length;
        runDemo();
    }, 5600));
}

function stopDemo() {
    demoTimers.forEach(clearTimeout);
    demoTimers = [];
}

/* Snap the exhibit to the background grid */
const introEl = document.getElementById("intro");
function alignGrid() {
    if (!introEl || !exhibit || !demoText) return;
    const G = 44;
    const saved = demoText.textContent;
    exhibit.style.height = "auto";
    let tallest = 0;
    demoClaims.forEach(c => {
        demoText.textContent = c.text;
        tallest = Math.max(tallest, exhibit.offsetHeight);
    });
    demoText.textContent = saved;
    exhibit.style.height = Math.ceil(tallest / G) * G + "px";
    const top = exhibit.getBoundingClientRect().top - introEl.getBoundingClientRect().top;
    introEl.style.setProperty("--grid-y", (((top % G) + G) % G) + "px");
}
alignGrid();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(alignGrid);
window.addEventListener("resize", alignGrid);

runDemo();

/* ---------- End-to-End Investigation Telemetry & Grading (Case 001) ---------- */
const investigationTelemetry = {
    newsExhibitsCollected: 0,
    labCluesReviewed: 0,
    witnessCluesReviewed: 0,
    witnessQuestionsAsked: 0,
    aiPromptsQueried: 0,

    labArtifactsVerified: 0,
    labArtifactMistakes: 0,
    witnessesEvaluated: 0,
    witnessEvalMistakes: 0,
    aiAuditsCompleted: 0,
    aiAuditMistakes: 0,

    labLinksEstablished: 0,
    labLinkMistakes: 0,
    witnessLinksEstablished: 0,
    witnessLinkMistakes: 0,
    aiLinksReconciled: 0,
    aiLinkMistakes: 0,

    actionLog: []
};

function logTelemetryEvent(stage, detail, isPenalty = false) {
    investigationTelemetry.actionLog.push({
        stage,
        detail,
        isPenalty,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })
    });
}

function resetInvestigationTelemetry() {
    investigationTelemetry.newsExhibitsCollected = 0;
    investigationTelemetry.labCluesReviewed = 0;
    investigationTelemetry.witnessCluesReviewed = 0;
    investigationTelemetry.witnessQuestionsAsked = 0;
    investigationTelemetry.aiPromptsQueried = 0;

    investigationTelemetry.labArtifactsVerified = 0;
    investigationTelemetry.labArtifactMistakes = 0;
    investigationTelemetry.witnessesEvaluated = 0;
    investigationTelemetry.witnessEvalMistakes = 0;
    investigationTelemetry.aiAuditsCompleted = 0;
    investigationTelemetry.aiAuditMistakes = 0;

    investigationTelemetry.labLinksEstablished = 0;
    investigationTelemetry.labLinkMistakes = 0;
    investigationTelemetry.witnessLinksEstablished = 0;
    investigationTelemetry.witnessLinkMistakes = 0;
    investigationTelemetry.aiLinksReconciled = 0;
    investigationTelemetry.aiLinkMistakes = 0;
    investigationTelemetry.actionLog = [];
}

function computeVerdictScores() {
    const t = investigationTelemetry;

    const totalDiligenceActions =
        Math.min(t.newsExhibitsCollected, 3) +
        Math.min(t.labCluesReviewed, 3) +
        Math.min(t.witnessCluesReviewed, 3) +
        Math.min(t.witnessQuestionsAsked, 6) +
        Math.min(t.aiPromptsQueried, 3);
    const accountability = Math.round((totalDiligenceActions / 18) * 35);

    const totalEvaluations =
        Math.min(t.labArtifactsVerified, 4) +
        Math.min(t.witnessesEvaluated, 2) +
        Math.min(t.aiAuditsCompleted, 3);
    const totalEvalMistakes =
        t.labArtifactMistakes + t.witnessEvalMistakes + t.aiAuditMistakes;
    const rawIntegrity = (totalEvaluations / 9) * 35;
    const integrity = Math.max(0, Math.round(rawIntegrity - totalEvalMistakes * 2));

    const totalCorrelations =
        Math.min(t.labLinksEstablished, 3) +
        Math.min(t.witnessLinksEstablished, 3) +
        Math.min(t.aiLinksReconciled, 3);
    const totalLinkMistakes =
        t.labLinkMistakes + t.witnessLinkMistakes + t.aiLinkMistakes;
    const rawResponsibility = (totalCorrelations / 9) * 30;
    const responsibility = Math.max(0, Math.round(rawResponsibility - totalLinkMistakes * 1.5));

    const total = accountability + integrity + responsibility;
    const totalMistakes = totalEvalMistakes + totalLinkMistakes;

    let rank = "PROVISIONAL ANALYST";
    if (total >= 95 && totalMistakes === 0) {
        rank = "S-RANK // CHIEF TRUTH AUDITOR";
    } else if (total >= 85) {
        rank = "A-RANK // SENIOR INVESTIGATOR";
    } else if (total >= 70) {
        rank = "B-RANK // FIELD VERIFIER";
    } else {
        rank = "C-RANK // JUNIOR REVIEWER";
    }

    return {
        total,
        accountability,
        integrity,
        responsibility,
        rank,
        totalMistakes,
        totalEvalMistakes,
        totalLinkMistakes
    };
}

/* ---------- Case Selection Screen ---------- */
const upcomingCaseDossiers = {
    "003": {
        code: "CASE 003",
        title: "The Altered Record",
        description: "Public transport logs appear edited after an overnight transit disruption across central nodes.",
        claim: "Dispatchers scrubbed late-night rail entries to hide a signalling failure.",
        angle: "Cross-check automated station sensors, checksum logs, and shift handoff notes."
    },
    "004": {
        code: "CASE 004",
        title: "The Viral Numbers",
        description: "A chart showing a sudden spike in grid outages goes viral while underlying telemetry tells a quieter story.",
        claim: "Half of Aether City lost power during Tuesday's peak load.",
        angle: "Audit axis scaling, baseline definitions, and substation telemetry feeds."
    },
    "005": {
        code: "CASE 005",
        title: "The Impostor Expert",
        description: "An authoritative commentator cites fabricated lab findings to steer public debate on municipal sensors.",
        claim: "An independent researcher proved air-quality monitors were calibrated to mask readings.",
        angle: "Verify institutional affiliations, published datasets, and AI summary claims."
    }
};

const casesScreen = document.getElementById("cases");
const caseCards = document.querySelectorAll(".case-card");
const launchCaseButtons = document.querySelectorAll("[data-launch-case]");
const previewCaseButtons = document.querySelectorAll("[data-preview-case]");
const casePreviewPanel = document.getElementById("casePreview");
const previewCode = document.getElementById("previewCode");
const previewTitle = document.getElementById("previewTitle");
const previewDescription = document.getElementById("previewDescription");
const previewClaim = document.getElementById("previewClaim");
const previewAngle = document.getElementById("previewAngle");
const closePreviewButton = document.getElementById("closePreview");
const backToIntroButton = document.getElementById("backToIntro");
const caseSelectionStatus = document.getElementById("caseSelectionStatus");

function clearPreviewHighlight() {
    caseCards.forEach(card => card.classList.remove("is-previewing"));
}

function closeCasePreview() {
    if (!casePreviewPanel) return;
    casePreviewPanel.hidden = true;
    clearPreviewHighlight();
    caseSelectionStatus.textContent = "Cases 001 and 002 are playable. Select a dossier to launch or preview upcoming files.";
}

function openCasePreview(caseId) {
    const dossier = upcomingCaseDossiers[caseId];
    if (!dossier) return;

    clearPreviewHighlight();
    const targetCard = document.querySelector(`.case-card[data-case="${caseId}"]`);
    if (targetCard) {
        targetCard.classList.add("is-previewing");
    }

    previewCode.textContent = dossier.code;
    previewTitle.textContent = dossier.title;
    previewDescription.textContent = dossier.description;
    previewClaim.textContent = dossier.claim;
    previewAngle.textContent = dossier.angle;

    casePreviewPanel.hidden = false;
    caseSelectionStatus.textContent = `Previewing ${dossier.code}: ${dossier.title} (Coming Soon).`;
}

/* ---------- Case 001: Headquarters briefing ---------- */
const beats = [
    "At 6:02 pm yesterday, an emergency announcement vanished from the Aether City feed. By morning, thousands of citizens were sharing one claim: <strong>officials deleted it on purpose.</strong>",
    "Nobody has shown proof either way. Your job is to find out what actually happened, and to say clearly what can only be called unverified.",
    "You will work through six stops, together with a team of up to five investigators. Judge every claim as <strong>Supported, Contradicted, Unverified or Misleading.</strong>",
    "At the AI Analysis Centre, an AI assistant will offer explanations. It is useful, and it is not always right. Check what it says against the evidence. We score you on <strong>Accountability, Integrity and Responsibility.</strong>"
];

const startButton = document.getElementById("startButton");
const hq = document.getElementById("hq");
const transcript = document.getElementById("transcript");
const nextBeat = document.getElementById("nextBeat");
const acceptCase = document.getElementById("acceptCase");
const beatCount = document.getElementById("beatCount");
const hqStatus = document.getElementById("hqStatus");
const routeItems = document.querySelectorAll("#route li");
let beat = 0;

function showBeat() {
    if (!transcript) return;
    const p = document.createElement("p");
    p.innerHTML = beats[beat];
    transcript.appendChild(p);
    beatCount.textContent = `${beat + 1} of ${beats.length}`;
    if (beat === beats.length - 1) {
        nextBeat.hidden = true;
        acceptCase.hidden = false;
        acceptCase.focus();
    }
}

function resetHqBriefing() {
    if (!transcript) return;
    transcript.textContent = "";
    beat = 0;
    nextBeat.hidden = false;
    acceptCase.hidden = true;
    hqStatus.textContent = "";
    showBeat();
}

function launchCase001() {
    closeCasePreview();
    casesScreen.hidden = true;
    introEl.hidden = true;
    hq002.hidden = true;
    newsroom002.hidden = true;
    lab002.hidden = true;
    witnessRoom002Screen.hidden = true;
    if (aiCentre002Screen) aiCentre002Screen.hidden = true;
    if (verdictRoom002Screen) verdictRoom002Screen.hidden = true;
    if (completion002Screen) completion002Screen.hidden = true;
    if (hq003) hq003.hidden = true;
    if (newsroom003) newsroom003.hidden = true;
    if (lab003) lab003.hidden = true;
    if (witnessRoom003Screen) witnessRoom003Screen.hidden = true;
    if (aiCentre003Screen) aiCentre003Screen.hidden = true;
    if (verdictRoom003Screen) verdictRoom003Screen.hidden = true;
    if (completion003Screen) completion003Screen.hidden = true;
    hq.hidden = false;
    window.scrollTo(0, 0);
    resetHqBriefing();
    applyAdminBypassPerks();
    nextBeat.focus();
}

/* ---------- Case 002: The Synthetic Witness (Briefing & Intake) ---------- */
const beats002 = [
    "Late last night, a vertical video clip went viral across Aether City. It appears to show a local witness named <strong>Kiran Vance</strong> describing an incident outside North Rail Gate 4.",
    "<strong>Your Investigation Objective:</strong> Determine whether this viral video is authentic, and establish what can responsibly be concluded from the available records.",
    "Do not rely on appearance alone. A clip can look sharp, sound emotional, and even cite real public events while still being synthetic or misattributed.",
    "Start in Case 002 Evidence Intake: inspect the viral video exhibit, original upload context, checkable transcript claims, independent municipal records, and our realism advisory note."
];

const hq002 = document.getElementById("hq002");
const transcript002 = document.getElementById("transcript002");
const nextBeat002 = document.getElementById("nextBeat002");
const acceptCase002 = document.getElementById("acceptCase002");
const hq002BackToCases = document.getElementById("hq002BackToCases");
const beatCount002 = document.getElementById("beatCount002");
const hqStatus002 = document.getElementById("hqStatus002");
const route002Items = document.querySelectorAll("#route002 li");

const newsroom002 = document.getElementById("newsroom002");
const c2CollectButtons = document.querySelectorAll(".case002-collect-btn");
const evidenceCount002 = document.getElementById("evidenceCount002");
const newsStatus002 = document.getElementById("newsStatus002");
const finishIntake002 = document.getElementById("finishIntake002");
const c2BackToCases = document.getElementById("c2BackToCases");

const toggleVideoPreviewBtn = document.getElementById("toggleVideoPreviewBtn");
const videoViewport = document.getElementById("videoViewport");
const videoPlaybackBadge = document.getElementById("videoPlaybackBadge");
const videoTimecode = document.getElementById("videoTimecode");
const videoCaptionBar = document.getElementById("videoCaptionBar");

const c2VideoCaptions = [
    {
        time: "00:08 / 00:38",
        text: "\"I was standing right by North Gate 4 at 7:15 pm when the substation transformer blew and they locked the shutters...\""
    },
    {
        time: "00:21 / 00:38",
        text: "\"Smoke poured off Substation B7 by the east fence—everybody on the platform saw it happen...\""
    },
    {
        time: "00:34 / 00:38",
        text: "\"I'm a senior night dispatcher, Badge #4491, and management ordered an intentional blackout.\""
    }
];

let beat002 = 0;
let collectedEvidence002 = new Set();
let videoPreviewTimer = null;
let videoCaptionIndex = 0;
let videoPlaying = false;

function stopCase002VideoPreview() {
    if (videoPreviewTimer) {
        clearInterval(videoPreviewTimer);
        videoPreviewTimer = null;
    }
    videoPlaying = false;
    if (videoViewport) videoViewport.classList.remove("is-playing");
    if (toggleVideoPreviewBtn) toggleVideoPreviewBtn.textContent = "Play Exhibit Preview";
    if (videoPlaybackBadge) {
        videoPlaybackBadge.textContent = "Placeholder Ready";
        videoPlaybackBadge.className = "artifact-badge pending";
    }
}

function startCase002VideoPreview() {
    videoPlaying = true;
    if (videoViewport) videoViewport.classList.add("is-playing");
    if (toggleVideoPreviewBtn) toggleVideoPreviewBtn.textContent = "Pause Exhibit Preview";
    if (videoPlaybackBadge) {
        videoPlaybackBadge.textContent = "Simulating Clip";
        videoPlaybackBadge.className = "artifact-badge verified";
    }

    const applyCaption = () => {
        const frame = c2VideoCaptions[videoCaptionIndex];
        if (videoTimecode) videoTimecode.textContent = frame.time;
        if (videoCaptionBar) videoCaptionBar.textContent = frame.text;
        videoCaptionIndex = (videoCaptionIndex + 1) % c2VideoCaptions.length;
    };

    applyCaption();
    videoPreviewTimer = setInterval(applyCaption, 2400);
}

if (toggleVideoPreviewBtn) {
    toggleVideoPreviewBtn.addEventListener("click", () => {
        if (videoPlaying) {
            stopCase002VideoPreview();
        } else {
            startCase002VideoPreview();
        }
    });
}

function showBeat002() {
    if (!transcript002) return;
    const p = document.createElement("p");
    p.innerHTML = beats002[beat002];
    transcript002.appendChild(p);
    beatCount002.textContent = `${beat002 + 1} of ${beats002.length}`;
    if (beat002 === beats002.length - 1) {
        nextBeat002.hidden = true;
        acceptCase002.hidden = false;
        acceptCase002.focus();
    }
}

function resetHqBriefing002() {
    if (!transcript002) return;
    transcript002.textContent = "";
    beat002 = 0;
    nextBeat002.hidden = false;
    acceptCase002.hidden = true;
    hqStatus002.textContent = "";
    route002Items.forEach((li, idx) => {
        li.className = idx === 0 ? "current" : "";
    });
    showBeat002();
}

function launchCase002() {
    closeCasePreview();
    stopCase002VideoPreview();
    casesScreen.hidden = true;
    introEl.hidden = true;
    hq.hidden = true;
    newsroom.hidden = true;
    labScreen.hidden = true;
    witnessRoomScreen.hidden = true;
    aiCentreScreen.hidden = true;
    verdictRoomScreen.hidden = true;
    newsroom002.hidden = true;
    lab002.hidden = true;
    witnessRoom002Screen.hidden = true;
    if (aiCentre002Screen) aiCentre002Screen.hidden = true;
    if (verdictRoom002Screen) verdictRoom002Screen.hidden = true;
    if (completion002Screen) completion002Screen.hidden = true;
    if (hq003) hq003.hidden = true;
    if (newsroom003) newsroom003.hidden = true;
    if (lab003) lab003.hidden = true;
    if (witnessRoom003Screen) witnessRoom003Screen.hidden = true;
    if (aiCentre003Screen) aiCentre003Screen.hidden = true;
    if (verdictRoom003Screen) verdictRoom003Screen.hidden = true;
    if (completion003Screen) completion003Screen.hidden = true;
    hq002.hidden = false;
    window.scrollTo(0, 0);
    resetHqBriefing002();
    applyAdminBypassPerks();
    nextBeat002.focus();
}

if (nextBeat002) {
    nextBeat002.addEventListener("click", () => {
        if (beat002 < beats002.length - 1) {
            beat002++;
            showBeat002();
        }
    });
}

if (acceptCase002) {
    acceptCase002.addEventListener("click", () => {
        hq002.hidden = true;
        newsroom002.hidden = false;
        route002Items[0].className = "done";
        route002Items[1].className = "current";
        window.scrollTo(0, 0);
    });
}

if (hq002BackToCases) {
    hq002BackToCases.addEventListener("click", () => {
        hq002.hidden = true;
        casesScreen.hidden = false;
        window.scrollTo(0, 0);
    });
}

if (c2BackToCases) {
    c2BackToCases.addEventListener("click", () => {
        stopCase002VideoPreview();
        newsroom002.hidden = true;
        casesScreen.hidden = false;
        window.scrollTo(0, 0);
    });
}

c2CollectButtons.forEach(button => {
    button.addEventListener("click", () => {
        const id = button.dataset.c2Evidence;
        if (collectedEvidence002.has(id)) return;

        collectedEvidence002.add(id);
        button.disabled = true;
        button.textContent = "Exhibit logged ✓";

        evidenceCount002.textContent = `Case 002 exhibits logged: ${collectedEvidence002.size} / 5`;

        if (collectedEvidence002.size === 5) {
            newsStatus002.textContent =
                "All five Case 002 exhibits logged. Initial briefing and evidence intake are complete.";
            finishIntake002.hidden = false;
        } else {
            newsStatus002.textContent =
                "Exhibit logged. Continue reviewing the remaining Case 002 exhibits.";
        }
    });
});

finishIntake002.addEventListener("click", () => {
    stopCase002VideoPreview();
    route002Items[1].className = "done";
    route002Items[2].className = "current";
    newsroom002.hidden = true;
    lab002.hidden = false;
    window.scrollTo(0, 0);
    initCase002Lab();
});

/* ---------- Case 002: Stage 1 - Evidence Laboratory ---------- */
const lab002 = document.getElementById("lab002");

const case002ExhibitsDetail = {
    ex1: {
        code: "EXHIBIT 01 // VIRAL VIDEO EXHIBIT",
        title: "Eyewitness Video Clip ('Kiran Vance')",
        typeBadge: "Primary Video File",
        summary: "38-second vertical video depicting a person claiming to be Kiran Vance describing a rail-yard event.",
        detailHtml: `
            <div class="c2-exhibit-detail-box">
                <div class="c2-detail-section">
                    <span class="lab-step-tag">AUDIO &amp; VISUAL SPECIFICATIONS</span>
                    <p><strong>Resolution:</strong> 720 × 1280 (Vertical 9:16) • 29.97 fps • Audio H.264 / AAC 44.1 kHz</p>
                    <p><strong>Visual Characteristics:</strong> Natural face illumination, subtle skin texture shifts, natural ocular blinking, and realistic background rail platform ambient noise.</p>
                </div>
                <div class="c2-detail-section">
                    <span class="lab-step-tag">PROVENANCE BOUNDARY</span>
                    <p class="c2-boundary-note">
                        <strong>Forensic Rule:</strong> Visual quality, lip-sync alignment, or natural facial expressions alone CANNOT prove authenticity.
                        Synthetic media can replicate visual realism perfectly, while genuine videos can suffer from compression artifacts.
                    </p>
                </div>
            </div>
        `
    },
    ex2: {
        code: "EXHIBIT 02 // UPLOAD CONTEXT",
        title: "Aggregator Upload & Container Metadata",
        typeBadge: "Digital Metadata",
        summary: "File header and channel history from aggregator account @AetherWatch_Live.",
        detailHtml: `
            <div class="c2-exhibit-detail-box">
                <div class="c2-detail-section">
                    <span class="lab-step-tag">CHANNEL &amp; FILE METADATA</span>
                    <p><strong>Uploader Account:</strong> @AetherWatch_Live (Account created 11 days prior to upload)</p>
                    <p><strong>Upload Timestamp:</strong> Yesterday at 7:42 pm (27 minutes after reported 7:15 pm incident)</p>
                    <p><strong>Container Analysis:</strong> MP4 container metadata shows the video was uploaded via a desktop web browser. All original camera EXIF tags, GPS location flags, and device hardware serial numbers were stripped during re-encoding.</p>
                </div>
                <div class="c2-detail-section">
                    <span class="lab-step-tag">PROVENANCE BOUNDARY</span>
                    <p class="c2-boundary-note">
                        <strong>Forensic Rule:</strong> Stripped metadata indicates re-encoding or aggregator handling, but does NOT prove a file is synthetic. Anonymous distribution limits chain-of-custody verification.
                    </p>
                </div>
            </div>
        `
    },
    ex3: {
        code: "EXHIBIT 03 // TRANSCRIPT & CLAIMS",
        title: "Verbal Witness Assertions",
        typeBadge: "Spoken Transcript",
        summary: "Breakdown of the four testable claims made by the speaker in the viral clip.",
        detailHtml: `
            <div class="c2-exhibit-detail-box">
                <div class="c2-detail-section">
                    <span class="lab-step-tag">ITEMIZED SPOKEN CLAIMS</span>
                    <ul class="c2-claims-list">
                        <li><strong>Claim 1 (Gate Closure):</strong> "North Rail Gate 4 was locked to commuters at 7:15 pm."</li>
                        <li><strong>Claim 2 (Substation Incident):</strong> "Smoke poured off Substation B7 by the east fence."</li>
                        <li><strong>Claim 3 (Dispatcher Identity):</strong> "I'm a senior night dispatcher, Badge #4491."</li>
                        <li><strong>Claim 4 (Intentional Blackout):</strong> "Management ordered an intentional blackout across the rail yard."</li>
                    </ul>
                </div>
                <div class="c2-detail-section">
                    <span class="lab-step-tag">PROVENANCE BOUNDARY</span>
                    <p class="c2-boundary-note">
                        <strong>Forensic Rule:</strong> Spoken statements must be evaluated independently. Including true public facts in a statement does not guarantee the rest of the claim or speaker identity is true.
                    </p>
                </div>
            </div>
        `
    },
    ex4: {
        code: "EXHIBIT 04 // MUNICIPAL RECORD",
        title: "Municipal Transit & Grid Official Bulletin",
        typeBadge: "Corroborating Document",
        summary: "Official municipal log of transit operations and power grid telemetry for North Station.",
        detailHtml: `
            <div class="c2-exhibit-detail-box">
                <div class="c2-detail-section">
                    <span class="lab-step-tag">OFFICIAL MUNICIPAL ENTRIES</span>
                    <p><strong>Transit Log [19:15]:</strong> North Rail Gate 4 automated shutters engaged at 7:15 pm due to localized electrical trip.</p>
                    <p><strong>Substation Sensor [19:14:48]:</strong> Substation B7 registered an insulator arc; smoke sensor triggered alarm along east perimeter fence.</p>
                    <p><strong>Personnel Directory:</strong> Badge #4491 is assigned to retired dispatcher H. Vance (inactive 3 years). No employee named 'Kiran Vance' exists in active shift logs.</p>
                    <p><strong>Grid Command Log:</strong> Substation B7 trip was automatic via safety circuit breakers. No manual blackout order was logged or issued.</p>
                </div>
            </div>
        `
    },
    ex5: {
        code: "EXHIBIT 05 // BUREAU ADVISORY",
        title: "Bureau Methodology & Provenance Note",
        typeBadge: "Forensic Standard",
        summary: "Standard investigative guidelines regarding video realism, synthetic media, and corroboration.",
        detailHtml: `
            <div class="c2-exhibit-detail-box">
                <div class="c2-detail-section">
                    <span class="lab-step-tag">BUREAU EVALUATION PRINCIPLES</span>
                    <p>1. <strong>Do Not Guess AI Generation:</strong> Never label media as 'AI-generated' solely because visual details look unusual, grainy, or synthetic. Provenance requires chain-of-custody examination and official record cross-checking.</p>
                    <p>2. <strong>Corroboration Over Appearance:</strong> A realistic-looking speaker can recite false claims, and genuine footage can describe real events inaccurately. Truth requires comparing claims against verifiable independent records.</p>
                    <p>3. <strong>Strict Classification Standards:</strong> Classify assertions strictly as Supported (backed by primary logs), Contradicted (refuted by primary logs), or Unverified (lacking sufficient evidence).</p>
                </div>
            </div>
        `
    }
};

const case002ClaimEvaluations = [
    {
        id: "c2_claim1",
        code: "CLAIM 01 // GATE CLOSURE",
        claimText: "\"North Rail Gate 4 was locked to commuters at 7:15 pm.\"",
        evidenceOptions: [
            { value: "", text: "-- Select strongest corroborating evidence --" },
            { value: "municipal_gate", text: "Exhibit 04: Transit log confirms Gate 4 automated shutters engaged at 7:15 pm." },
            { value: "uploader_post", text: "Exhibit 02: @AetherWatch_Live post caption timestamp." },
            { value: "video_realism", text: "Exhibit 01: Visual realism of the platform video." }
        ],
        correctEvidence: "municipal_gate",
        statusOptions: [
            { value: "", text: "-- Select factual status --" },
            { value: "supported", text: "Supported — Verified by municipal transit records." },
            { value: "contradicted", text: "Contradicted — Refuted by official station logs." },
            { value: "unverified", text: "Unverified — Cannot be verified from available records." }
        ],
        correctStatus: "supported"
    },
    {
        id: "c2_claim2",
        code: "CLAIM 02 // SUBSTATION SMOKE",
        claimText: "\"Smoke poured off Substation B7 by the east fence.\"",
        evidenceOptions: [
            { value: "", text: "-- Select strongest corroborating evidence --" },
            { value: "sensor_smoke", text: "Exhibit 04: Substation B7 sensor logged insulator arc & smoke alarm." },
            { value: "metadata_exif", text: "Exhibit 02: Browser upload metadata." },
            { value: "advisory_note", text: "Exhibit 05: Bureau methodology note." }
        ],
        correctEvidence: "sensor_smoke",
        statusOptions: [
            { value: "", text: "-- Select factual status --" },
            { value: "supported", text: "Supported — Corroborated by telemetry sensor logs." },
            { value: "contradicted", text: "Contradicted — Refuted by municipal electrical logs." },
            { value: "unverified", text: "Unverified — Lacks independent corroboration." }
        ],
        correctStatus: "supported"
    },
    {
        id: "c2_claim3",
        code: "CLAIM 03 // DISPATCHER BADGE",
        claimText: "\"I'm a senior night dispatcher, Badge #4491.\"",
        evidenceOptions: [
            { value: "", text: "-- Select strongest corroborating evidence --" },
            { value: "personnel_dir", text: "Exhibit 04: Directory shows Badge #4491 belongs to an inactive employee; 'Kiran Vance' unlisted." },
            { value: "video_audio", text: "Exhibit 01: High audio fidelity of the speaker's voice." },
            { value: "post_caption", text: "Exhibit 02: Aggregator video title." }
        ],
        correctEvidence: "personnel_dir",
        statusOptions: [
            { value: "", text: "-- Select factual status --" },
            { value: "supported", text: "Supported — Verified by shift records." },
            { value: "contradicted", text: "Contradicted — Refuted by official personnel directory." },
            { value: "unverified", text: "Unverified — Insufficient evidence to judge." }
        ],
        correctStatus: "contradicted"
    },
    {
        id: "c2_claim4",
        code: "CLAIM 04 // INTENTIONAL BLACKOUT",
        claimText: "\"Management ordered an intentional blackout across the rail yard.\"",
        evidenceOptions: [
            { value: "", text: "-- Select strongest corroborating evidence --" },
            { value: "grid_command", text: "Exhibit 04: Grid Command log confirms automatic trip; no manual blackout order logged." },
            { value: "unsupported_talk", text: "Exhibit 03: Video transcript assertion." },
            { value: "method_rule", text: "Exhibit 05: Rule against guessing AI media." }
        ],
        correctEvidence: "grid_command",
        statusOptions: [
            { value: "", text: "-- Select factual status --" },
            { value: "supported", text: "Supported — Confirmed by Grid Command." },
            { value: "contradicted", text: "Contradicted — Directly contradicted by automatic circuit breaker logs." },
            { value: "unverified", text: "Unverified — No records exist." }
        ],
        correctStatus: "contradicted"
    }
];

let inspectedExhibits002 = new Set();
let evaluatedClaims002 = new Set();
let activeExhibitKey002 = "ex1";
let case002LabInitialized = false;

const c2ExhibitBtns = document.querySelectorAll(".c2-exhibit-btn");
const c2InspectedCount = document.getElementById("c2InspectedCount");
const c2ExhibitCode = document.getElementById("c2ExhibitCode");
const c2ExhibitTitle = document.getElementById("c2ExhibitTitle");
const c2ExhibitBadge = document.getElementById("c2ExhibitBadge");
const c2ExhibitSummary = document.getElementById("c2ExhibitSummary");
const c2ExhibitDetailViewer = document.getElementById("c2ExhibitDetailViewer");

const c2EvaluatedCount = document.getElementById("c2EvaluatedCount");
const c2MatrixContainer = document.getElementById("c2MatrixContainer");
const c2SubmitMatrixBtn = document.getElementById("c2SubmitMatrixBtn");
const c2MatrixFeedback = document.getElementById("c2MatrixFeedback");

const c2CheckExhibits = document.getElementById("c2CheckExhibits");
const c2CheckClaims = document.getElementById("c2CheckClaims");
const c2LabStatus = document.getElementById("c2LabStatus");
const finishLab002 = document.getElementById("finishLab002");

function updateCase002LabProgress() {
    if (c2InspectedCount) c2InspectedCount.textContent = `Exhibits inspected: ${inspectedExhibits002.size} / 5`;
    if (c2EvaluatedCount) c2EvaluatedCount.textContent = `Claims evaluated: ${evaluatedClaims002.size} / 4`;

    if (inspectedExhibits002.size === 5) {
        c2CheckExhibits.textContent = "✓ 5 Exhibits inspected with detail views";
        c2CheckExhibits.classList.add("done");
    }
    if (evaluatedClaims002.size === 4) {
        c2CheckClaims.textContent = "✓ 4 Video claims matched & classified";
        c2CheckClaims.classList.add("done");
    }

    if (inspectedExhibits002.size === 5 && evaluatedClaims002.size === 4) {
        c2LabStatus.textContent = "Case 002 Evidence Laboratory complete. Provenance and corroboration established.";
        finishLab002.hidden = false;
        finishLab002.disabled = false;
    }
}

function renderCase002ExhibitDetail(key) {
    const item = case002ExhibitsDetail[key];
    if (!item) return;

    activeExhibitKey002 = key;

    c2ExhibitBtns.forEach(btn => {
        btn.classList.toggle("is-active", btn.dataset.c2Ex === key);
    });

    if (!inspectedExhibits002.has(key)) {
        inspectedExhibits002.add(key);
        const stateEl = document.getElementById(`c2ExState-${key}`);
        if (stateEl) stateEl.textContent = "Inspected ✓";
    }

    c2ExhibitCode.textContent = item.code;
    c2ExhibitTitle.textContent = item.title;
    c2ExhibitBadge.textContent = item.typeBadge;
    c2ExhibitSummary.textContent = item.summary;
    c2ExhibitDetailViewer.innerHTML = item.detailHtml;

    updateCase002LabProgress();
}

function renderCase002Matrix() {
    if (!c2MatrixContainer) return;
    c2MatrixContainer.innerHTML = "";

    case002ClaimEvaluations.forEach(item => {
        const card = document.createElement("article");
        card.className = "c2-claim-row card-3d";
        card.id = `matrix-card-${item.id}`;

        let evidenceOptionsHtml = "";
        item.evidenceOptions.forEach(opt => {
            evidenceOptionsHtml += `<option value="${opt.value}">${opt.text}</option>`;
        });

        let statusOptionsHtml = "";
        item.statusOptions.forEach(opt => {
            statusOptionsHtml += `<option value="${opt.value}">${opt.text}</option>`;
        });

        card.innerHTML = `
            <div class="c2-claim-head">
                <span class="case-code">${item.code}</span>
                <span class="artifact-badge pending" id="badge-${item.id}">Pending Audit</span>
            </div>
            <p class="c2-claim-quote">${item.claimText}</p>
            <div class="c2-claim-fields">
                <div>
                    <label class="field-label" for="ev-${item.id}">Match Strongest Available Evidence:</label>
                    <select id="ev-${item.id}" class="forensic-select">${evidenceOptionsHtml}</select>
                </div>
                <div>
                    <label class="field-label" for="st-${item.id}">Classify Factual Status:</label>
                    <select id="st-${item.id}" class="forensic-select">${statusOptionsHtml}</select>
                </div>
            </div>
        `;

        c2MatrixContainer.appendChild(card);
    });
}

function initCase002Lab() {
    if (!case002LabInitialized) {
        c2ExhibitBtns.forEach(btn => {
            btn.addEventListener("click", () => {
                renderCase002ExhibitDetail(btn.dataset.c2Ex);
            });
        });

        renderCase002Matrix();

        c2SubmitMatrixBtn.addEventListener("click", () => {
            let allCorrect = true;
            let tempEvaluated = new Set();

            case002ClaimEvaluations.forEach(item => {
                const evSelect = document.getElementById(`ev-${item.id}`);
                const stSelect = document.getElementById(`st-${item.id}`);
                const badge = document.getElementById(`badge-${item.id}`);
                const card = document.getElementById(`matrix-card-${item.id}`);

                if (!evSelect || !stSelect) return;

                if (evSelect.value === item.correctEvidence && stSelect.value === item.correctStatus) {
                    tempEvaluated.add(item.id);
                    if (badge) {
                        badge.textContent = "Verified ✓";
                        badge.className = "artifact-badge verified";
                    }
                    if (card) card.classList.add("is-verified");
                } else {
                    allCorrect = false;
                    case002Telemetry.labMistakes += 1;
                    if (badge) {
                        badge.textContent = "Needs Review";
                        badge.className = "artifact-badge pending";
                    }
                    if (card) card.classList.remove("is-verified");
                }
            });

            evaluatedClaims002 = tempEvaluated;
            updateCase002LabProgress();

            if (allCorrect && evaluatedClaims002.size === 4) {
                c2MatrixFeedback.textContent = "Excellent verification! All video claims accurately matched and classified against corroborating records.";
                c2MatrixFeedback.className = "status true-feedback";
            } else {
                c2MatrixFeedback.textContent = "Some claim matches or classifications are incorrect. Cross-check Exhibit 04 (Municipal Bulletin) and re-verify.";
                c2MatrixFeedback.className = "status false-feedback";
            }
        });

        finishLab002.addEventListener("click", () => {
            route002Items[2].className = "done";
            route002Items[3].className = "current";
            lab002.hidden = true;
            witnessRoom002Screen.hidden = false;
            window.scrollTo(0, 0);
            initCase002WitnessRoom();
        });

        case002LabInitialized = true;
    }

    renderCase002ExhibitDetail(activeExhibitKey002);
    updateCase002LabProgress();
}

/* ---------- Case 002: Stage 2 - Witness Room ---------- */
const witnessRoom002Screen = document.getElementById("witnessRoom002");

const case002Witnesses = {
    marcus: {
        idTag: "SUBJECT ID: C2-W01 // MARCUS THORN",
        role: "On-Duty Platform Security Officer, Gate 4",
        knowledgeLevel: "Direct Eyewitness",
        context: "Stationed directly at North Rail Gate 4 during the 7:15 pm automated shutter closure.",
        questions: [
            {
                q: "What did you personally see happen at Gate 4 at 7:15 pm?",
                answer: "\"I was standing right by the turnstiles when the alarm chimed and the automated shutters came down. At 7:15 pm sharp, localized breaker trip B7 cut power to the east lights. I saw black smoke rising over the perimeter fence from Substation B7.\"",
                knows: "Personally saw Gate 4 shutters drop and smoke at Substation B7.",
                heard: "Heard commuters shouting about a blackout order.",
                unconfirmed: "Cannot confirm if any manual blackout order was issued."
            },
            {
                q: "Did you see anyone named Kiran Vance or Badge #4491 on platform duty?",
                answer: "\"No. I know all our shift dispatchers by face. No active dispatcher on shift goes by Kiran Vance, and Badge #4491 hasn't been worn on platform grounds in years since H. Vance retired.\"",
                knows: "Personally knows active platform dispatchers; Vance was not present.",
                heard: "Heard someone recorded platform footage on a mobile phone near Turnstile 2.",
                unconfirmed: "Cannot confirm who originally recorded or uploaded the raw footage."
            },
            {
                q: "Did management order a manual power shutdown across the rail yard?",
                answer: "\"I can't confirm management intent, but the shutter drops and fence alarms triggered automatically when the circuit tripped. It wasn't a manual grid cut as far as platform operations could tell.\"",
                knows: "Personally saw automated shutter drop triggered by breaker trip.",
                heard: "Heard social media reports claiming management cut the power on purpose.",
                unconfirmed: "Cannot confirm high-level management emails or internal motives."
            }
        ],
        correctClassification: "direct_eyewitness",
        correctFact: "gate_smoke_direct"
    },
    elena: {
        idTag: "SUBJECT ID: C2-W02 // ELENA ROSTOVA",
        role: "Commuter & Online Content Reviewer",
        knowledgeLevel: "Viral Video Viewer (Secondary)",
        context: "Encountered the viral video on feed aggregator @AetherWatch_Live at 8:05 pm.",
        questions: [
            {
                q: "Were you at North Rail Gate 4 when the 7:15 pm incident occurred?",
                answer: "\"No, I was miles away at home. I only saw the 38-second video clip on my feed around 8:05 pm when it blew up on social media with thousands of shares.\"",
                knows: "Saw the viral video clip on @AetherWatch_Live at 8:05 pm.",
                heard: "Heard online commentators say the clip was 100% authentic proof of a blackout.",
                unconfirmed: "Cannot confirm anything about what actually happened on the ground at 7:15 pm."
            },
            {
                q: "What made the viral video clip seem so convincing to you?",
                answer: "\"The speaker looked completely natural, blinked normally, spoke with genuine emotion, and mentioned exact details like Gate 4 and Substation B7. Everyone in the comments said that proved it was real.\"",
                knows: "Observed natural facial movement and accurate location references in the clip.",
                heard: "Heard claims that accurate local details prove speaker identity.",
                unconfirmed: "Cannot confirm whether the facial video was synthetically generated."
            },
            {
                q: "Can you confirm if Badge #4491 or the intentional blackout claim is true?",
                answer: "\"I assumed it was true because of how detailed the video was, but I have no way to verify dispatcher credentials or grid sensor logs myself. I just shared what was on my feed.\"",
                knows: "Knows what allegations were made in the viral video transcript.",
                heard: "Heard second-hand rumors repeating the intentional blackout narrative.",
                unconfirmed: "Cannot confirm dispatcher identity or grid command records."
            }
        ],
        correctClassification: "secondary_viewer",
        correctFact: "viral_secondary_only"
    }
};

let askedQuestionsC2 = { marcus: new Set(), elena: new Set() };
let lastAskedIndexC2 = { marcus: null, elena: null };
let discoveredFactsC2 = new Set();
let evaluatedWitnessesC2 = new Set();
let activeWitnessC2Key = "marcus";
let case002WitnessRoomInitialized = false;

const c2wTabs = document.querySelectorAll(".c2w-tab");
const c2wDiscoveredCount = document.getElementById("c2wDiscoveredCount");
const c2wAvatar = document.getElementById("c2wAvatar");
const c2wSubjectId = document.getElementById("c2wSubjectId");
const c2wSubjectRole = document.getElementById("c2wSubjectRole");
const c2wKnowledgeTag = document.getElementById("c2wKnowledgeTag");
const c2wSubjectContext = document.getElementById("c2wSubjectContext");
const c2wQProgress = document.getElementById("c2wQProgress");
const c2wQuestionButtons = document.getElementById("c2wQuestionButtons");
const c2wStatementLog = document.getElementById("c2wStatementLog");
const c2wKnowsText = document.getElementById("c2wKnowsText");
const c2wHeardText = document.getElementById("c2wHeardText");
const c2wUnconfirmedText = document.getElementById("c2wUnconfirmedText");
const c2wClassifySelect = document.getElementById("c2wClassifySelect");
const c2wFactSelect = document.getElementById("c2wFactSelect");
const c2wSubmitEvalBtn = document.getElementById("c2wSubmitEvalBtn");
const c2wEvalFeedback = document.getElementById("c2wEvalFeedback");
const c2wDiscoveredList = document.getElementById("c2wDiscoveredList");
const c2wCheckInterview = document.getElementById("c2wCheckInterview");
const c2wCheckFacts = document.getElementById("c2wCheckFacts");
const c2wStatus = document.getElementById("c2wStatus");
const finishWitness002 = document.getElementById("finishWitness002");

function updateCase002WitnessProgress() {
    const totalDiscovered = discoveredFactsC2.size;
    if (c2wDiscoveredCount) c2wDiscoveredCount.textContent = `Discovered useful facts: ${totalDiscovered} / 4`;

    const totalAsked = askedQuestionsC2.marcus.size + askedQuestionsC2.elena.size;
    if (totalAsked >= 6 && c2wCheckInterview) {
        c2wCheckInterview.textContent = "✓ 2 Witness interviews complete (6/6 questions)";
        c2wCheckInterview.classList.add("done");
    }

    if (totalDiscovered >= 4 && evaluatedWitnessesC2.size === 2 && c2wCheckFacts) {
        c2wCheckFacts.textContent = "✓ 4 Key facts discovered & classified";
        c2wCheckFacts.classList.add("done");
    }

    if (totalAsked >= 6 && totalDiscovered >= 4 && evaluatedWitnessesC2.size === 2) {
        c2wStatus.textContent = "Case 002 Witness Room complete! AI Analysis Centre unlocked.";
        if (finishWitness002) {
            finishWitness002.hidden = false;
            finishWitness002.disabled = false;
        }
    }
}

function renderCase002WitnessConsole(key) {
    const profile = case002Witnesses[key];
    if (!profile) return;

    activeWitnessC2Key = key;

    c2wTabs.forEach(tab => {
        const isCurrent = tab.dataset.c2witness === key;
        tab.classList.toggle("is-active", isCurrent);
        tab.setAttribute("aria-selected", String(isCurrent));
    });

    if (c2wAvatar) c2wAvatar.classList.toggle("alt-subject", key === "elena");
    if (c2wSubjectId) c2wSubjectId.textContent = profile.idTag;
    if (c2wSubjectRole) c2wSubjectRole.textContent = profile.role;
    if (c2wKnowledgeTag) c2wKnowledgeTag.textContent = profile.knowledgeLevel;
    if (c2wSubjectContext) c2wSubjectContext.textContent = profile.context;

    const askedSet = askedQuestionsC2[key];
    if (c2wQProgress) c2wQProgress.textContent = `${askedSet.size} / ${profile.questions.length} asked`;

    if (c2wQuestionButtons) {
        c2wQuestionButtons.innerHTML = "";
        profile.questions.forEach((item, idx) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "q-btn" + (askedSet.has(idx) ? " is-asked" : "");
            btn.textContent = `Q${idx + 1}: ${item.q}`;
            btn.addEventListener("click", () => {
                if (!askedSet.has(idx)) {
                    askedSet.add(idx);
                }
                lastAskedIndexC2[key] = idx;

                // Log discovered fact
                const factKey = `${key}_q${idx}`;
                if (!discoveredFactsC2.has(factKey)) {
                    discoveredFactsC2.add(factKey);
                    const li = document.createElement("li");
                    li.innerHTML = `<strong>Fact [${key === "marcus" ? "M. Thorn" : "E. Rostova"} Q${idx + 1}]:</strong> ${item.knows}`;
                    if (c2wDiscoveredList) c2wDiscoveredList.appendChild(li);
                }

                renderCase002WitnessConsole(key);
                updateCase002WitnessProgress();
            });
            c2wQuestionButtons.appendChild(btn);
        });
    }

    const lastIdx = lastAskedIndexC2[key];
    if (lastIdx !== null && profile.questions[lastIdx]) {
        const item = profile.questions[lastIdx];
        if (c2wStatementLog) {
            c2wStatementLog.innerHTML = `
                <span class="q-asked-tag">RECORDED TESTIMONY // Q${lastIdx + 1}</span>
                <blockquote>${item.answer}</blockquote>
            `;
        }
        if (c2wKnowsText) c2wKnowsText.textContent = item.knows;
        if (c2wHeardText) c2wHeardText.textContent = item.heard;
        if (c2wUnconfirmedText) c2wUnconfirmedText.textContent = item.unconfirmed;
    } else {
        if (c2wStatementLog) {
            c2wStatementLog.innerHTML = `<p class="clue-readout-label">Select a question above to record the witness's response.</p>`;
        }
        if (c2wKnowsText) c2wKnowsText.textContent = "Ask a question to record what witness personally saw.";
        if (c2wHeardText) c2wHeardText.textContent = "Ask a question to record what witness heard second-hand.";
        if (c2wUnconfirmedText) c2wUnconfirmedText.textContent = "Ask a question to record what witness cannot confirm.";
    }

    const allAsked = askedSet.size === profile.questions.length;
    if (c2wClassifySelect) c2wClassifySelect.disabled = !allAsked;
    if (c2wFactSelect) c2wFactSelect.disabled = !allAsked;
    if (c2wSubmitEvalBtn) c2wSubmitEvalBtn.disabled = !allAsked;
}

function initCase002WitnessRoom() {
    if (!case002WitnessRoomInitialized) {
        c2wTabs.forEach(tab => {
            tab.addEventListener("click", () => {
                renderCase002WitnessConsole(tab.dataset.c2witness);
            });
        });

        if (c2wSubmitEvalBtn) {
            c2wSubmitEvalBtn.addEventListener("click", () => {
                const profile = case002Witnesses[activeWitnessC2Key];
                if (!profile) return;

                const chosenClass = c2wClassifySelect.value;
                const chosenFact = c2wFactSelect.value;

                if (!chosenClass || !chosenFact) {
                    c2wEvalFeedback.textContent = "Select both a knowledge classification and key evidence takeaway.";
                    c2wEvalFeedback.className = "status false-feedback";
                    return;
                }

                if (chosenClass === profile.correctClassification && chosenFact === profile.correctFact) {
                    evaluatedWitnessesC2.add(activeWitnessC2Key);
                    const badge = document.getElementById(`c2wBadge-${activeWitnessC2Key}`);
                    if (badge) {
                        badge.textContent = "Evaluated ✓";
                        badge.className = "artifact-badge verified";
                    }

                    c2wEvalFeedback.textContent = "Correct assessment! Witness knowledge level and factual boundary accurately recorded.";
                    c2wEvalFeedback.className = "status true-feedback";
                    updateCase002WitnessProgress();
                } else {
                    case002Telemetry.witnessMistakes += 1;
                    c2wEvalFeedback.textContent = "Evaluation mismatch. Compare the witness's personal knowledge against second-hand rumors.";
                    c2wEvalFeedback.className = "status false-feedback";
                }
            });
        }

        if (finishWitness002) {
            finishWitness002.addEventListener("click", () => {
                route002Items[3].className = "done";
                route002Items[4].className = "current";
                witnessRoom002Screen.hidden = true;
                if (aiCentre002Screen) aiCentre002Screen.hidden = false;
                window.scrollTo(0, 0);
                initCase002AiCentre();
            });
        }

        case002WitnessRoomInitialized = true;
    }

    renderCase002WitnessConsole(activeWitnessC2Key);
    updateCase002WitnessProgress();
}

/* ---------- Case 002: Stage 3 - AI Analysis Centre & Stage 4 - Verdict Room ---------- */
const aiCentre002Screen = document.getElementById("aiCentre002");
const verdictRoom002Screen = document.getElementById("verdictRoom002");

const case002AiStatements = [
    {
        id: "c2_ai_stmt1",
        code: "STATEMENT 01 // PHYSICAL EVENT SUMMARY",
        shortTitle: "Gate 4 closed at 7:15 pm & smoke came from Substation B7",
        statement: "\"According to the logged records, North Rail Gate 4's automated shutters engaged at 7:15 pm and smoke came from Substation B7 along the east perimeter fence.\"",
        confidenceLabel: "AI CONFIDENCE: 94% (HIGH)",
        caveatNote: "Assistant note: Confidence score reflects internal alignment across submitted files, not independent authority. Verify against primary logs.",
        correctLabel: "supported",
        evidenceOptions: [
            { value: "", text: "-- Select Case 002 evidence justifying your decision --" },
            { value: "ex4_and_thorn", text: "Exhibit 04 (Transit & Substation B7 Sensor Logs) & Officer Marcus Thorn's on-site testimony." },
            { value: "ex1_blink", text: "Exhibit 01: Natural ocular blinking and smooth lip-sync in the viral video." },
            { value: "rostopa_view", text: "Witness Elena Rostova: Saw the viral clip reposted at 8:05 pm." }
        ],
        correctEvidence: "ex4_and_thorn"
    },
    {
        id: "c2_ai_stmt2",
        code: "STATEMENT 02 // DISPATCHER IDENTITY & BLACKOUT",
        shortTitle: "Speaker is dispatcher Kiran Vance (#4491) & blackout was intentional",
        statement: "\"The speaker is verified as active senior night dispatcher Kiran Vance (Badge #4491), and rail management ordered a manual blackout across the yard.\"",
        confidenceLabel: "AI CONFIDENCE: 88% (HIGH — OVERSTATED)",
        caveatNote: "Warning: The AI states this claim with high confidence even though primary personnel and grid logs directly refute it.",
        correctLabel: "contradicted",
        evidenceOptions: [
            { value: "", text: "-- Select Case 002 evidence justifying your decision --" },
            { value: "ex4_dir_grid", text: "Exhibit 04 (Personnel Directory & Grid Command Log) & Officer Thorn: Badge #4491 is retired (H. Vance), 'Kiran Vance' is unlisted, and the breaker trip was automatic." },
            { value: "ex2_uploader", text: "Exhibit 02: @AetherWatch_Live uploaded the MP4 via a desktop web browser at 7:42 pm." },
            { value: "ex3_transcript", text: "Exhibit 03: The spoken transcript itself repeats Badge #4491 and the blackout claim." }
        ],
        correctEvidence: "ex4_dir_grid"
    },
    {
        id: "c2_ai_stmt3",
        code: "STATEMENT 03 // PLAUSIBLE VIDEO INTERPRETATION A",
        shortTitle: "Authentic bystander recording based on blinking & local details",
        statement: "\"Plausible Video Interpretation: Because the speaker displays natural ocular blinking, realistic platform audio, and accurate knowledge of Gate 4 and Substation B7, the video is an authentic recording of a real bystander who fabricated a dispatcher title.\"",
        confidenceLabel: "AI CONFIDENCE: 82% (HIGH — CONFIDENCE ≠ PROOF)",
        caveatNote: "Critical Audit Check: Plausible hypothesis, but can Case 002 evidence actually prove the video is an authentic recording?",
        correctLabel: "unverified",
        evidenceOptions: [
            { value: "", text: "-- Select Case 002 evidence justifying your decision --" },
            { value: "ex1_ex2_ex5_realism", text: "Exhibits 01, 02 & 05 + Elena Rostova: Natural blinking, realistic audio, and citing public facts cannot prove authenticity, and stripped EXIF/device tags leave original capture unverified." },
            { value: "ex4_proves_real", text: "Exhibit 04: The Municipal Bulletin confirms who filmed the viral video." },
            { value: "thorn_filmed", text: "Witness Marcus Thorn: Personally watched Kiran Vance record the video at Turnstile 2." }
        ],
        correctEvidence: "ex1_ex2_ex5_realism"
    },
    {
        id: "c2_ai_stmt4",
        code: "STATEMENT 04 // PLAUSIBLE VIDEO INTERPRETATION B",
        shortTitle: "Synthetically generated video based on stripped EXIF & new account",
        statement: "\"Plausible Video Interpretation: Because @AetherWatch_Live was created 11 days ago and uploaded a browser re-encoded MP4 with stripped EXIF tags 27 minutes after the trip, the clip was generated using AI face-synthesis tools.\"",
        confidenceLabel: "AI CONFIDENCE: 79% (MODERATE-HIGH — CONFIDENCE ≠ PROOF)",
        caveatNote: "Critical Audit Check: Plausible hypothesis, but does stripped metadata or aggregator re-encoding prove synthetic generation?",
        correctLabel: "unverified",
        evidenceOptions: [
            { value: "", text: "-- Select Case 002 evidence justifying your decision --" },
            { value: "ex2_ex5_metadata", text: "Exhibits 02 & 05: Stripped EXIF tags and browser re-encoding show aggregator handling, not proof of AI synthesis, and Bureau standards forbid guessing AI generation without chain-of-custody proof." },
            { value: "ex4_ai_log", text: "Exhibit 04: Grid Command logs detected AI face-synthesis software on Substation B7." },
            { value: "ex1_resolution", text: "Exhibit 01: 720×1280 vertical resolution proves the clip was generated by AI." }
        ],
        correctEvidence: "ex2_ex5_metadata"
    }
];

let c2AiSummaryReviewed = false;
let activeC2AiStatementId = null;
let auditedC2AiIds = new Set();
let savedC2AiAudits = {};
let c2AiAuditMistakes = 0;
let case002AiInitialized = false;

const c2AiSummaryBadge = document.getElementById("c2AiSummaryBadge");
const c2AcknowledgeSummaryBtn = document.getElementById("c2AcknowledgeSummaryBtn");
const c2AiAuditedCount = document.getElementById("c2AiAuditedCount");
const c2AiStatementList = document.getElementById("c2AiStatementList");
const c2AiResponseBox = document.getElementById("c2AiResponseBox");
const c2AiAuditInstruction = document.getElementById("c2AiAuditInstruction");
const c2AiLabelSelect = document.getElementById("c2AiLabelSelect");
const c2AiEvidenceSelect = document.getElementById("c2AiEvidenceSelect");
const c2SubmitAiAuditBtn = document.getElementById("c2SubmitAiAuditBtn");
const c2AiAuditFeedback = document.getElementById("c2AiAuditFeedback");

const c2AiCheckSummary = document.getElementById("c2AiCheckSummary");
const c2AiCheckAudited = document.getElementById("c2AiCheckAudited");
const c2AiCheckCaveat = document.getElementById("c2AiCheckCaveat");
const c2AiCentreStatus = document.getElementById("c2AiCentreStatus");
const finishAiCentre002 = document.getElementById("finishAiCentre002");

const c2ReturnToCasesBtn = document.getElementById("c2ReturnToCasesBtn");
const c2RestartCaseBtn = document.getElementById("c2RestartCaseBtn");

function updateCase002AiProgress() {
    if (c2AiAuditedCount) {
        c2AiAuditedCount.textContent = `Statements audited: ${auditedC2AiIds.size} / ${case002AiStatements.length}`;
    }

    if (c2AiSummaryReviewed && c2AiCheckSummary) {
        c2AiCheckSummary.textContent = "✓ AI evidence summary reviewed";
        c2AiCheckSummary.classList.add("done");
    }

    if (auditedC2AiIds.size === case002AiStatements.length && c2AiCheckAudited) {
        c2AiCheckAudited.textContent = "✓ 4 AI statements labeled & justified";
        c2AiCheckAudited.classList.add("done");
    }

    const unverifiedAudited = auditedC2AiIds.has("c2_ai_stmt3") && auditedC2AiIds.has("c2_ai_stmt4");
    if (unverifiedAudited && c2AiCheckCaveat) {
        c2AiCheckCaveat.textContent = "✓ Unverified video interpretations separated from proof";
        c2AiCheckCaveat.classList.add("done");
    }

    if (c2AiSummaryReviewed && auditedC2AiIds.size === case002AiStatements.length) {
        if (c2AiCentreStatus) {
            c2AiCentreStatus.textContent = "Case 002 AI Analysis Centre complete! Verdict Room unlocked.";
            c2AiCentreStatus.className = "status true-feedback";
        }
        if (finishAiCentre002) {
            finishAiCentre002.hidden = false;
            finishAiCentre002.disabled = false;
        }
    }
}

function renderCase002AiStatements() {
    if (!c2AiStatementList) return;
    c2AiStatementList.innerHTML = "";

    case002AiStatements.forEach(item => {
        const btn = document.createElement("button");
        btn.type = "button";
        const isSelected = item.id === activeC2AiStatementId;
        const isAudited = auditedC2AiIds.has(item.id);
        btn.className = "ai-prompt-btn card-3d" + (isSelected ? " is-selected" : "") + (isAudited ? " is-audited" : "");

        const statusLabel = isAudited
            ? `Labeled: ${item.correctLabel.toUpperCase()} ✓`
            : "Inspect & Label";

        btn.innerHTML = `
            <div class="ai-prompt-meta">
                <span class="case-code">${item.code}</span>
                <span class="artifact-badge ${isAudited ? "verified" : "pending"}">${statusLabel}</span>
            </div>
            <span class="ai-prompt-text">${item.shortTitle}</span>
        `;

        btn.addEventListener("click", () => {
            activeC2AiStatementId = item.id;
            renderCase002AiStatements();
            renderCase002AiInspector(item.id);
        });

        c2AiStatementList.appendChild(btn);
    });
}

function renderCase002AiInspector(statementId) {
    const item = case002AiStatements.find(s => s.id === statementId);
    if (!item) {
        if (c2AiResponseBox) {
            c2AiResponseBox.innerHTML = `<p class="clue-readout-label">Select an AI statement on the left to inspect its claim, confidence score, and audit controls.</p>`;
        }
        if (c2AiLabelSelect) c2AiLabelSelect.disabled = true;
        if (c2AiEvidenceSelect) c2AiEvidenceSelect.disabled = true;
        if (c2SubmitAiAuditBtn) c2SubmitAiAuditBtn.disabled = true;
        return;
    }

    if (c2AiResponseBox) {
        c2AiResponseBox.innerHTML = `
            <div class="ai-bubble-header">
                <span>BUREAU AI ASSISTANT // STATEMENT ANALYSIS</span>
                <span class="ai-confidence-tag">${item.confidenceLabel}</span>
            </div>
            <blockquote>${item.statement}</blockquote>
            <p class="c2-confidence-caveat"><strong>Assistant Advisory:</strong> ${item.caveatNote}</p>
        `;
    }

    if (c2AiEvidenceSelect) {
        c2AiEvidenceSelect.innerHTML = "";
        item.evidenceOptions.forEach(opt => {
            const option = document.createElement("option");
            option.value = opt.value;
            option.textContent = opt.text;
            c2AiEvidenceSelect.appendChild(option);
        });
    }

    if (c2AiLabelSelect) c2AiLabelSelect.disabled = false;
    if (c2AiEvidenceSelect) c2AiEvidenceSelect.disabled = false;
    if (c2SubmitAiAuditBtn) c2SubmitAiAuditBtn.disabled = false;

    if (auditedC2AiIds.has(statementId) && savedC2AiAudits[statementId]) {
        if (c2AiLabelSelect) c2AiLabelSelect.value = savedC2AiAudits[statementId].label;
        if (c2AiEvidenceSelect) c2AiEvidenceSelect.value = savedC2AiAudits[statementId].evidence;
        if (c2AiAuditInstruction) c2AiAuditInstruction.textContent = "Classification and justifying evidence verified for this AI statement.";
        if (c2AiAuditFeedback) {
            c2AiAuditFeedback.textContent = "Audit verified and logged to Case 002.";
            c2AiAuditFeedback.className = "status true-feedback";
        }
    } else {
        if (c2AiLabelSelect) c2AiLabelSelect.value = "";
        if (c2AiAuditInstruction) {
            c2AiAuditInstruction.textContent = "The AI is an assistant, not an authority—its confidence is not proof. Label the statement and select the justifying evidence.";
        }
        if (c2AiAuditFeedback) {
            c2AiAuditFeedback.textContent = "";
            c2AiAuditFeedback.className = "status";
        }
    }
}

const completion002Screen = document.getElementById("completion002");

const case002Telemetry = {
    labMistakes: 0,
    witnessMistakes: 0,
    verdictMistakes: 0,
    reasonAttempts: 0,
    completed: false
};

const case002VerdictClaims = {
    main: {
        id: "c2_v_main",
        code: "MAIN CLAIM // PRIMARY CASE QUESTION",
        claimText: "\"The viral video showing 'Kiran Vance' is an authentic recording filmed at North Rail Gate 4.\"",
        correctLabel: "unverified",
        evidenceKeywords: [
            "exhibit 01", "exhibit 02", "exhibit 05", "exhibit 1", "exhibit 2", "exhibit 5",
            "ex1", "ex2", "ex5", "exif", "metadata", "re-encoded", "realism", "blinking",
            "lip-sync", "aetherwatch", "chain-of-custody", "chain of custody", "rostova", "thorn",
            "prove", "proof", "synthetic", "bystander", "stripped"
        ],
        placeholder: "e.g., Exhibit 01's visual realism and blinking cannot prove authenticity (Exhibit 05), and Exhibit 02's stripped EXIF tags from browser re-encoding leave origin unproven.",
        hintLabel: "Cite Exhibits 01, 02, or 05 (e.g., stripped EXIF metadata or why visual realism cannot prove authenticity)."
    },
    supporting: [
        {
            id: "c2_v_sup1",
            code: "SUPPORTING CLAIM 01 // PHYSICAL INCIDENT",
            claimText: "\"North Rail Gate 4 closed at 7:15 pm and smoke rose from Substation B7 along the east fence.\"",
            correctLabel: "supported",
            evidenceKeywords: [
                "exhibit 04", "exhibit 4", "ex4", "bulletin", "transit log", "sensor",
                "substation b7", "b7", "19:14", "7:15", "thorn", "marcus", "shutter", "arc", "smoke"
            ],
            placeholder: "e.g., Exhibit 04 (Transit & Substation B7 Sensor Logs) and Officer Marcus Thorn confirm the 7:15 pm shutter drop and 19:14:48 smoke alarm.",
            hintLabel: "Cite Exhibit 04 (Municipal Bulletin / Sensor logs) or Officer Marcus Thorn's eyewitness testimony."
        },
        {
            id: "c2_v_sup2",
            code: "SUPPORTING CLAIM 02 // DISPATCHER CREDENTIALS & BLACKOUT",
            claimText: "\"Senior night dispatcher Kiran Vance (Badge #4491) verified that rail management ordered a manual blackout.\"",
            correctLabel: "contradicted",
            evidenceKeywords: [
                "exhibit 04", "exhibit 4", "ex4", "directory", "retired", "h. vance", "inactive",
                "4491", "unlisted", "grid command", "automatic", "breaker", "thorn", "marcus", "shift"
            ],
            placeholder: "e.g., Exhibit 04's Personnel Directory shows Badge #4491 belongs to retired dispatcher H. Vance, Kiran Vance is unlisted, and Grid Command logged an automatic breaker trip.",
            hintLabel: "Cite Exhibit 04 (Personnel Directory / Grid Command Log) or Officer Thorn regarding Badge #4491 and the automatic trip."
        },
        {
            id: "c2_v_sup3",
            code: "SUPPORTING CLAIM 03 // REAL DETAILS USED TO IMPLY COVER-UP",
            claimText: "\"Because the viral clip cites real facts about Gate 4 and Substation B7 and looks realistic, the entire whistleblower video is genuine proof of a cover-up.\"",
            correctLabel: "misleading",
            evidenceKeywords: [
                "exhibit 04", "exhibit 05", "exhibit 01", "exhibit 4", "exhibit 5", "exhibit 1",
                "ex4", "ex5", "ex1", "public facts", "realism", "background", "false", "contradicted",
                "thorn", "rostova", "mix", "partial", "true", "bulletin", "4491", "automatic"
            ],
            placeholder: "e.g., Mixing confirmed public facts from Exhibit 04 (Gate 4 & Substation B7) with unverified video realism (Exhibit 05) and refuted blackout claims creates a misleading conclusion.",
            hintLabel: "Explain how true background facts (Exhibit 04) are combined with unverified/false claims (Exhibits 01, 04, 05)."
        },
        {
            id: "c2_v_sup4",
            code: "SUPPORTING CLAIM 04 // AI SYNTHESIS ASSUMPTION",
            claimText: "\"The viral clip was created with AI face-synthesis tools because @AetherWatch_Live is an 11-day-old account and EXIF tags were stripped.\"",
            correctLabel: "unverified",
            evidenceKeywords: [
                "exhibit 02", "exhibit 05", "exhibit 2", "exhibit 5", "ex2", "ex5",
                "exif", "re-encoded", "browser", "aggregator", "guess", "chain-of-custody",
                "chain of custody", "synthetic", "proof", "prove", "methodology", "advisory"
            ],
            placeholder: "e.g., Exhibits 02 & 05 note that stripped EXIF tags reflect browser re-encoding by an aggregator, not proof of AI synthesis, and Bureau rules forbid guessing AI generation.",
            hintLabel: "Cite Exhibits 02 & 05 (stripped EXIF/re-encoding does not prove AI generation without chain-of-custody)."
        }
    ]
};

let verdict002VerifiedIds = new Set();
let verdict002Submitted = false;

const c2MainClaimContainer = document.getElementById("c2MainClaimContainer");
const c2MainVerdictBadge = document.getElementById("c2MainVerdictBadge");
const c2SupportingClaimsContainer = document.getElementById("c2SupportingClaimsContainer");
const c2VerdictProgressCount = document.getElementById("c2VerdictProgressCount");
const c2SubmitVerdictBtn = document.getElementById("c2SubmitVerdictBtn");
const c2VerdictFeedback = document.getElementById("c2VerdictFeedback");
const c2vCheckMain = document.getElementById("c2vCheckMain");
const c2vCheckSupport = document.getElementById("c2vCheckSupport");
const c2vCheckRestraint = document.getElementById("c2vCheckRestraint");
const c2VerdictFooterStatus = document.getElementById("c2VerdictFooterStatus");
const c2OpenCompletionBtn = document.getElementById("c2OpenCompletionBtn");

const c2AirTotalScoreEl = document.getElementById("c2AirTotalScore");
const c2AirOverallImpactEl = document.getElementById("c2AirOverallImpact");
const c2ScoreAccountabilityEl = document.getElementById("c2ScoreAccountability");
const c2ScoreIntegrityEl = document.getElementById("c2ScoreIntegrity");
const c2ScoreResponsibilityEl = document.getElementById("c2ScoreResponsibility");
const c2NoteAccountabilityEl = document.getElementById("c2NoteAccountability");
const c2NoteIntegrityEl = document.getElementById("c2NoteIntegrity");
const c2NoteResponsibilityEl = document.getElementById("c2NoteResponsibility");
const c2VerdictSummaryListEl = document.getElementById("c2VerdictSummaryList");

function buildVerdictClaimCardHtml(item, isMain = false) {
    return `
        <article class="c2-claim-row card-3d" id="verdict-card-${item.id}">
            <div class="c2-claim-head">
                <span class="case-code">${item.code}</span>
                <span class="artifact-badge pending" id="vbadge-${item.id}">Pending Ruling</span>
            </div>
            <p class="c2-claim-quote">${item.claimText}</p>
            <div class="c2-claim-fields" style="grid-template-columns: 1fr;">
                <div>
                    <label class="field-label" for="vlabel-${item.id}">1. Classification Label:</label>
                    <select id="vlabel-${item.id}" class="forensic-select">
                        <option value="">-- Select classification label --</option>
                        <option value="supported">Supported — Directly backed by verified Case 002 evidence</option>
                        <option value="contradicted">Contradicted — Directly refuted by verified Case 002 evidence</option>
                        <option value="unverified">Unverified — Cannot be proven or disproven from available Case 002 evidence</option>
                        <option value="misleading">Misleading — Uses true details or realism to imply an unsupported/false conclusion</option>
                    </select>
                </div>
                <div>
                    <label class="field-label" for="vreason-${item.id}">2. Short Evidence-Based Reason (Required):</label>
                    <textarea id="vreason-${item.id}" class="forensic-textarea" rows="2" placeholder="${item.placeholder}"></textarea>
                    <p class="c2-verdict-hint">${item.hintLabel}</p>
                </div>
            </div>
            <p class="c2-verdict-item-feedback" id="vmsg-${item.id}" role="status"></p>
        </article>
    `;
}

function validateEvidenceReason(reasonText, keywords) {
    const cleaned = (reasonText || "").trim();
    if (cleaned.length < 18) {
        return {
            ok: false,
            msg: "Please write a concise evidence-based reason (at least 18 characters) referencing specific Case 002 records."
        };
    }
    const lower = cleaned.toLowerCase();
    const hasEvidenceAnchor = keywords.some(kw => lower.includes(kw));
    if (!hasEvidenceAnchor) {
        return {
            ok: false,
            msg: "Ground your reason in specific Case 002 evidence (such as Exhibit 01–05, Municipal Bulletin logs, Officer Thorn, or Elena Rostova)."
        };
    }
    return { ok: true, msg: "Classification and evidence-based rationale verified ✓" };
}

function updateCase002VerdictProgress() {
    const totalVerified = verdict002VerifiedIds.size;
    if (c2VerdictProgressCount) {
        c2VerdictProgressCount.textContent = `Decisions verified: ${totalVerified} / 5`;
    }

    const mainDone = verdict002VerifiedIds.has(case002VerdictClaims.main.id);
    if (mainDone) {
        if (c2MainVerdictBadge) {
            c2MainVerdictBadge.textContent = "Verified ✓";
            c2MainVerdictBadge.className = "artifact-badge verified";
        }
        if (c2vCheckMain) {
            c2vCheckMain.textContent = "✓ Main claim classified with evidence-based reason";
            c2vCheckMain.classList.add("done");
        }
    }

    const supportDoneCount = case002VerdictClaims.supporting.filter(c => verdict002VerifiedIds.has(c.id)).length;
    if (supportDoneCount === 4 && c2vCheckSupport) {
        c2vCheckSupport.textContent = "✓ 4 Supporting claims classified with evidence-based reasons";
        c2vCheckSupport.classList.add("done");
    }

    if (totalVerified === 5 && c2vCheckRestraint) {
        c2vCheckRestraint.textContent = "✓ Evidence boundaries respected without overclaiming";
        c2vCheckRestraint.classList.add("done");
    }
}

function computeCase002AirScores() {
    // Weights: Accountability 25, Integrity 35, Responsibility 40 (Total = 100)
    const intakeDiligence = Math.min(collectedEvidence002.size, 5) / 5; // 5 pts
    const labDiligence = Math.min(inspectedExhibits002.size, 5) / 5; // 5 pts
    const witnessDiligence = Math.min(askedQuestionsC2.marcus.size + askedQuestionsC2.elena.size, 6) / 6; // 5 pts
    const aiDiligence = c2AiSummaryReviewed ? 1 : 0; // 3 pts
    const verdictDiligence = Math.min(verdict002VerifiedIds.size, 5) / 5; // 7 pts

    const accountability = Math.round(
        intakeDiligence * 5 +
        labDiligence * 5 +
        witnessDiligence * 5 +
        aiDiligence * 3 +
        verdictDiligence * 7
    );

    const totalIntegrityMistakes =
        case002Telemetry.labMistakes +
        case002Telemetry.witnessMistakes +
        case002Telemetry.verdictMistakes;
    const integrity = Math.max(0, Math.min(35, 35 - totalIntegrityMistakes * 2));

    const totalResponsibilityMistakes =
        c2AiAuditMistakes +
        case002Telemetry.verdictMistakes +
        case002Telemetry.reasonAttempts;
    const responsibility = Math.max(0, Math.min(40, 40 - totalResponsibilityMistakes * 2));

    const total = accountability + integrity + responsibility;

    return {
        total,
        accountability,
        integrity,
        responsibility,
        totalIntegrityMistakes,
        totalResponsibilityMistakes
    };
}

function markCase002CompleteOnSelectionScreen() {
    case002Telemetry.completed = true;
    const case002Card = document.querySelector('.case-card[data-case="002"]');
    if (!case002Card) return;

    case002Card.classList.add("is-completed");
    const statusPill = case002Card.querySelector(".case-status");
    if (statusPill) {
        statusPill.textContent = "Completed ✓";
        statusPill.className = "case-status status-completed";
    }
    const metaValues = case002Card.querySelectorAll(".case-meta dd");
    if (metaValues && metaValues[1]) {
        metaValues[1].textContent = "Completed // AIR Scored";
    }
    const launchBtn = case002Card.querySelector('[data-launch-case="002"]');
    if (launchBtn) {
        launchBtn.textContent = "Replay Case 002 (Completed ✓)";
    }
}

function renderCase002CompletionScreen() {
    if (route002Items && route002Items[5]) {
        route002Items[5].className = "done";
    }
    markCase002CompleteOnSelectionScreen();

    const scores = computeCase002AirScores();

    if (c2AirTotalScoreEl) c2AirTotalScoreEl.textContent = scores.total;
    if (c2ScoreAccountabilityEl) c2ScoreAccountabilityEl.textContent = `${scores.accountability} / 25`;
    if (c2ScoreIntegrityEl) c2ScoreIntegrityEl.textContent = `${scores.integrity} / 35`;
    if (c2ScoreResponsibilityEl) c2ScoreResponsibilityEl.textContent = `${scores.responsibility} / 40`;

    const trophyWrap = document.getElementById("c2TrophyWrap");
    const trophySvg = document.getElementById("c2TrophySvg");
    if (trophyWrap && trophySvg) {
        let accent = "#facc15";
        let border = "rgba(250, 204, 21, 0.45)";
        if (scores.total < 75) {
            accent = "#d97706";
            border = "rgba(217, 119, 6, 0.45)";
        } else if (scores.total < 90) {
            accent = "#cbd5e1";
            border = "rgba(203, 213, 225, 0.45)";
        }
        trophyWrap.style.borderColor = border;
        trophySvg.querySelectorAll("[stroke]").forEach(el => el.setAttribute("stroke", accent));
        trophySvg.querySelectorAll("polygon").forEach(el => el.setAttribute("fill", accent));
    }

    if (c2AirOverallImpactEl) {
        c2AirOverallImpactEl.textContent =
            scores.total === 100
                ? "Full 100/100 AIR score: You verified all primary records, refused to treat AI confidence or visual realism as proof, and justified every ruling with Case 002 evidence."
                : `Your AIR score reflects thorough evidence gathering (${scores.accountability}/25), uncertainty discipline (${scores.integrity}/35), and evidence-bound communication (${scores.responsibility}/40) across Case 002.`;
    }

    if (c2NoteAccountabilityEl) {
        c2NoteAccountabilityEl.textContent =
            `Evidence Use (${scores.accountability}/25): Logged ${collectedEvidence002.size}/5 intake exhibits, inspected ${inspectedExhibits002.size}/5 forensic dossiers, asked ${askedQuestionsC2.marcus.size + askedQuestionsC2.elena.size}/6 witness questions, and cited specific records in all 5 verdict rationales.`;
    }

    if (c2NoteIntegrityEl) {
        c2NoteIntegrityEl.textContent =
            scores.totalIntegrityMistakes === 0
                ? `Uncertainty Handling (${scores.integrity}/35): Zero classification errors—you kept video authenticity and AI-generation hypotheses Unverified while confirming Gate 4/B7 logs and refuting Badge #4491.`
                : `Uncertainty Handling (${scores.integrity}/35): Accurately separated Supported, Contradicted, Unverified, and Misleading claims with ${scores.totalIntegrityMistakes} earlier misclassification${scores.totalIntegrityMistakes > 1 ? "s" : ""} deducted.`;
    }

    if (c2NoteResponsibilityEl) {
        c2NoteResponsibilityEl.textContent =
            scores.totalResponsibilityMistakes === 0
                ? `Responsible Communication (${scores.responsibility}/40): Rejected high-confidence AI overreach on the first attempt, flagged misleading partial-truth framing, and wrote clear evidence-based rationales without forcing unproven conclusions.`
                : `Responsible Communication (${scores.responsibility}/40): Audited all AI hypotheses and grounded every final verdict in cited Case 002 records (${scores.totalResponsibilityMistakes} audit/rationale revision${scores.totalResponsibilityMistakes > 1 ? "s" : ""} deducted).`;
    }

    if (c2VerdictSummaryListEl) {
        c2VerdictSummaryListEl.innerHTML = "";
        const allItems = [case002VerdictClaims.main, ...case002VerdictClaims.supporting];
        allItems.forEach(item => {
            const reasonEl = document.getElementById(`vreason-${item.id}`);
            const userReason = reasonEl ? reasonEl.value.trim() : "";
            const li = document.createElement("li");
            li.innerHTML = `
                <strong>${item.code} — LABELED: ${item.correctLabel.toUpperCase()}</strong>
                <span>${item.claimText}</span><br>
                <em style="color: #a8cce5; font-size: 14px;">Your Evidence Rationale: "${userReason}"</em>
            `;
            c2VerdictSummaryListEl.appendChild(li);
        });
    }
}

function renderCase002VerdictRoom() {
    applyAdminBypassPerks();
    if (c2MainClaimContainer && !c2MainClaimContainer.innerHTML.trim()) {
        c2MainClaimContainer.innerHTML = buildVerdictClaimCardHtml(case002VerdictClaims.main, true);
    }
    if (c2SupportingClaimsContainer && !c2SupportingClaimsContainer.innerHTML.trim()) {
        c2SupportingClaimsContainer.innerHTML = case002VerdictClaims.supporting
            .map(item => buildVerdictClaimCardHtml(item, false))
            .join("");
    }
    updateCase002VerdictProgress();
}

if (c2SubmitVerdictBtn) {
    c2SubmitVerdictBtn.addEventListener("click", () => {
        const allItems = [case002VerdictClaims.main, ...case002VerdictClaims.supporting];
        let allPassed = true;

        allItems.forEach(item => {
            const labelEl = document.getElementById(`vlabel-${item.id}`);
            const reasonEl = document.getElementById(`vreason-${item.id}`);
            const badgeEl = document.getElementById(`vbadge-${item.id}`);
            const msgEl = document.getElementById(`vmsg-${item.id}`);
            const cardEl = document.getElementById(`verdict-card-${item.id}`);

            if (!labelEl || !reasonEl) return;

            const chosenLabel = labelEl.value;
            const reasonCheck = validateEvidenceReason(reasonEl.value, item.evidenceKeywords);

            if (!chosenLabel) {
                allPassed = false;
                if (msgEl) {
                    msgEl.textContent = "Select a classification label (Supported, Contradicted, Unverified, or Misleading).";
                    msgEl.className = "c2-verdict-item-feedback is-err";
                }
                return;
            }

            if (chosenLabel !== item.correctLabel) {
                allPassed = false;
                if (!verdict002VerifiedIds.has(item.id)) {
                    case002Telemetry.verdictMistakes += 1;
                }
                if (badgeEl) {
                    badgeEl.textContent = "Needs Review";
                    badgeEl.className = "artifact-badge pending";
                }
                if (cardEl) cardEl.classList.remove("is-verified");
                if (msgEl) {
                    msgEl.textContent = "Label mismatch: Check whether the claim is directly confirmed, refuted, unprovable from available records, or mixing true details with false/unproven claims.";
                    msgEl.className = "c2-verdict-item-feedback is-err";
                }
                return;
            }

            if (!reasonCheck.ok) {
                allPassed = false;
                if (!verdict002VerifiedIds.has(item.id)) {
                    case002Telemetry.reasonAttempts += 1;
                }
                if (badgeEl) {
                    badgeEl.textContent = "Reason Needed";
                    badgeEl.className = "artifact-badge pending";
                }
                if (cardEl) cardEl.classList.remove("is-verified");
                if (msgEl) {
                    msgEl.textContent = reasonCheck.msg;
                    msgEl.className = "c2-verdict-item-feedback is-err";
                }
                return;
            }

            verdict002VerifiedIds.add(item.id);
            if (badgeEl) {
                badgeEl.textContent = `${item.correctLabel.toUpperCase()} ✓`;
                badgeEl.className = "artifact-badge verified";
            }
            if (cardEl) cardEl.classList.add("is-verified");
            if (msgEl) {
                msgEl.textContent = reasonCheck.msg;
                msgEl.className = "c2-verdict-item-feedback is-ok";
            }
        });

        updateCase002VerdictProgress();

        if (allPassed && verdict002VerifiedIds.size === 5) {
            verdict002Submitted = true;
            if (c2VerdictFeedback) {
                c2VerdictFeedback.textContent = "All Case 002 rulings and evidence rationales verified! Case Completion Screen unlocked.";
                c2VerdictFeedback.className = "status true-feedback";
            }
            if (c2VerdictFooterStatus) {
                c2VerdictFooterStatus.textContent = "Case 002 Verdict verified. Proceed to the Case Completion Screen to view your AIR score.";
            }
            if (c2OpenCompletionBtn) {
                c2OpenCompletionBtn.hidden = false;
                c2OpenCompletionBtn.disabled = false;
            }
            if (verdictRoom002Screen) verdictRoom002Screen.hidden = true;
            if (completion002Screen) completion002Screen.hidden = false;
            window.scrollTo(0, 0);
            renderCase002CompletionScreen();
        } else {
            if (c2VerdictFeedback) {
                c2VerdictFeedback.textContent = "Review the highlighted items above. Each decision needs the accurate label and a short evidence-based reason.";
                c2VerdictFeedback.className = "status false-feedback";
            }
        }
    });
}

if (c2OpenCompletionBtn) {
    c2OpenCompletionBtn.addEventListener("click", () => {
        if (verdictRoom002Screen) verdictRoom002Screen.hidden = true;
        if (completion002Screen) completion002Screen.hidden = false;
        window.scrollTo(0, 0);
        renderCase002CompletionScreen();
    });
}

function resetAllCase002State() {
    stopCase002VideoPreview();
    collectedEvidence002.clear();
    c2CollectButtons.forEach((btn, i) => {
        btn.disabled = false;
        btn.textContent = `Log Exhibit 0${i + 1}`;
    });
    if (evidenceCount002) evidenceCount002.textContent = "Case 002 exhibits logged: 0 / 5";
    if (newsStatus002) newsStatus002.textContent = "Review and log all five Case 002 exhibits to complete initial intake.";
    if (finishIntake002) finishIntake002.hidden = true;

    inspectedExhibits002.clear();
    evaluatedClaims002.clear();
    activeExhibitKey002 = "ex1";
    ["ex1", "ex2", "ex3", "ex4", "ex5"].forEach((key, idx) => {
        const stateEl = document.getElementById(`c2ExState-${key}`);
        if (stateEl) stateEl.textContent = idx === 0 ? "Inspected ✓" : "Click to inspect";
    });
    if (c2CheckExhibits) {
        c2CheckExhibits.textContent = "○ 5 Exhibits inspected with detail views";
        c2CheckExhibits.classList.remove("done");
    }
    if (c2CheckClaims) {
        c2CheckClaims.textContent = "○ 4 Video claims matched & classified";
        c2CheckClaims.classList.remove("done");
    }
    if (c2MatrixFeedback) {
        c2MatrixFeedback.textContent = "Complete all claim-to-evidence evaluations above.";
        c2MatrixFeedback.className = "status";
    }
    if (c2LabStatus) c2LabStatus.textContent = "Inspect all exhibits and verify all claim classifications to unlock Stage 2 (Witness Room).";
    if (finishLab002) finishLab002.hidden = true;
    renderCase002Matrix();

    askedQuestionsC2 = { marcus: new Set(), elena: new Set() };
    lastAskedIndexC2 = { marcus: null, elena: null };
    discoveredFactsC2.clear();
    evaluatedWitnessesC2.clear();
    activeWitnessC2Key = "marcus";
    ["marcus", "elena"].forEach(wKey => {
        const badge = document.getElementById(`c2wBadge-${wKey}`);
        if (badge) {
            badge.textContent = "Pending";
            badge.className = "artifact-badge pending";
        }
    });
    if (c2wDiscoveredList) c2wDiscoveredList.innerHTML = "";
    if (c2wEvalFeedback) {
        c2wEvalFeedback.textContent = "";
        c2wEvalFeedback.className = "status";
    }
    if (c2wCheckInterview) {
        c2wCheckInterview.textContent = "○ 2 Witness interviews complete (6/6 questions)";
        c2wCheckInterview.classList.remove("done");
    }
    if (c2wCheckFacts) {
        c2wCheckFacts.textContent = "○ 4 Key facts discovered & classified";
        c2wCheckFacts.classList.remove("done");
    }
    if (c2wStatus) c2wStatus.textContent = "Ask all questions and evaluate both witnesses to unlock the AI Analysis Centre.";
    if (finishWitness002) finishWitness002.hidden = true;

    c2AiSummaryReviewed = false;
    activeC2AiStatementId = null;
    auditedC2AiIds.clear();
    savedC2AiAudits = {};
    c2AiAuditMistakes = 0;
    if (c2AiSummaryBadge) {
        c2AiSummaryBadge.textContent = "Review Required";
        c2AiSummaryBadge.className = "artifact-badge pending";
    }
    if (c2AcknowledgeSummaryBtn) {
        c2AcknowledgeSummaryBtn.disabled = false;
        c2AcknowledgeSummaryBtn.textContent = "Acknowledge AI Summary & Proceed to Statement Audit";
    }
    if (c2AiCheckSummary) {
        c2AiCheckSummary.textContent = "○ AI evidence summary reviewed";
        c2AiCheckSummary.classList.remove("done");
    }
    if (c2AiCheckAudited) {
        c2AiCheckAudited.textContent = "○ 4 AI statements labeled & justified";
        c2AiCheckAudited.classList.remove("done");
    }
    if (c2AiCheckCaveat) {
        c2AiCheckCaveat.textContent = "○ Unverified video interpretations separated from proof";
        c2AiCheckCaveat.classList.remove("done");
    }
    if (c2AiCentreStatus) {
        c2AiCentreStatus.textContent = "Review the AI summary and audit all four AI statements to unlock the Case 002 Verdict Room.";
        c2AiCentreStatus.className = "status";
    }
    if (finishAiCentre002) finishAiCentre002.hidden = true;

    verdict002VerifiedIds.clear();
    verdict002Submitted = false;
    case002Telemetry.labMistakes = 0;
    case002Telemetry.witnessMistakes = 0;
    case002Telemetry.verdictMistakes = 0;
    case002Telemetry.reasonAttempts = 0;

    if (c2MainClaimContainer) c2MainClaimContainer.innerHTML = "";
    if (c2SupportingClaimsContainer) c2SupportingClaimsContainer.innerHTML = "";
    if (c2MainVerdictBadge) {
        c2MainVerdictBadge.textContent = "Pending Ruling";
        c2MainVerdictBadge.className = "artifact-badge pending";
    }
    if (c2vCheckMain) {
        c2vCheckMain.textContent = "○ Main claim classified with evidence-based reason";
        c2vCheckMain.classList.remove("done");
    }
    if (c2vCheckSupport) {
        c2vCheckSupport.textContent = "○ 4 Supporting claims classified with evidence-based reasons";
        c2vCheckSupport.classList.remove("done");
    }
    if (c2vCheckRestraint) {
        c2vCheckRestraint.textContent = "○ Evidence boundaries respected without overclaiming";
        c2vCheckRestraint.classList.remove("done");
    }
    if (c2VerdictFeedback) {
        c2VerdictFeedback.textContent = "Classify the main claim and all four supporting claims with short evidence-based reasons.";
        c2VerdictFeedback.className = "status";
    }
    if (c2VerdictFooterStatus) {
        c2VerdictFooterStatus.textContent = "Complete all five verdict decisions to unlock the Case 002 Completion Screen.";
    }
    if (c2OpenCompletionBtn) c2OpenCompletionBtn.hidden = true;

    route002Items.forEach((li, idx) => {
        li.className = idx === 0 ? "current" : "";
    });
}

function initCase002AiCentre() {
    if (!case002AiInitialized) {
        if (c2AcknowledgeSummaryBtn) {
            c2AcknowledgeSummaryBtn.addEventListener("click", () => {
                c2AiSummaryReviewed = true;
                if (c2AiSummaryBadge) {
                    c2AiSummaryBadge.textContent = "Reviewed ✓";
                    c2AiSummaryBadge.className = "artifact-badge verified";
                }
                c2AcknowledgeSummaryBtn.disabled = true;
                c2AcknowledgeSummaryBtn.textContent = "AI Summary Acknowledged ✓";
                if (!activeC2AiStatementId && case002AiStatements.length > 0) {
                    activeC2AiStatementId = case002AiStatements[0].id;
                    renderCase002AiStatements();
                    renderCase002AiInspector(activeC2AiStatementId);
                }
                updateCase002AiProgress();
            });
        }

        if (c2SubmitAiAuditBtn) {
            c2SubmitAiAuditBtn.addEventListener("click", () => {
                const item = case002AiStatements.find(s => s.id === activeC2AiStatementId);
                if (!item) return;

                const chosenLabel = c2AiLabelSelect.value;
                const chosenEvidence = c2AiEvidenceSelect.value;

                if (!chosenLabel || !chosenEvidence) {
                    c2AiAuditFeedback.textContent = "Select both a classification label (Supported, Contradicted, or Unverified) and the justifying Case 002 evidence.";
                    c2AiAuditFeedback.className = "status false-feedback";
                    return;
                }

                if (chosenLabel !== item.correctLabel || chosenEvidence !== item.correctEvidence) {
                    c2AiAuditMistakes += 1;
                    c2AiAuditFeedback.textContent = "Audit mismatch. Remember that AI confidence is not proof—check whether established Case 002 records directly confirm, refute, or leave the claim unverified.";
                    c2AiAuditFeedback.className = "status false-feedback";
                    return;
                }

                auditedC2AiIds.add(item.id);
                savedC2AiAudits[item.id] = { label: chosenLabel, evidence: chosenEvidence };

                c2AiAuditInstruction.textContent = "Classification and justifying evidence verified for this AI statement.";
                c2AiAuditFeedback.textContent = "Statement audit verified and logged to Case 002.";
                c2AiAuditFeedback.className = "status true-feedback";

                renderCase002AiStatements();
                updateCase002AiProgress();
            });
        }

        if (finishAiCentre002) {
            finishAiCentre002.addEventListener("click", () => {
                route002Items[4].className = "done";
                route002Items[5].className = "current";
                if (aiCentre002Screen) aiCentre002Screen.hidden = true;
                if (verdictRoom002Screen) verdictRoom002Screen.hidden = false;
                window.scrollTo(0, 0);
                renderCase002VerdictRoom();
            });
        }

        if (c2ReturnToCasesBtn) {
            c2ReturnToCasesBtn.addEventListener("click", () => {
                const wasCompleted = case002Telemetry.completed;
                resetAllCase002State();
                if (wasCompleted) markCase002CompleteOnSelectionScreen();
                if (verdictRoom002Screen) verdictRoom002Screen.hidden = true;
                if (completion002Screen) completion002Screen.hidden = true;
                casesScreen.hidden = false;
                window.scrollTo(0, 0);
            });
        }

        if (c2RestartCaseBtn) {
            c2RestartCaseBtn.addEventListener("click", () => {
                resetAllCase002State();
                if (verdictRoom002Screen) verdictRoom002Screen.hidden = true;
                if (completion002Screen) completion002Screen.hidden = true;
                launchCase002();
            });
        }

        case002AiInitialized = true;
    }

    renderCase002AiStatements();
    renderCase002AiInspector(activeC2AiStatementId);
    updateCase002AiProgress();
}

/* ---------- Case 003: The Altered Record (Briefing, Intake & Evidence Lab) ---------- */
const beats003 = [
    "Two versions of Aether City Transit Notice <strong>#MT-2026-088</strong> are circulating online this morning. One version carries an earlier date and an extra paragraph promising free overnight shuttle buses and waived penalty fares.",
    "<strong>Your Investigation Objective:</strong> Compare both circulating versions, audit the official publication timeline, revision note, and archive entry, and establish what the records actually prove.",
    "Keep a disciplined standard: <strong>a difference between two versions is not, by itself, proof of malicious intent.</strong> Separate what is documented from what remains unknown.",
    "Begin in Case 003 Evidence Intake by logging Version A, Version B, the publication timeline, the revision note, and the municipal archive reference entry."
];

const hq003 = document.getElementById("hq003");
const transcript003 = document.getElementById("transcript003");
const nextBeat003 = document.getElementById("nextBeat003");
const acceptCase003 = document.getElementById("acceptCase003");
const hq003BackToCases = document.getElementById("hq003BackToCases");
const beatCount003 = document.getElementById("beatCount003");
const hqStatus003 = document.getElementById("hqStatus003");
const route003Items = document.querySelectorAll("#route003 li");

const newsroom003 = document.getElementById("newsroom003");
const c3CollectButtons = document.querySelectorAll(".case003-collect-btn");
const evidenceCount003 = document.getElementById("evidenceCount003");
const newsStatus003 = document.getElementById("newsStatus003");
const finishIntake003 = document.getElementById("finishIntake003");
const c3BackToCases = document.getElementById("c3BackToCases");

const lab003 = document.getElementById("lab003");
const witnessRoom003Screen = document.getElementById("witnessRoom003");

let beat003 = 0;
let collectedEvidence003 = new Set();

function showBeat003() {
    if (!transcript003) return;
    const p = document.createElement("p");
    p.innerHTML = beats003[beat003];
    transcript003.appendChild(p);
    beatCount003.textContent = `${beat003 + 1} of ${beats003.length}`;
    if (beat003 === beats003.length - 1) {
        nextBeat003.hidden = true;
        acceptCase003.hidden = false;
        acceptCase003.focus();
    }
}

function resetHqBriefing003() {
    if (!transcript003) return;
    transcript003.textContent = "";
    beat003 = 0;
    nextBeat003.hidden = false;
    acceptCase003.hidden = true;
    hqStatus003.textContent = "";
    route003Items.forEach((li, idx) => {
        li.className = idx === 0 ? "current" : "";
    });
    showBeat003();
}

function launchCase003() {
    closeCasePreview();
    stopCase002VideoPreview();
    casesScreen.hidden = true;
    introEl.hidden = true;
    hq.hidden = true;
    newsroom.hidden = true;
    labScreen.hidden = true;
    witnessRoomScreen.hidden = true;
    aiCentreScreen.hidden = true;
    verdictRoomScreen.hidden = true;
    hq002.hidden = true;
    newsroom002.hidden = true;
    lab002.hidden = true;
    witnessRoom002Screen.hidden = true;
    if (aiCentre002Screen) aiCentre002Screen.hidden = true;
    if (verdictRoom002Screen) verdictRoom002Screen.hidden = true;
    if (completion002Screen) completion002Screen.hidden = true;
    newsroom003.hidden = true;
    lab003.hidden = true;
    witnessRoom003Screen.hidden = true;
    if (aiCentre003Screen) aiCentre003Screen.hidden = true;
    if (verdictRoom003Screen) verdictRoom003Screen.hidden = true;
    if (completion003Screen) completion003Screen.hidden = true;
    hq003.hidden = false;
    window.scrollTo(0, 0);
    resetHqBriefing003();
    applyAdminBypassPerks();
    nextBeat003.focus();
}

if (nextBeat003) {
    nextBeat003.addEventListener("click", () => {
        if (beat003 < beats003.length - 1) {
            beat003++;
            showBeat003();
        }
    });
}

if (acceptCase003) {
    acceptCase003.addEventListener("click", () => {
        hq003.hidden = true;
        newsroom003.hidden = false;
        route003Items[0].className = "done";
        route003Items[1].className = "current";
        window.scrollTo(0, 0);
    });
}

if (hq003BackToCases) {
    hq003BackToCases.addEventListener("click", () => {
        hq003.hidden = true;
        casesScreen.hidden = false;
        window.scrollTo(0, 0);
    });
}

if (c3BackToCases) {
    c3BackToCases.addEventListener("click", () => {
        newsroom003.hidden = true;
        casesScreen.hidden = false;
        window.scrollTo(0, 0);
    });
}

c3CollectButtons.forEach(button => {
    button.addEventListener("click", () => {
        const id = button.dataset.c3Evidence;
        if (collectedEvidence003.has(id)) return;

        collectedEvidence003.add(id);
        button.disabled = true;
        button.textContent = "Evidence logged ✓";

        if (evidenceCount003) {
            evidenceCount003.textContent = `Case 003 evidence logged: ${collectedEvidence003.size} / 5`;
        }

        if (collectedEvidence003.size === 5) {
            if (newsStatus003) {
                newsStatus003.textContent =
                    "All five Case 003 evidence records logged. Proceed to the Evidence Laboratory to compare Version A and Version B.";
            }
            if (finishIntake003) finishIntake003.hidden = false;
        } else if (newsStatus003) {
            newsStatus003.textContent =
                "Evidence logged. Continue reviewing the remaining Case 003 records.";
        }
    });
});

if (finishIntake003) {
    finishIntake003.addEventListener("click", () => {
        route003Items[1].className = "done";
        route003Items[2].className = "current";
        newsroom003.hidden = true;
        lab003.hidden = false;
        window.scrollTo(0, 0);
        initCase003Lab();
    });
}

/* ---------- Case 003: Stage 1 - Evidence Laboratory ---------- */
const case003RecordsDetail = {
    timeline: {
        code: "RECORD 01 // PUBLICATION TIMELINE",
        title: "Civic Bulletin Publication Timeline (Oct 14–15, 2026)",
        badge: "Chronological Log",
        viewerHtml: `
            <table class="ledger-table">
                <thead>
                    <tr>
                        <th>Timestamp</th>
                        <th>Notice Variant</th>
                        <th>Recorded Event</th>
                        <th>Operator</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>Oct 14, 2026 — 20:45</td>
                        <td>MT-2026-088-A (Version A)</td>
                        <td>Uploaded to internal staging preview queue (dated Oct 14, includes Paragraph 2)</td>
                        <td>Duty Clerk R. Sen</td>
                    </tr>
                    <tr>
                        <td>Oct 15, 2026 — 05:55</td>
                        <td>MT-2026-088-B (Version B)</td>
                        <td>Revision slip #REV-088 logged; date set to Oct 15 and Paragraph 2 removed prior to release</td>
                        <td>Coordinator M. Kael</td>
                    </tr>
                    <tr>
                        <td>Oct 15, 2026 — 06:10</td>
                        <td>MT-2026-088-B (Version B)</td>
                        <td>Published to live public bulletin board; staging draft MT-2026-088-A marked superseded</td>
                        <td>Civic Feed Scheduler</td>
                    </tr>
                    <tr>
                        <td>Oct 15, 2026 — 09:30</td>
                        <td>Circulating Screenshots</td>
                        <td>Side-by-side screenshots comparing Version A and Version B circulate on local social feeds</td>
                        <td>Public Feed Users</td>
                    </tr>
                </tbody>
            </table>
            <p class="mock-crop-note">Evidentiary boundary: Confirms Version A was staged on Oct 14 and Version B went live on Oct 15 at 06:10 AM, but does not explain how staging draft Version A leaked online.</p>
        `
    },
    revision: {
        code: "RECORD 02 // CORRECTION / REVISION NOTE",
        title: "Internal Bulletin Revision Slip (#REV-088)",
        badge: "Pre-Release Edit Note",
        viewerHtml: `
            <div class="doc-sheet">
                <div class="doc-sheet-meta">
                    <span>SLIP ID: REV-088</span>
                    <span>LOGGED: OCT 15, 2026 — 05:55 AM</span>
                    <span>AUTHOR: M. KAEL (TRANSIT OPERATIONS)</span>
                </div>
                <p><strong>Reference Notice:</strong> MT-2026-088 (Central Loop Overnight Signal Calibration)</p>
                <p><strong>1. Date Adjustment:</strong> Updated effective issue date from <em>October 14, 2026</em> to <em>October 15, 2026</em> to align with the 06:10 AM morning public bulletin cycle.</p>
                <p><strong>2. Paragraph Removal:</strong> Removed <em>Paragraph 2 (15-minute free replacement shuttle buses &amp; night-shift delay penalty waiver)</em> pending Fleet Depot confirmation of overnight bus availability.</p>
                <p class="doc-highlight">
                    <strong>Evidentiary Boundary:</strong> Revision Slip #REV-088 establishes the <em>stated operational reason</em> recorded before publication, but does not independently prove whether Fleet Depot actually lacked buses or whether another motive existed.
                </p>
            </div>
        `
    },
    archive: {
        code: "RECORD 03 // ARCHIVE / REFERENCE ENTRY",
        title: "Official Civic Archive Reference Entry (#ARC-2026-088)",
        badge: "Official Publication Record",
        viewerHtml: `
            <div class="doc-sheet">
                <div class="doc-sheet-meta">
                    <span>ARCHIVE REF: ARC-2026-088</span>
                    <span>INDEXED: OCT 15, 2026 — 06:10:04 AM</span>
                    <span>PUBLICATION STATUS: VERIFIED LIVE</span>
                </div>
                <p><strong>Officially Published Version:</strong> <em>Version B (MT-2026-088, dated October 15, 2026, two-paragraph text without shuttle/waiver clause)</em> is recorded as the sole version formally published on the Aether City Public Bulletin Board.</p>
                <p><strong>Status of Version A:</strong> <em>Version A (MT-2026-088, dated October 14, 2026, including Paragraph 2)</em> carries archive status <code>SUPERSEDED_STAGING_DRAFT</code> and was never broadcast on the public bulletin feed.</p>
                <p class="doc-highlight">
                    <strong>Evidentiary Boundary:</strong> Establishes conclusively which version was officially published (Version B), while leaving open who captured/shared Version A and whether depot bus constraints were genuine.
                </p>
            </div>
        `
    }
};

const case003ChangeConnections = [
    {
        id: "c3_chg1",
        code: "OBSERVED CHANGE 01 // DATE DIFFERENCE",
        changeTitle: "Issue Date Changed: October 14, 2026 (Version A) → October 15, 2026 (Version B)",
        recordOptions: [
            { value: "", text: "-- Select the record that addresses this change --" },
            { value: "revision_and_timeline", text: "Correction / Revision Note (#REV-088) & Publication Timeline" },
            { value: "version_a_only", text: "Version A Staging Copy alone" },
            { value: "no_record", text: "No record in Case 003 mentions the date" }
        ],
        correctRecord: "revision_and_timeline",
        statusOptions: [
            { value: "", text: "-- Does this record explain or fail to explain the change? --" },
            { value: "explains", text: "Explains the change — Updated from Oct 14 to Oct 15 to match the Oct 15 06:10 AM morning bulletin release." },
            { value: "fails", text: "Fails to explain — No record mentions why the date changed." }
        ],
        correctStatus: "explains"
    },
    {
        id: "c3_chg2",
        code: "OBSERVED CHANGE 02 // REMOVED PARAGRAPH",
        changeTitle: "Paragraph 2 Removed: Free 15-minute replacement shuttle buses & delay penalty waiver omitted in Version B",
        recordOptions: [
            { value: "", text: "-- Select the record that addresses this change --" },
            { value: "revision_note", text: "Correction / Revision Note (#REV-088)" },
            { value: "archive_only", text: "Archive Reference Entry (#ARC-2026-088) alone" },
            { value: "social_rumor", text: "Social media screenshots alone" }
        ],
        correctRecord: "revision_note",
        statusOptions: [
            { value: "", text: "-- Does this record explain or fail to explain the change? --" },
            { value: "explains", text: "Explains the documented edit — Logged at 05:55 AM as removed pending Fleet Depot confirmation of overnight buses." },
            { value: "fails", text: "Fails to explain — No note documents the removal of Paragraph 2." }
        ],
        correctStatus: "explains"
    },
    {
        id: "c3_chg3",
        code: "OBSERVED RECORD 03 // OFFICIAL PUBLICATION",
        changeTitle: "Official Publication Status: Determining whether Version A or Version B was actually published live",
        recordOptions: [
            { value: "", text: "-- Select the record that addresses this question --" },
            { value: "archive_and_timeline", text: "Archive / Reference Entry (#ARC-2026-088) & Publication Timeline" },
            { value: "version_a_draft", text: "Version A Staging Draft alone" },
            { value: "unverified_guess", text: "Neither version can be checked against an archive" }
        ],
        correctRecord: "archive_and_timeline",
        statusOptions: [
            { value: "", text: "-- Does this record explain or fail to explain official publication? --" },
            { value: "explains", text: "Explains official publication — Version B was published live at 06:10 AM; Version A was a superseded staging draft." },
            { value: "fails", text: "Fails to explain — The archive does not index either notice." }
        ],
        correctStatus: "explains"
    },
    {
        id: "c3_chg4",
        code: "INVESTIGATIVE QUESTION 04 // UNDERLYING INTENT & DEPOT REALITY",
        changeTitle: "True Motive & Depot Availability: Whether Fleet Depot actually lacked buses or management intentionally cut shuttle service",
        recordOptions: [
            { value: "", text: "-- Select which Case 003 records apply --" },
            { value: "all_records", text: "All Documentary Records (Timeline, Revision Note #REV-088 & Archive Entry)" },
            { value: "revision_proves_motive", text: "Revision Note #REV-088 proves malicious intent" },
            { value: "archive_proves_depot", text: "Archive Entry #ARC-2026-088 includes Fleet Depot bus logs" }
        ],
        correctRecord: "all_records",
        statusOptions: [
            { value: "", text: "-- Do these records explain or fail to explain true motive? --" },
            { value: "fails", text: "Fails to explain / Remains unverified — Records show what was edited and stated, not whether depot buses were truly unavailable or why." },
            { value: "explains", text: "Explains completely — Documentary logs prove internal human motives with certainty." }
        ],
        correctStatus: "fails"
    }
];

const case003SeparationItems = [
    {
        id: "c3_sep1",
        dimension: "DIMENSION 01 // FACT THAT DOCUMENTS DIFFER",
        prompt: "Version A (Oct 14, with Paragraph 2) and Version B (Oct 15, without Paragraph 2) contain verified textual and date differences.",
        options: [
            { value: "", text: "-- Classify evidentiary status --" },
            { value: "established_diff", text: "Established Fact — Directly verified by side-by-side comparison of Version A and Version B." },
            { value: "unknown_diff", text: "Unknown — Cannot tell whether the two versions differ." }
        ],
        correctValue: "established_diff"
    },
    {
        id: "c3_sep2",
        dimension: "DIMENSION 02 // VERSION SUPPORTED BY PUBLICATION RECORD",
        prompt: "Which version is supported by the official publication record as the live public bulletin?",
        options: [
            { value: "", text: "-- Select supported version --" },
            { value: "version_b_published", text: "Version B (Oct 15) — Supported by Archive Entry #ARC-2026-088 and the 06:10 AM Publication Timeline; Version A was a staging draft." },
            { value: "version_a_published", text: "Version A (Oct 14) — Officially broadcast to the live public bulletin board." },
            { value: "neither_published", text: "Neither Version — No publication record exists." }
        ],
        correctValue: "version_b_published"
    },
    {
        id: "c3_sep3",
        dimension: "DIMENSION 03 // WHETHER REASON FOR CHANGE IS ESTABLISHED",
        prompt: "What do the records establish regarding why the date changed and Paragraph 2 was removed?",
        options: [
            { value: "", text: "-- Classify status of the reason --" },
            { value: "stated_not_verified", text: "Stated Reason Logged, Not Independently Verified — Revision Note #REV-088 records the operational explanation (morning release cycle & pending Fleet Depot bus confirmation), but does not prove depot bus availability." },
            { value: "malice_proven", text: "Malicious Cover-Up Proven — The difference between versions proves intentional deception." },
            { value: "no_note_exists", text: "No Note Exists — No revision note was ever logged." }
        ],
        correctValue: "stated_not_verified"
    },
    {
        id: "c3_sep4",
        dimension: "DIMENSION 04 // WHAT REMAINS UNKNOWN",
        prompt: "Which critical facts remain unknown at the end of documentary lab analysis?",
        options: [
            { value: "", text: "-- Identify what remains unknown --" },
            { value: "unknown_motive_depot_leak", text: "Unknown: Whether Fleet Depot actually lacked overnight buses, whether officials acted in good faith or cost-cutting intent, and how staging draft Version A circulated online." },
            { value: "unknown_date", text: "Unknown: What dates appear on Version A and Version B." },
            { value: "unknown_archive", text: "Unknown: Which version was indexed in Archive Entry #ARC-2026-088." }
        ],
        correctValue: "unknown_motive_depot_leak"
    }
];

let openedRecords003 = new Set();
let connectedChanges003 = new Set();
let verifiedSeparation003 = new Set();
let activeRecordKey003 = "timeline";
let case003LabInitialized = false;

const c3RecordBtns = document.querySelectorAll(".c3-record-btn");
const c3RecordsOpenedCount = document.getElementById("c3RecordsOpenedCount");
const c3RecordCode = document.getElementById("c3RecordCode");
const c3RecordTitle = document.getElementById("c3RecordTitle");
const c3RecordBadge = document.getElementById("c3RecordBadge");
const c3RecordViewer = document.getElementById("c3RecordViewer");

const c3ChangesConnectedCount = document.getElementById("c3ChangesConnectedCount");
const c3ChangeConnectionsContainer = document.getElementById("c3ChangeConnectionsContainer");
const c3VerifyConnectionsBtn = document.getElementById("c3VerifyConnectionsBtn");
const c3ConnectionsFeedback = document.getElementById("c3ConnectionsFeedback");

const c3SeparationCount = document.getElementById("c3SeparationCount");
const c3SeparationContainer = document.getElementById("c3SeparationContainer");
const c3VerifySeparationBtn = document.getElementById("c3VerifySeparationBtn");
const c3SeparationFeedback = document.getElementById("c3SeparationFeedback");

const c3CheckRecords = document.getElementById("c3CheckRecords");
const c3CheckConnections = document.getElementById("c3CheckConnections");
const c3CheckSeparation = document.getElementById("c3CheckSeparation");
const c3LabStatus = document.getElementById("c3LabStatus");
const finishLab003 = document.getElementById("finishLab003");

const c3BackToLabBtn = document.getElementById("c3BackToLabBtn");

function updateCase003LabProgress() {
    if (c3RecordsOpenedCount) {
        c3RecordsOpenedCount.textContent = `Records opened: ${openedRecords003.size} / 3`;
    }
    if (c3ChangesConnectedCount) {
        c3ChangesConnectedCount.textContent = `Changes linked: ${connectedChanges003.size} / 4`;
    }
    if (c3SeparationCount) {
        c3SeparationCount.textContent = `Categories separated: ${verifiedSeparation003.size} / 4`;
    }

    if (openedRecords003.size === 3 && c3CheckRecords) {
        c3CheckRecords.textContent = "✓ 3 Corroborating records opened";
        c3CheckRecords.classList.add("done");
    }
    if (connectedChanges003.size === 4 && c3CheckConnections) {
        c3CheckConnections.textContent = "✓ 4 Observed changes connected to records";
        c3CheckConnections.classList.add("done");
    }
    if (verifiedSeparation003.size === 4 && c3CheckSeparation) {
        c3CheckSeparation.textContent = "✓ 4 Evidentiary boundaries clearly separated";
        c3CheckSeparation.classList.add("done");
    }

    if (openedRecords003.size === 3 && connectedChanges003.size === 4 && verifiedSeparation003.size === 4) {
        if (c3LabStatus) {
            c3LabStatus.textContent = "Case 003 Evidence Laboratory complete! Witness Room unlocked.";
            c3LabStatus.className = "status true-feedback";
        }
        if (finishLab003) {
            finishLab003.hidden = false;
            finishLab003.disabled = false;
        }
    }
}

function renderCase003RecordDetail(key) {
    const rec = case003RecordsDetail[key];
    if (!rec) return;

    activeRecordKey003 = key;

    c3RecordBtns.forEach(btn => {
        btn.classList.toggle("is-active", btn.dataset.c3Rec === key);
    });

    if (!openedRecords003.has(key)) {
        openedRecords003.add(key);
        const stateEl = document.getElementById(`c3RecState-${key}`);
        if (stateEl) stateEl.textContent = "Opened ✓";
    }

    if (c3RecordCode) c3RecordCode.textContent = rec.code;
    if (c3RecordTitle) c3RecordTitle.textContent = rec.title;
    if (c3RecordBadge) c3RecordBadge.textContent = rec.badge;
    if (c3RecordViewer) c3RecordViewer.innerHTML = rec.viewerHtml;

    updateCase003LabProgress();
}

function renderCase003ChangeConnections() {
    if (!c3ChangeConnectionsContainer) return;
    c3ChangeConnectionsContainer.innerHTML = "";

    case003ChangeConnections.forEach(item => {
        const card = document.createElement("article");
        card.className = "c2-claim-row card-3d";
        card.id = `c3-conn-card-${item.id}`;

        const recOpts = item.recordOptions
            .map(o => `<option value="${o.value}">${o.text}</option>`)
            .join("");
        const stOpts = item.statusOptions
            .map(o => `<option value="${o.value}">${o.text}</option>`)
            .join("");

        card.innerHTML = `
            <div class="c2-claim-head">
                <span class="case-code">${item.code}</span>
                <span class="artifact-badge pending" id="c3-cbadge-${item.id}">Pending Link</span>
            </div>
            <p class="c2-claim-quote">${item.changeTitle}</p>
            <div class="c2-claim-fields">
                <div>
                    <label class="field-label" for="c3-rec-${item.id}">1. Connect to Relevant Record:</label>
                    <select id="c3-rec-${item.id}" class="forensic-select">${recOpts}</select>
                </div>
                <div>
                    <label class="field-label" for="c3-st-${item.id}">2. Explains or Fails to Explain?</label>
                    <select id="c3-st-${item.id}" class="forensic-select">${stOpts}</select>
                </div>
            </div>
        `;

        c3ChangeConnectionsContainer.appendChild(card);
    });
}

function renderCase003SeparationMatrix() {
    if (!c3SeparationContainer) return;
    c3SeparationContainer.innerHTML = "";

    case003SeparationItems.forEach(item => {
        const card = document.createElement("article");
        card.className = "c3-separation-card card-3d";
        card.id = `c3-sep-card-${item.id}`;

        const opts = item.options
            .map(o => `<option value="${o.value}">${o.text}</option>`)
            .join("");

        card.innerHTML = `
            <div>
                <div class="c2-claim-head">
                    <span class="case-code">${item.dimension}</span>
                    <span class="artifact-badge pending" id="c3-sbadge-${item.id}">Unverified</span>
                </div>
                <p style="font-family: var(--serif); font-size: 15px; line-height: 1.55; color: #dcebf8; margin: 10px 0 14px;">
                    ${item.prompt}
                </p>
            </div>
            <div>
                <label class="field-label" for="c3-sep-sel-${item.id}">Select Evidentiary Boundary:</label>
                <select id="c3-sep-sel-${item.id}" class="forensic-select">${opts}</select>
            </div>
        `;

        c3SeparationContainer.appendChild(card);
    });
}

function initCase003Lab() {
    if (!case003LabInitialized) {
        c3RecordBtns.forEach(btn => {
            btn.addEventListener("click", () => {
                renderCase003RecordDetail(btn.dataset.c3Rec);
            });
        });

        renderCase003ChangeConnections();
        renderCase003SeparationMatrix();

        if (c3VerifyConnectionsBtn) {
            c3VerifyConnectionsBtn.addEventListener("click", () => {
                let allOk = true;
                const verifiedSet = new Set();

                case003ChangeConnections.forEach(item => {
                    const recSel = document.getElementById(`c3-rec-${item.id}`);
                    const stSel = document.getElementById(`c3-st-${item.id}`);
                    const badge = document.getElementById(`c3-cbadge-${item.id}`);
                    const card = document.getElementById(`c3-conn-card-${item.id}`);
                    if (!recSel || !stSel) return;

                    if (recSel.value === item.correctRecord && stSel.value === item.correctStatus) {
                        verifiedSet.add(item.id);
                        if (badge) {
                            badge.textContent = "Connected ✓";
                            badge.className = "artifact-badge verified";
                        }
                        if (card) card.classList.add("is-verified");
                    } else {
                        allOk = false;
                        case003Telemetry.labMistakes += 1;
                        if (badge) {
                            badge.textContent = "Needs Review";
                            badge.className = "artifact-badge pending";
                        }
                        if (card) card.classList.remove("is-verified");
                    }
                });

                connectedChanges003 = verifiedSet;
                updateCase003LabProgress();

                if (allOk && connectedChanges003.size === 4) {
                    if (c3ConnectionsFeedback) {
                        c3ConnectionsFeedback.textContent =
                            "All four observed changes accurately connected to the records that explain or fail to explain them.";
                        c3ConnectionsFeedback.className = "status true-feedback";
                    }
                } else if (c3ConnectionsFeedback) {
                    c3ConnectionsFeedback.textContent =
                        "Some connections are incomplete or inaccurate. Check which records document the edits vs. what fails to explain human motive.";
                    c3ConnectionsFeedback.className = "status false-feedback";
                }
            });
        }

        if (c3VerifySeparationBtn) {
            c3VerifySeparationBtn.addEventListener("click", () => {
                let allOk = true;
                const verifiedSet = new Set();

                case003SeparationItems.forEach(item => {
                    const sel = document.getElementById(`c3-sep-sel-${item.id}`);
                    const badge = document.getElementById(`c3-sbadge-${item.id}`);
                    const card = document.getElementById(`c3-sep-card-${item.id}`);
                    if (!sel) return;

                    if (sel.value === item.correctValue) {
                        verifiedSet.add(item.id);
                        if (badge) {
                            badge.textContent = "Separated ✓";
                            badge.className = "artifact-badge verified";
                        }
                        if (card) card.classList.add("is-verified");
                    } else {
                        allOk = false;
                        case003Telemetry.labMistakes += 1;
                        if (badge) {
                            badge.textContent = "Needs Review";
                            badge.className = "artifact-badge pending";
                        }
                        if (card) card.classList.remove("is-verified");
                    }
                });

                verifiedSeparation003 = verifiedSet;
                updateCase003LabProgress();

                if (allOk && verifiedSeparation003.size === 4) {
                    if (c3SeparationFeedback) {
                        c3SeparationFeedback.textContent =
                            "Evidentiary boundaries verified! Proven differences and official publication status are clearly separated from unknowns.";
                        c3SeparationFeedback.className = "status true-feedback";
                    }
                } else if (c3SeparationFeedback) {
                    c3SeparationFeedback.textContent =
                        "Review the highlighted categories above to separate established record facts from unverified unknowns.";
                    c3SeparationFeedback.className = "status false-feedback";
                }
            });
        }

        if (finishLab003) {
            finishLab003.addEventListener("click", () => {
                route003Items[2].className = "done";
                route003Items[3].className = "current";
                lab003.hidden = true;
                if (witnessRoom003Screen) witnessRoom003Screen.hidden = false;
                window.scrollTo(0, 0);
                initCase003WitnessRoom();
            });
        }

        if (c3BackToLabBtn) {
            c3BackToLabBtn.addEventListener("click", () => {
                if (witnessRoom003Screen) witnessRoom003Screen.hidden = true;
                lab003.hidden = false;
                window.scrollTo(0, 0);
            });
        }

        case003LabInitialized = true;
    }

    renderCase003RecordDetail(activeRecordKey003);
    updateCase003LabProgress();
}

/* ---------- Case 003 Telemetry ---------- */
const case003Telemetry = {
    labMistakes: 0,
    witnessMistakes: 0,
    aiAuditMistakes: 0,
    verdictMistakes: 0,
    reasonAttempts: 0,
    completed: false
};

/* ---------- Case 003: Stage 2 - Witness Room ---------- */
const case003Witnesses = {
    sen: {
        idTag: "SUBJECT ID: C3-W01 // R. SEN",
        role: "Duty Clerk — Transit Records & Staging Queue",
        roleTag: "Staged Draft Version A (Oct 14, 20:45 PM)",
        context: "Uploaded MT-2026-088-A to internal staging preview; off-duty when Revision Slip #REV-088 was logged at 05:55 AM.",
        altAvatar: false,
        questions: [
            {
                q: "Did you create or upload Version A of Notice #MT-2026-088?",
                answer: "\"Yes. On October 14 at 20:45 PM, I uploaded draft MT-2026-088-A—dated October 14 with Paragraph 2 on replacement shuttles and waived penalty fares—into our internal staging preview queue. It was never sent to the public bulletin board on my shift.\"",
                knows: "Staged draft Version A (Oct 14, with Paragraph 2) in the internal preview queue at 20:45 PM; never published it live.",
                heard: "Heard morning desk staff mention a copy of the staging preview was circulating on social media.",
                unconfirmed: "Cannot confirm who captured a screenshot from the internal staging preview or posted it online."
            },
            {
                q: "What is the normal correction and revision process before a notice goes live?",
                answer: "\"Evening clerks prepare staging drafts the night before. Before the 06:10 AM live scheduler publishes a notice, an operations coordinator reviews it. Any pre-release edit requires a numbered revision slip—like #REV-088—adjusting the release date and holding back unconfirmed items before live publication.\"",
                knows: "Explains normal workflow: staging drafts are reviewed prior to 06:10 AM and edited via numbered revision slips before live release.",
                heard: "Heard that Coordinator M. Kael logged Revision Slip #REV-088 at 05:55 AM on October 15.",
                unconfirmed: "Cannot confirm what occurred during the 05:55 AM edit first-hand because R. Sen was off-duty."
            },
            {
                q: "Can you confirm whether Fleet Depot actually lacked overnight buses or why Paragraph 2 was cut?",
                answer: "\"No, I can't confirm that. I don't have access to Fleet Depot dispatch sheets or M. Kael's morning calls. Logging a revision slip pending depot confirmation matches standard procedure, but I cannot verify whether depot buses were truly unavailable.\"",
                knows: "Knows revision slips pending operational confirmation follow standard staging procedure.",
                heard: "Heard second-hand that morning operations were waiting on Fleet Depot confirmation.",
                unconfirmed: "Cannot confirm whether Fleet Depot genuinely lacked overnight buses or M. Kael's personal motive."
            }
        ],
        correctRole: "staging_clerk",
        correctLimit: "sen_limit"
    },
    nadia: {
        idTag: "SUBJECT ID: C3-W02 // NADIA PATEL",
        role: "Central Loop Commuter & Neighborhood Feed Moderator",
        roleTag: "Shared Version A Screenshot at 09:30 AM (Did Not Create It)",
        context: "Received a screenshot of Version A in a local commuter chat and shared it alongside the live Version B bulletin on October 15.",
        altAvatar: true,
        questions: [
            {
                q: "Did you create or edit either version of Notice #MT-2026-088?",
                answer: "\"No, I didn't create or alter either document. Around 09:15 AM on October 15, someone in our Central Loop commuter group posted a screenshot of the October 14 notice with the shuttle-bus paragraph. I reposted it at 09:30 AM next to the live October 15 bulletin.\"",
                knows: "Received the Version A screenshot in a commuter chat and shared it at 09:30 AM; did not create or edit either notice.",
                heard: "Heard group members claim the October 14 notice had been posted publicly first.",
                unconfirmed: "Cannot confirm who originally captured or uploaded the Version A screenshot to the chat."
            },
            {
                q: "Why did you share both versions on the neighborhood feed?",
                answer: "\"Night-shift riders rely on the 15-minute replacement shuttles and delay fare waivers in Paragraph 2. When riders saw Version B on the public board without that paragraph, people assumed transit officials had deleted an active public promise.\"",
                knows: "Shared both versions to ask why the shuttle-bus and fare-waiver paragraph was missing from the live bulletin.",
                heard: "Heard online commenters accuse transit management of a deliberate cover-up.",
                unconfirmed: "Cannot confirm whether Version A was ever officially published on the public bulletin board."
            },
            {
                q: "Do you have any internal transit records or proof of why Paragraph 2 was removed?",
                answer: "\"None at all. I'm a commuter, not a transit employee. I never saw internal staging queues, revision notes, or Fleet Depot bus schedules—only the two circulating images.\"",
                knows: "Knows she only had access to the two circulating notice images, not internal transit logs.",
                heard: "Heard speculation that management cut shuttles to save money.",
                unconfirmed: "Cannot confirm internal revision workflows, Fleet Depot availability, or official motives."
            }
        ],
        correctRole: "community_sharer",
        correctLimit: "nadia_limit"
    }
};

let askedQuestionsC3 = { sen: new Set(), nadia: new Set() };
let lastAskedIndexC3 = { sen: null, nadia: null };
let discoveredFactsC3 = new Set();
let evaluatedWitnessesC3 = new Set();
let activeWitnessC3Key = "sen";
let case003WitnessRoomInitialized = false;

const c3wTabs = document.querySelectorAll(".c3w-tab");
const c3wDiscoveredCount = document.getElementById("c3wDiscoveredCount");
const c3wAvatar = document.getElementById("c3wAvatar");
const c3wSubjectId = document.getElementById("c3wSubjectId");
const c3wSubjectRole = document.getElementById("c3wSubjectRole");
const c3wRoleTag = document.getElementById("c3wRoleTag");
const c3wSubjectContext = document.getElementById("c3wSubjectContext");
const c3wQProgress = document.getElementById("c3wQProgress");
const c3wQuestionButtons = document.getElementById("c3wQuestionButtons");
const c3wStatementLog = document.getElementById("c3wStatementLog");
const c3wKnowsText = document.getElementById("c3wKnowsText");
const c3wHeardText = document.getElementById("c3wHeardText");
const c3wUnconfirmedText = document.getElementById("c3wUnconfirmedText");
const c3wRoleSelect = document.getElementById("c3wRoleSelect");
const c3wLimitSelect = document.getElementById("c3wLimitSelect");
const c3wSubmitEvalBtn = document.getElementById("c3wSubmitEvalBtn");
const c3wEvalFeedback = document.getElementById("c3wEvalFeedback");
const c3wDiscoveredList = document.getElementById("c3wDiscoveredList");
const c3wCheckQuestions = document.getElementById("c3wCheckQuestions");
const c3wCheckFacts = document.getElementById("c3wCheckFacts");
const c3wCheckEvaluated = document.getElementById("c3wCheckEvaluated");
const c3wStatus = document.getElementById("c3wStatus");
const finishWitness003 = document.getElementById("finishWitness003");

function updateCase003WitnessProgress() {
    const totalDiscovered = discoveredFactsC3.size;
    if (c3wDiscoveredCount) {
        c3wDiscoveredCount.textContent = `Discovered facts: ${totalDiscovered} / 6`;
    }

    const totalAsked = askedQuestionsC3.sen.size + askedQuestionsC3.nadia.size;
    if (totalAsked >= 6 && c3wCheckQuestions) {
        c3wCheckQuestions.textContent = "✓ 6 Interview questions asked across both witnesses";
        c3wCheckQuestions.classList.add("done");
    }

    if (totalDiscovered >= 6 && c3wCheckFacts) {
        c3wCheckFacts.textContent = "✓ 6 Key facts discovered & logged";
        c3wCheckFacts.classList.add("done");
    }

    if (evaluatedWitnessesC3.size === 2 && c3wCheckEvaluated) {
        c3wCheckEvaluated.textContent = "✓ 2 Witness roles & evidentiary limits verified";
        c3wCheckEvaluated.classList.add("done");
    }

    if (totalAsked >= 6 && totalDiscovered >= 6 && evaluatedWitnessesC3.size === 2) {
        if (c3wStatus) {
            c3wStatus.textContent = "Case 003 Witness Room complete! AI Analysis Centre unlocked.";
            c3wStatus.className = "status true-feedback";
        }
        if (finishWitness003) {
            finishWitness003.hidden = false;
            finishWitness003.disabled = false;
        }
    }
}

function renderCase003WitnessConsole(key) {
    const profile = case003Witnesses[key];
    if (!profile) return;

    activeWitnessC3Key = key;

    c3wTabs.forEach(tab => {
        const isCurrent = tab.dataset.c3witness === key;
        tab.classList.toggle("is-active", isCurrent);
        tab.setAttribute("aria-selected", String(isCurrent));
    });

    if (c3wAvatar) c3wAvatar.classList.toggle("alt-subject", profile.altAvatar);
    if (c3wSubjectId) c3wSubjectId.textContent = profile.idTag;
    if (c3wSubjectRole) c3wSubjectRole.textContent = profile.role;
    if (c3wRoleTag) c3wRoleTag.textContent = profile.roleTag;
    if (c3wSubjectContext) c3wSubjectContext.textContent = profile.context;

    const askedSet = askedQuestionsC3[key];
    if (c3wQProgress) c3wQProgress.textContent = `${askedSet.size} / ${profile.questions.length} asked`;

    if (c3wQuestionButtons) {
        c3wQuestionButtons.innerHTML = "";
        profile.questions.forEach((item, idx) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "q-btn" + (askedSet.has(idx) ? " is-asked" : "");
            btn.textContent = `Q${idx + 1}: ${item.q}`;
            btn.addEventListener("click", () => {
                if (!askedSet.has(idx)) {
                    askedSet.add(idx);
                }
                lastAskedIndexC3[key] = idx;

                const factKey = `${key}_q${idx}`;
                if (!discoveredFactsC3.has(factKey)) {
                    discoveredFactsC3.add(factKey);
                    const li = document.createElement("li");
                    const labelName = key === "sen" ? "R. Sen" : "Nadia Patel";
                    li.innerHTML = `<strong>Fact [${labelName} Q${idx + 1}]:</strong> ${item.knows} <em>(Limit: ${item.unconfirmed})</em>`;
                    if (c3wDiscoveredList) c3wDiscoveredList.appendChild(li);
                }

                renderCase003WitnessConsole(key);
                updateCase003WitnessProgress();
            });
            c3wQuestionButtons.appendChild(btn);
        });
    }

    const lastIdx = lastAskedIndexC3[key];
    if (lastIdx !== null && profile.questions[lastIdx]) {
        const item = profile.questions[lastIdx];
        if (c3wStatementLog) {
            c3wStatementLog.innerHTML = `
                <span class="q-asked-tag">RECORDED TESTIMONY // Q${lastIdx + 1}</span>
                <blockquote>${item.answer}</blockquote>
            `;
        }
        if (c3wKnowsText) c3wKnowsText.textContent = item.knows;
        if (c3wHeardText) c3wHeardText.textContent = item.heard;
        if (c3wUnconfirmedText) c3wUnconfirmedText.textContent = item.unconfirmed;
    } else {
        if (c3wStatementLog) {
            c3wStatementLog.innerHTML = `<p class="clue-readout-label">Select a question above to record the witness's response.</p>`;
        }
        if (c3wKnowsText) c3wKnowsText.textContent = "Ask a question to reveal direct knowledge.";
        if (c3wHeardText) c3wHeardText.textContent = "Ask a question to reveal second-hand details.";
        if (c3wUnconfirmedText) c3wUnconfirmedText.textContent = "Ask a question to reveal unconfirmed limits.";
    }

    const allAsked = askedSet.size === profile.questions.length;
    if (c3wRoleSelect) c3wRoleSelect.disabled = !allAsked;
    if (c3wLimitSelect) c3wLimitSelect.disabled = !allAsked;
    if (c3wSubmitEvalBtn) c3wSubmitEvalBtn.disabled = !allAsked;

    if (evaluatedWitnessesC3.has(key)) {
        if (c3wRoleSelect) c3wRoleSelect.value = profile.correctRole;
        if (c3wLimitSelect) c3wLimitSelect.value = profile.correctLimit;
    } else {
        if (c3wRoleSelect) c3wRoleSelect.value = "";
        if (c3wLimitSelect) c3wLimitSelect.value = "";
    }
}

function initCase003WitnessRoom() {
    if (!case003WitnessRoomInitialized) {
        c3wTabs.forEach(tab => {
            tab.addEventListener("click", () => {
                if (c3wEvalFeedback) {
                    c3wEvalFeedback.textContent = "";
                    c3wEvalFeedback.className = "status";
                }
                renderCase003WitnessConsole(tab.dataset.c3witness);
            });
        });

        if (c3wSubmitEvalBtn) {
            c3wSubmitEvalBtn.addEventListener("click", () => {
                const profile = case003Witnesses[activeWitnessC3Key];
                if (!profile) return;

                const chosenRole = c3wRoleSelect.value;
                const chosenLimit = c3wLimitSelect.value;

                if (!chosenRole || !chosenLimit) {
                    c3wEvalFeedback.textContent = "Select both the witness's handling role and what they cannot personally confirm.";
                    c3wEvalFeedback.className = "status false-feedback";
                    return;
                }

                if (chosenRole === profile.correctRole && chosenLimit === profile.correctLimit) {
                    evaluatedWitnessesC3.add(activeWitnessC3Key);
                    const badge = document.getElementById(`c3wBadge-${activeWitnessC3Key}`);
                    if (badge) {
                        badge.textContent = "Evaluated ✓";
                        badge.className = "artifact-badge verified";
                    }
                    const tab = document.querySelector(`.c3w-tab[data-c3witness="${activeWitnessC3Key}"]`);
                    if (tab) tab.classList.add("is-evaluated");

                    c3wEvalFeedback.textContent = "Witness assessment verified! Role and evidentiary boundaries logged.";
                    c3wEvalFeedback.className = "status true-feedback";
                    updateCase003WitnessProgress();
                } else {
                    case003Telemetry.witnessMistakes += 1;
                    c3wEvalFeedback.textContent = "Assessment mismatch. Check what this witness personally handled versus what neither witness can confirm.";
                    c3wEvalFeedback.className = "status false-feedback";
                }
            });
        }

        if (finishWitness003) {
            finishWitness003.addEventListener("click", () => {
                route003Items[3].className = "done";
                route003Items[4].className = "current";
                if (witnessRoom003Screen) witnessRoom003Screen.hidden = true;
                if (aiCentre003Screen) aiCentre003Screen.hidden = false;
                window.scrollTo(0, 0);
                initCase003AiCentre();
            });
        }

        case003WitnessRoomInitialized = true;
    }

    renderCase003WitnessConsole(activeWitnessC3Key);
    updateCase003WitnessProgress();
}

/* ---------- Case 003: Stage 3 - AI Analysis Centre ---------- */
const aiCentre003Screen = document.getElementById("aiCentre003");

const case003AiStatements = [
    {
        id: "c3_ai_stmt1",
        code: "STATEMENT 01 // DOCUMENT & ARCHIVE COMPARISON",
        shortTitle: "Version A has Paragraph 2 (Oct 14); Version B (Oct 15) omits it and is archived live",
        statement: "\"Comparison of the Case 003 files shows Version A (dated October 14, 2026) contains Paragraph 2 on replacement shuttles and waived penalty fares, while Version B (dated October 15, 2026) omits Paragraph 2 and is indexed in Archive Entry #ARC-2026-088 as the live published notice.\"",
        confidenceLabel: "AI OUTPUT // DOCUMENT COMPARISON",
        caveatNote: "Verify directly against Exhibit 01 (Version A), Exhibit 02 (Version B), Publication Timeline, and Archive Entry #ARC-2026-088.",
        correctLabel: "supported",
        evidenceOptions: [
            { value: "", text: "-- Select Case 003 evidence behind your classification --" },
            { value: "c3_ev_docs_archive", text: "Version A & Version B comparison, Publication Timeline (06:10 AM), and Archive Entry #ARC-2026-088." },
            { value: "c3_ev_nadia_chat", text: "Nadia Patel's commuter chat messages alone." },
            { value: "c3_ev_unverified_depot", text: "Unverified Fleet Depot maintenance logs." }
        ],
        correctEvidence: "c3_ev_docs_archive"
    },
    {
        id: "c3_ai_stmt2",
        code: "STATEMENT 02 // PUBLIC BROADCAST & AUTHORSHIP CLAIM",
        shortTitle: "Version A was officially broadcast live on Oct 14 and deleted by R. Sen and Nadia Patel",
        statement: "\"Archive logs show Version A was officially published to the live public bulletin board on October 14, 2026, and was later deleted by Duty Clerk R. Sen and commuter Nadia Patel.\"",
        confidenceLabel: "AI OUTPUT // CONTRADICTED CLAIM",
        caveatNote: "Check who staged Version A, which version was officially published live, and what Nadia Patel actually did.",
        correctLabel: "contradicted",
        evidenceOptions: [
            { value: "", text: "-- Select Case 003 evidence behind your classification --" },
            { value: "c3_ev_archive_witnesses", text: "Archive Entry #ARC-2026-088 & Timeline (Version A was an unbroadcast superseded staging draft; Version B was published live) plus R. Sen & Nadia Patel testimonies." },
            { value: "c3_ev_rev088_date", text: "Revision Note #REV-088's date adjustment line alone." },
            { value: "c3_ev_p1_text", text: "Paragraph 1's signal calibration window (01:00 AM to 04:30 AM)." }
        ],
        correctEvidence: "c3_ev_archive_witnesses"
    },
    {
        id: "c3_ai_stmt3",
        code: "STATEMENT 03 // HYPOTHESIS A: ROUTINE CORRECTION",
        shortTitle: "Hypothesis A: Routine correction proven by genuine Fleet Depot bus shortage",
        statement: "\"Hypothesis — Routine Correction: Because Revision Note #REV-088 was logged at 05:55 AM before the 06:10 AM release, the edit is proven to be a routine correction caused by a confirmed shortage of overnight Fleet Depot buses.\"",
        confidenceLabel: "AI HYPOTHESIS // UNVERIFIED ASSUMPTION",
        caveatNote: "Careful uncertainty check: Revision Note #REV-088 states the edit awaited Fleet Depot confirmation, but do Case 003 records prove depot buses were unavailable?",
        correctLabel: "unverified",
        evidenceOptions: [
            { value: "", text: "-- Select Case 003 evidence behind your classification --" },
            { value: "c3_ev_rev088_sen_limit", text: "Revision Note #REV-088 & R. Sen's testimony: Confirm the normal pre-release revision slip workflow and stated reason, while actual Fleet Depot bus availability remains unverified." },
            { value: "c3_ev_arc_proves_depot", text: "Archive Entry #ARC-2026-088 contains Fleet Depot vehicle dispatch rosters." },
            { value: "c3_ev_nadia_confirms_depot", text: "Nadia Patel personally inspected the Fleet Depot overnight." }
        ],
        correctEvidence: "c3_ev_rev088_sen_limit"
    },
    {
        id: "c3_ai_stmt4",
        code: "STATEMENT 04 // HYPOTHESIS B: IMPROPER ALTERATION OVERREACH",
        shortTitle: "Hypothesis B: Textual difference & rider accusations prove intentional deception",
        statement: "\"Hypothesis — Improper Alteration: Because Paragraph 2 removed commuter shuttle and fare-waiver benefits and riders accused officials online, the textual difference proves management intentionally altered the record to deceive the public.\"",
        confidenceLabel: "AI HYPOTHESIS // MISLEADING OVERREACH",
        caveatNote: "Careful uncertainty check: Treats real document differences and online accusations as proof of deliberate misconduct.",
        correctLabel: "misleading",
        evidenceOptions: [
            { value: "", text: "-- Select Case 003 evidence behind your classification --" },
            { value: "c3_ev_diff_not_malice", text: "Exhibits 01–05 & Witness Limits: Document differences and Nadia Patel's forwarded screenshot show an edit occurred, but neither records nor witnesses establish malicious intent." },
            { value: "c3_ev_confession_proven", text: "R. Sen confessed on the record that management ordered a cover-up." },
            { value: "c3_ev_v1_v2_identical", text: "Version A and Version B contain identical dates and paragraphs." }
        ],
        correctEvidence: "c3_ev_diff_not_malice"
    }
];

let c3AiSummaryReviewed = false;
let activeC3AiStatementId = null;
let auditedC3AiIds = new Set();
let savedC3AiAudits = {};
let case003AiInitialized = false;

const c3AiSummaryBadge = document.getElementById("c3AiSummaryBadge");
const c3AcknowledgeAiBtn = document.getElementById("c3AcknowledgeAiBtn");
const c3AiAuditedCount = document.getElementById("c3AiAuditedCount");
const c3AiStatementList = document.getElementById("c3AiStatementList");
const c3AiResponseBox = document.getElementById("c3AiResponseBox");
const c3AiAuditInstruction = document.getElementById("c3AiAuditInstruction");
const c3AiLabelSelect = document.getElementById("c3AiLabelSelect");
const c3AiEvidenceSelect = document.getElementById("c3AiEvidenceSelect");
const c3SubmitAiAuditBtn = document.getElementById("c3SubmitAiAuditBtn");
const c3AiAuditFeedback = document.getElementById("c3AiAuditFeedback");

const c3AiCheckSummary = document.getElementById("c3AiCheckSummary");
const c3AiCheckAudited = document.getElementById("c3AiCheckAudited");
const c3AiCheckUncertainty = document.getElementById("c3AiCheckUncertainty");
const c3AiCentreStatus = document.getElementById("c3AiCentreStatus");
const finishAiCentre003 = document.getElementById("finishAiCentre003");

function updateCase003AiProgress() {
    if (c3AiAuditedCount) {
        c3AiAuditedCount.textContent = `Statements audited: ${auditedC3AiIds.size} / ${case003AiStatements.length}`;
    }

    if (c3AiSummaryReviewed && c3AiCheckSummary) {
        c3AiCheckSummary.textContent = "✓ AI comparison & hypotheses reviewed";
        c3AiCheckSummary.classList.add("done");
    }

    if (auditedC3AiIds.size === case003AiStatements.length && c3AiCheckAudited) {
        c3AiCheckAudited.textContent = "✓ 4 AI statements classified with evidence";
        c3AiCheckAudited.classList.add("done");
    }

    const uncertaintyChecked = auditedC3AiIds.has("c3_ai_stmt3") && auditedC3AiIds.has("c3_ai_stmt4");
    if (uncertaintyChecked && c3AiCheckUncertainty) {
        c3AiCheckUncertainty.textContent = "✓ Unverified hypotheses separated from proven facts";
        c3AiCheckUncertainty.classList.add("done");
    }

    if (c3AiSummaryReviewed && auditedC3AiIds.size === case003AiStatements.length) {
        if (c3AiCentreStatus) {
            c3AiCentreStatus.textContent = "Case 003 AI Analysis Centre complete! Verdict Room unlocked.";
            c3AiCentreStatus.className = "status true-feedback";
        }
        if (finishAiCentre003) {
            finishAiCentre003.hidden = false;
            finishAiCentre003.disabled = false;
        }
    }
}

function renderCase003AiStatements() {
    if (!c3AiStatementList) return;
    c3AiStatementList.innerHTML = "";

    case003AiStatements.forEach(item => {
        const btn = document.createElement("button");
        btn.type = "button";
        const isSelected = item.id === activeC3AiStatementId;
        const isAudited = auditedC3AiIds.has(item.id);
        btn.className = "ai-prompt-btn card-3d" + (isSelected ? " is-selected" : "") + (isAudited ? " is-audited" : "");

        const statusLabel = isAudited
            ? `Labeled: ${item.correctLabel.toUpperCase()} ✓`
            : "Inspect & Classify";

        btn.innerHTML = `
            <div class="ai-prompt-meta">
                <span class="case-code">${item.code}</span>
                <span class="artifact-badge ${isAudited ? "verified" : "pending"}">${statusLabel}</span>
            </div>
            <span class="ai-prompt-text">${item.shortTitle}</span>
        `;

        btn.addEventListener("click", () => {
            activeC3AiStatementId = item.id;
            renderCase003AiStatements();
            renderCase003AiInspector(item.id);
        });

        c3AiStatementList.appendChild(btn);
    });
}

function renderCase003AiInspector(statementId) {
    const item = case003AiStatements.find(s => s.id === statementId);
    if (!item) {
        if (c3AiResponseBox) {
            c3AiResponseBox.innerHTML = `<p class="clue-readout-label">Select an AI statement on the left to inspect its claim and audit controls.</p>`;
        }
        if (c3AiLabelSelect) c3AiLabelSelect.disabled = true;
        if (c3AiEvidenceSelect) c3AiEvidenceSelect.disabled = true;
        if (c3SubmitAiAuditBtn) c3SubmitAiAuditBtn.disabled = true;
        return;
    }

    if (c3AiResponseBox) {
        c3AiResponseBox.innerHTML = `
            <div class="ai-bubble-header">
                <span>BUREAU AI ASSISTANT // CASE 003 ANALYSIS</span>
                <span class="ai-confidence-tag">${item.confidenceLabel}</span>
            </div>
            <blockquote>${item.statement}</blockquote>
            <p class="c2-confidence-caveat"><strong>Assistant Boundary:</strong> ${item.caveatNote}</p>
        `;
    }

    if (c3AiEvidenceSelect) {
        c3AiEvidenceSelect.innerHTML = "";
        item.evidenceOptions.forEach(opt => {
            const option = document.createElement("option");
            option.value = opt.value;
            option.textContent = opt.text;
            c3AiEvidenceSelect.appendChild(option);
        });
    }

    if (c3AiLabelSelect) c3AiLabelSelect.disabled = false;
    if (c3AiEvidenceSelect) c3AiEvidenceSelect.disabled = false;
    if (c3SubmitAiAuditBtn) c3SubmitAiAuditBtn.disabled = false;

    if (auditedC3AiIds.has(statementId) && savedC3AiAudits[statementId]) {
        if (c3AiLabelSelect) c3AiLabelSelect.value = savedC3AiAudits[statementId].label;
        if (c3AiEvidenceSelect) c3AiEvidenceSelect.value = savedC3AiAudits[statementId].evidence;
        if (c3AiAuditInstruction) c3AiAuditInstruction.textContent = "Classification and supporting Case 003 evidence verified.";
        if (c3AiAuditFeedback) {
            c3AiAuditFeedback.textContent = "Statement audit verified and logged to Case 003.";
            c3AiAuditFeedback.className = "status true-feedback";
        }
    } else {
        if (c3AiLabelSelect) c3AiLabelSelect.value = "";
        if (c3AiAuditInstruction) {
            c3AiAuditInstruction.textContent = "Reward careful uncertainty: classify the statement and select the Case 003 evidence behind your ruling.";
        }
        if (c3AiAuditFeedback) {
            c3AiAuditFeedback.textContent = "";
            c3AiAuditFeedback.className = "status";
        }
    }
}

function initCase003AiCentre() {
    if (!case003AiInitialized) {
        if (c3AcknowledgeAiBtn) {
            c3AcknowledgeAiBtn.addEventListener("click", () => {
                c3AiSummaryReviewed = true;
                if (c3AiSummaryBadge) {
                    c3AiSummaryBadge.textContent = "Reviewed ✓";
                    c3AiSummaryBadge.className = "artifact-badge verified";
                }
                c3AcknowledgeAiBtn.disabled = true;
                c3AcknowledgeAiBtn.textContent = "AI Comparison Acknowledged ✓";
                if (!activeC3AiStatementId && case003AiStatements.length > 0) {
                    activeC3AiStatementId = case003AiStatements[0].id;
                    renderCase003AiStatements();
                    renderCase003AiInspector(activeC3AiStatementId);
                }
                updateCase003AiProgress();
            });
        }

        if (c3SubmitAiAuditBtn) {
            c3SubmitAiAuditBtn.addEventListener("click", () => {
                const item = case003AiStatements.find(s => s.id === activeC3AiStatementId);
                if (!item) return;

                const chosenLabel = c3AiLabelSelect.value;
                const chosenEvidence = c3AiEvidenceSelect.value;

                if (!chosenLabel || !chosenEvidence) {
                    c3AiAuditFeedback.textContent = "Select both a classification label (Supported, Contradicted, Unverified, or Misleading) and the supporting Case 003 evidence.";
                    c3AiAuditFeedback.className = "status false-feedback";
                    return;
                }

                if (chosenLabel !== item.correctLabel || chosenEvidence !== item.correctEvidence) {
                    case003Telemetry.aiAuditMistakes += 1;
                    c3AiAuditFeedback.textContent = "Audit mismatch. Treat explanatory hypotheses with careful uncertainty and match each statement to existing Case 003 records.";
                    c3AiAuditFeedback.className = "status false-feedback";
                    return;
                }

                auditedC3AiIds.add(item.id);
                savedC3AiAudits[item.id] = { label: chosenLabel, evidence: chosenEvidence };

                c3AiAuditInstruction.textContent = "Classification and supporting Case 003 evidence verified.";
                c3AiAuditFeedback.textContent = "Statement audit verified and logged to Case 003.";
                c3AiAuditFeedback.className = "status true-feedback";

                renderCase003AiStatements();
                updateCase003AiProgress();
            });
        }

        if (finishAiCentre003) {
            finishAiCentre003.addEventListener("click", () => {
                route003Items[4].className = "done";
                route003Items[5].className = "current";
                if (aiCentre003Screen) aiCentre003Screen.hidden = true;
                if (verdictRoom003Screen) verdictRoom003Screen.hidden = false;
                window.scrollTo(0, 0);
                renderCase003VerdictRoom();
            });
        }

        case003AiInitialized = true;
    }

    renderCase003AiStatements();
    renderCase003AiInspector(activeC3AiStatementId);
    updateCase003AiProgress();
}

/* ---------- Case 003: Stage 4 - Verdict Room & Completion Screen ---------- */
const verdictRoom003Screen = document.getElementById("verdictRoom003");
const completion003Screen = document.getElementById("completion003");

const case003VerdictClaims = [
    {
        id: "c3_v_pub",
        code: "DETERMINATION 01 // SUPPORTED PUBLICATION RECORD",
        claimText: "\"Version B (dated October 15, 2026, without Paragraph 2) is the official version supported by the publication record, whereas Version A (dated October 14, 2026) was an unbroadcast internal staging draft.\"",
        correctLabel: "supported",
        evidenceKeywords: [
            "archive", "arc-2026-088", "timeline", "06:10", "version b", "version a",
            "staging", "superseded", "sen", "r. sen", "exhibit 03", "exhibit 05", "record 01", "record 03"
        ],
        placeholder: "e.g., Archive Entry #ARC-2026-088 and the Publication Timeline confirm Version B was published live at 06:10 AM, while Clerk R. Sen staged Version A as an unbroadcast preview draft.",
        hintLabel: "Cite Archive Entry #ARC-2026-088, the Publication Timeline (06:10 AM), or Duty Clerk R. Sen."
    },
    {
        id: "c3_v_exp",
        code: "DETERMINATION 02 // WHETHER CHANGES ARE EXPLAINED",
        claimText: "\"The edits between Version A and Version B are completely unexplained—no official record documents when or why the date changed and Paragraph 2 was removed.\"",
        correctLabel: "contradicted",
        evidenceKeywords: [
            "rev-088", "revision", "05:55", "kael", "m. kael", "timeline", "sen",
            "morning", "fleet depot", "depot", "exhibit 03", "exhibit 04", "record 02", "stated"
        ],
        placeholder: "e.g., Revision Note #REV-088 (logged at 05:55 AM by M. Kael) and Clerk R. Sen's workflow testimony explain the pre-release date update and removal of Paragraph 2 pending Fleet Depot confirmation.",
        hintLabel: "Cite Revision Note #REV-088 (05:55 AM, M. Kael), the Publication Timeline, or R. Sen's workflow testimony."
    },
    {
        id: "c3_v_misconduct",
        code: "DETERMINATION 03 // INTENTIONAL WRONGDOING CLAIM",
        claimText: "\"Transit officials committed intentional wrongdoing and deliberately deceived commuters when removing Paragraph 2 from Notice #MT-2026-088.\"",
        correctLabel: "unverified",
        evidenceKeywords: [
            "rev-088", "revision", "fleet depot", "depot", "sen", "nadia", "patel",
            "motive", "intent", "prove", "proof", "confirm", "unknown", "unverified", "archive", "timeline"
        ],
        placeholder: "e.g., While Revision Note #REV-088 states Paragraph 2 awaited Fleet Depot confirmation, neither the records nor R. Sen and Nadia Patel can confirm depot bus availability or prove intentional wrongdoing.",
        hintLabel: "Explain why neither #REV-088, #ARC-2026-088, nor witnesses R. Sen and Nadia Patel prove intentional wrongdoing."
    },
    {
        id: "c3_v_framing",
        code: "DETERMINATION 04 // TREATING DIFFERENCES AS AUTOMATIC PROOF",
        claimText: "\"Because Version A and Version B differ and riders circulated screenshots accusing officials online, the textual difference automatically proves deliberate misconduct.\"",
        correctLabel: "misleading",
        evidenceKeywords: [
            "version a", "version b", "rev-088", "arc-2026-088", "nadia", "patel", "sen",
            "difference", "staging", "screenshot", "accusation", "proof", "automatic", "motive", "timeline"
        ],
        placeholder: "e.g., Combining real document differences (Version A vs. Version B) with Nadia Patel's forwarded chat screenshot to claim automatic proof of misconduct ignores #ARC-2026-088 and #REV-088.",
        hintLabel: "Cite how real document differences and online accusations are used to imply unproven misconduct despite #ARC-2026-088 and #REV-088."
    }
];

let verdict003VerifiedIds = new Set();

const c3VerdictClaimsContainer = document.getElementById("c3VerdictClaimsContainer");
const c3VerdictProgressCount = document.getElementById("c3VerdictProgressCount");
const c3SubmitVerdictBtn = document.getElementById("c3SubmitVerdictBtn");
const c3VerdictFeedback = document.getElementById("c3VerdictFeedback");
const c3vCheckPub = document.getElementById("c3vCheckPub");
const c3vCheckExplained = document.getElementById("c3vCheckExplained");
const c3vCheckMisconduct = document.getElementById("c3vCheckMisconduct");
const c3VerdictFooterStatus = document.getElementById("c3VerdictFooterStatus");
const c3OpenCompletionBtn = document.getElementById("c3OpenCompletionBtn");

const c3AirTotalScoreEl = document.getElementById("c3AirTotalScore");
const c3AirOverallImpactEl = document.getElementById("c3AirOverallImpact");
const c3ScoreAccountabilityEl = document.getElementById("c3ScoreAccountability");
const c3ScoreIntegrityEl = document.getElementById("c3ScoreIntegrity");
const c3ScoreResponsibilityEl = document.getElementById("c3ScoreResponsibility");
const c3NoteAccountabilityEl = document.getElementById("c3NoteAccountability");
const c3NoteIntegrityEl = document.getElementById("c3NoteIntegrity");
const c3NoteResponsibilityEl = document.getElementById("c3NoteResponsibility");
const c3VerdictSummaryListEl = document.getElementById("c3VerdictSummaryList");
const c3ReturnToCasesBtn = document.getElementById("c3ReturnToCasesBtn");
const c3RestartCaseBtn = document.getElementById("c3RestartCaseBtn");

function buildCase003VerdictCardHtml(item) {
    return `
        <article class="c2-claim-row card-3d" id="c3-verdict-card-${item.id}">
            <div class="c2-claim-head">
                <span class="case-code">${item.code}</span>
                <span class="artifact-badge pending" id="c3-vbadge-${item.id}">Pending Ruling</span>
            </div>
            <p class="c2-claim-quote">${item.claimText}</p>
            <div class="c2-claim-fields" style="grid-template-columns: 1fr;">
                <div>
                    <label class="field-label" for="c3-vlabel-${item.id}">1. Classification Label:</label>
                    <select id="c3-vlabel-${item.id}" class="forensic-select">
                        <option value="">-- Select classification label --</option>
                        <option value="supported">Supported — Directly backed by verified Case 003 records</option>
                        <option value="contradicted">Contradicted — Directly refuted by verified Case 003 records</option>
                        <option value="unverified">Unverified — Cannot be proven or disproven from available Case 003 evidence</option>
                        <option value="misleading">Misleading — Treats document differences or accusations as proof of an unproven claim</option>
                    </select>
                </div>
                <div>
                    <label class="field-label" for="c3-vreason-${item.id}">2. Short Evidence-Based Explanation (Required):</label>
                    <textarea id="c3-vreason-${item.id}" class="forensic-textarea" rows="2" placeholder="${item.placeholder}"></textarea>
                    <p class="c2-verdict-hint">${item.hintLabel}</p>
                </div>
            </div>
            <p class="c2-verdict-item-feedback" id="c3-vmsg-${item.id}" role="status"></p>
        </article>
    `;
}

function updateCase003VerdictProgress() {
    if (c3VerdictProgressCount) {
        c3VerdictProgressCount.textContent = `Decisions verified: ${verdict003VerifiedIds.size} / 4`;
    }

    if (verdict003VerifiedIds.has("c3_v_pub") && c3vCheckPub) {
        c3vCheckPub.textContent = "✓ Official published version determined";
        c3vCheckPub.classList.add("done");
    }
    if (verdict003VerifiedIds.has("c3_v_exp") && c3vCheckExplained) {
        c3vCheckExplained.textContent = "✓ Revision record explanation evaluated";
        c3vCheckExplained.classList.add("done");
    }
    if (verdict003VerifiedIds.has("c3_v_misconduct") && verdict003VerifiedIds.has("c3_v_framing") && c3vCheckMisconduct) {
        c3vCheckMisconduct.textContent = "✓ Intentional wrongdoing claim bounded by evidence";
        c3vCheckMisconduct.classList.add("done");
    }
}

function computeCase003AirScores() {
    // Weights: Accountability 25, Integrity 35, Responsibility 40 (Total = 100)
    const intakeDiligence = Math.min(collectedEvidence003.size, 5) / 5; // 5 pts
    const recordsDiligence = Math.min(openedRecords003.size, 3) / 3; // 4 pts
    const witnessDiligence = Math.min(askedQuestionsC3.sen.size + askedQuestionsC3.nadia.size, 6) / 6; // 6 pts
    const aiDiligence = c3AiSummaryReviewed ? 1 : 0; // 3 pts
    const verdictDiligence = Math.min(verdict003VerifiedIds.size, 4) / 4; // 7 pts

    const accountability = Math.round(
        intakeDiligence * 5 +
        recordsDiligence * 4 +
        witnessDiligence * 6 +
        aiDiligence * 3 +
        verdictDiligence * 7
    );

    const totalIntegrityMistakes =
        case003Telemetry.labMistakes +
        case003Telemetry.witnessMistakes +
        case003Telemetry.verdictMistakes;
    const integrity = Math.max(0, Math.min(35, 35 - totalIntegrityMistakes * 2));

    const totalResponsibilityMistakes =
        case003Telemetry.aiAuditMistakes +
        case003Telemetry.verdictMistakes +
        case003Telemetry.reasonAttempts;
    const responsibility = Math.max(0, Math.min(40, 40 - totalResponsibilityMistakes * 2));

    const total = accountability + integrity + responsibility;

    return {
        total,
        accountability,
        integrity,
        responsibility,
        totalIntegrityMistakes,
        totalResponsibilityMistakes
    };
}

function markCase003CompleteOnSelectionScreen() {
    case003Telemetry.completed = true;
    const case003Card = document.querySelector('.case-card[data-case="003"]');
    if (!case003Card) return;

    case003Card.classList.add("is-completed");
    const statusPill = case003Card.querySelector(".case-status");
    if (statusPill) {
        statusPill.textContent = "Completed ✓";
        statusPill.className = "case-status status-completed";
    }
    const metaValues = case003Card.querySelectorAll(".case-meta dd");
    if (metaValues && metaValues[1]) {
        metaValues[1].textContent = "Completed // AIR Scored";
    }
    const launchBtn = case003Card.querySelector('[data-launch-case="003"]');
    if (launchBtn) {
        launchBtn.textContent = "Replay Case 003 (Completed ✓)";
    }
}

function renderCase003CompletionScreen() {
    if (route003Items && route003Items[5]) {
        route003Items[5].className = "done";
    }
    markCase003CompleteOnSelectionScreen();

    const scores = computeCase003AirScores();

    if (c3AirTotalScoreEl) c3AirTotalScoreEl.textContent = scores.total;
    if (c3ScoreAccountabilityEl) c3ScoreAccountabilityEl.textContent = `${scores.accountability} / 25`;
    if (c3ScoreIntegrityEl) c3ScoreIntegrityEl.textContent = `${scores.integrity} / 35`;
    if (c3ScoreResponsibilityEl) c3ScoreResponsibilityEl.textContent = `${scores.responsibility} / 40`;

    const trophyWrap = document.getElementById("c3TrophyWrap");
    const trophySvg = document.getElementById("c3TrophySvg");
    if (trophyWrap && trophySvg) {
        let accent = "#facc15";
        let border = "rgba(250, 204, 21, 0.45)";
        if (scores.total < 75) {
            accent = "#d97706";
            border = "rgba(217, 119, 6, 0.45)";
        } else if (scores.total < 90) {
            accent = "#cbd5e1";
            border = "rgba(203, 213, 225, 0.45)";
        }
        trophyWrap.style.borderColor = border;
        trophySvg.querySelectorAll("[stroke]").forEach(el => el.setAttribute("stroke", accent));
        trophySvg.querySelectorAll("polygon").forEach(el => el.setAttribute("fill", accent));
    }

    if (c3AirOverallImpactEl) {
        c3AirOverallImpactEl.textContent =
            scores.total === 100
                ? "Full 100/100 AIR score: You verified all documentary records, treated AI explanations as hypotheses rather than proof, and avoided treating an edit as automatic proof of misconduct."
                : `Your AIR score reflects thorough evidence verification (${scores.accountability}/25), uncertainty discipline (${scores.integrity}/35), and proportionate communication (${scores.responsibility}/40) across Case 003.`;
    }

    if (c3NoteAccountabilityEl) {
        c3NoteAccountabilityEl.textContent =
            `Evidence Use (${scores.accountability}/25): Logged ${collectedEvidence003.size}/5 Case 003 exhibits, opened ${openedRecords003.size}/3 corroborating records, asked ${askedQuestionsC3.sen.size + askedQuestionsC3.nadia.size}/6 witness questions, and grounded all 4 verdict rulings in specific records.`;
    }

    if (c3NoteIntegrityEl) {
        c3NoteIntegrityEl.textContent =
            scores.totalIntegrityMistakes === 0
                ? `Uncertainty Handling (${scores.integrity}/35): Zero classification errors—you confirmed Version B's live archive status and Revision Note #REV-088 while keeping unverified depot availability and official motive open.`
                : `Uncertainty Handling (${scores.integrity}/35): Accurately separated Supported, Contradicted, Unverified, and Misleading determinations with ${scores.totalIntegrityMistakes} earlier classification revision${scores.totalIntegrityMistakes > 1 ? "s" : ""} deducted.`;
    }

    if (c3NoteResponsibilityEl) {
        c3NoteResponsibilityEl.textContent =
            scores.totalResponsibilityMistakes === 0
                ? `Responsible Communication (${scores.responsibility}/40): Audited all AI hypotheses without guessing intent, rejected treating document differences as automatic proof of malice, and wrote clear evidence-based explanations.`
                : `Responsible Communication (${scores.responsibility}/40): Evaluated AI hypotheses and justified every final verdict with cited Case 003 evidence (${scores.totalResponsibilityMistakes} audit/rationale revision${scores.totalResponsibilityMistakes > 1 ? "s" : ""} deducted).`;
    }

    if (c3VerdictSummaryListEl) {
        c3VerdictSummaryListEl.innerHTML = "";
        case003VerdictClaims.forEach(item => {
            const reasonEl = document.getElementById(`c3-vreason-${item.id}`);
            const userReason = reasonEl ? reasonEl.value.trim() : "";
            const li = document.createElement("li");
            li.innerHTML = `
                <strong>${item.code} — LABELED: ${item.correctLabel.toUpperCase()}</strong>
                <span>${item.claimText}</span><br>
                <em style="color: #a8cce5; font-size: 14px;">Your Evidence Explanation: "${userReason}"</em>
            `;
            c3VerdictSummaryListEl.appendChild(li);
        });
    }
}

function renderCase003VerdictRoom() {
    applyAdminBypassPerks();
    if (c3VerdictClaimsContainer && !c3VerdictClaimsContainer.innerHTML.trim()) {
        c3VerdictClaimsContainer.innerHTML = case003VerdictClaims
            .map(item => buildCase003VerdictCardHtml(item))
            .join("");
    }
    updateCase003VerdictProgress();
}

if (c3SubmitVerdictBtn) {
    c3SubmitVerdictBtn.addEventListener("click", () => {
        let allPassed = true;

        case003VerdictClaims.forEach(item => {
            const labelEl = document.getElementById(`c3-vlabel-${item.id}`);
            const reasonEl = document.getElementById(`c3-vreason-${item.id}`);
            const badgeEl = document.getElementById(`c3-vbadge-${item.id}`);
            const msgEl = document.getElementById(`c3-vmsg-${item.id}`);
            const cardEl = document.getElementById(`c3-verdict-card-${item.id}`);

            if (!labelEl || !reasonEl) return;

            const chosenLabel = labelEl.value;
            const reasonCheck = validateEvidenceReason(reasonEl.value, item.evidenceKeywords);

            if (!chosenLabel) {
                allPassed = false;
                if (msgEl) {
                    msgEl.textContent = "Select a classification label (Supported, Contradicted, Unverified, or Misleading).";
                    msgEl.className = "c2-verdict-item-feedback is-err";
                }
                return;
            }

            if (chosenLabel !== item.correctLabel) {
                allPassed = false;
                if (!verdict003VerifiedIds.has(item.id)) {
                    case003Telemetry.verdictMistakes += 1;
                }
                if (badgeEl) {
                    badgeEl.textContent = "Needs Review";
                    badgeEl.className = "artifact-badge pending";
                }
                if (cardEl) cardEl.classList.remove("is-verified");
                if (msgEl) {
                    msgEl.textContent = "Label mismatch: Check whether the claim is backed by the publication record, refuted by #REV-088, unprovable from available records, or treating an edit as automatic proof of misconduct.";
                    msgEl.className = "c2-verdict-item-feedback is-err";
                }
                return;
            }

            if (!reasonCheck.ok) {
                allPassed = false;
                if (!verdict003VerifiedIds.has(item.id)) {
                    case003Telemetry.reasonAttempts += 1;
                }
                if (badgeEl) {
                    badgeEl.textContent = "Explanation Needed";
                    badgeEl.className = "artifact-badge pending";
                }
                if (cardEl) cardEl.classList.remove("is-verified");
                if (msgEl) {
                    msgEl.textContent = reasonCheck.msg;
                    msgEl.className = "c2-verdict-item-feedback is-err";
                }
                return;
            }

            verdict003VerifiedIds.add(item.id);
            if (badgeEl) {
                badgeEl.textContent = `${item.correctLabel.toUpperCase()} ✓`;
                badgeEl.className = "artifact-badge verified";
            }
            if (cardEl) cardEl.classList.add("is-verified");
            if (msgEl) {
                msgEl.textContent = reasonCheck.msg;
                msgEl.className = "c2-verdict-item-feedback is-ok";
            }
        });

        updateCase003VerdictProgress();

        if (allPassed && verdict003VerifiedIds.size === 4) {
            if (c3VerdictFeedback) {
                c3VerdictFeedback.textContent = "All Case 003 rulings and evidence explanations verified! Case Completion Screen unlocked.";
                c3VerdictFeedback.className = "status true-feedback";
            }
            if (c3VerdictFooterStatus) {
                c3VerdictFooterStatus.textContent = "Case 003 Verdict verified. Proceed to the Case Completion Screen to view your AIR score.";
            }
            if (c3OpenCompletionBtn) {
                c3OpenCompletionBtn.hidden = false;
                c3OpenCompletionBtn.disabled = false;
            }
            if (verdictRoom003Screen) verdictRoom003Screen.hidden = true;
            if (completion003Screen) completion003Screen.hidden = false;
            window.scrollTo(0, 0);
            renderCase003CompletionScreen();
        } else if (c3VerdictFeedback) {
            c3VerdictFeedback.textContent = "Review the highlighted items above. Each determination requires the accurate label and a short evidence-based explanation.";
            c3VerdictFeedback.className = "status false-feedback";
        }
    });
}

if (c3OpenCompletionBtn) {
    c3OpenCompletionBtn.addEventListener("click", () => {
        if (verdictRoom003Screen) verdictRoom003Screen.hidden = true;
        if (completion003Screen) completion003Screen.hidden = false;
        window.scrollTo(0, 0);
        renderCase003CompletionScreen();
    });
}

function resetAllCase003State() {
    collectedEvidence003.clear();
    c3CollectButtons.forEach((btn, i) => {
        btn.disabled = false;
        const labels = [
            "Log Exhibit 01 (Version A)",
            "Log Exhibit 02 (Version B)",
            "Log Exhibit 03 (Timeline)",
            "Log Exhibit 04 (Revision Note)",
            "Log Exhibit 05 (Archive Entry)"
        ];
        btn.textContent = labels[i] || `Log Exhibit 0${i + 1}`;
    });
    if (evidenceCount003) evidenceCount003.textContent = "Case 003 evidence logged: 0 / 5";
    if (newsStatus003) newsStatus003.textContent = "Review and log all five Case 003 evidence records to proceed to the Evidence Laboratory.";
    if (finishIntake003) finishIntake003.hidden = true;

    openedRecords003.clear();
    connectedChanges003.clear();
    verifiedSeparation003.clear();
    activeRecordKey003 = "timeline";
    ["timeline", "revision", "archive"].forEach((k, idx) => {
        const st = document.getElementById(`c3RecState-${k}`);
        if (st) st.textContent = idx === 0 ? "Opened ✓" : "Click to open";
    });
    if (c3CheckRecords) {
        c3CheckRecords.textContent = "○ 3 Corroborating records opened";
        c3CheckRecords.classList.remove("done");
    }
    if (c3CheckConnections) {
        c3CheckConnections.textContent = "○ 4 Observed changes connected to records";
        c3CheckConnections.classList.remove("done");
    }
    if (c3CheckSeparation) {
        c3CheckSeparation.textContent = "○ 4 Evidentiary boundaries clearly separated";
        c3CheckSeparation.classList.remove("done");
    }
    if (c3ConnectionsFeedback) {
        c3ConnectionsFeedback.textContent = "Connect all four observed items to the records above.";
        c3ConnectionsFeedback.className = "status";
    }
    if (c3SeparationFeedback) {
        c3SeparationFeedback.textContent = "Classify all four evidentiary boundaries above.";
        c3SeparationFeedback.className = "status";
    }
    if (c3LabStatus) {
        c3LabStatus.textContent = "Complete the record inspection, change connections, and evidentiary separation to unlock the Witness Room.";
        c3LabStatus.className = "status";
    }
    if (finishLab003) finishLab003.hidden = true;
    renderCase003ChangeConnections();
    renderCase003SeparationMatrix();

    askedQuestionsC3 = { sen: new Set(), nadia: new Set() };
    lastAskedIndexC3 = { sen: null, nadia: null };
    discoveredFactsC3.clear();
    evaluatedWitnessesC3.clear();
    activeWitnessC3Key = "sen";
    ["sen", "nadia"].forEach(wKey => {
        const badge = document.getElementById(`c3wBadge-${wKey}`);
        if (badge) {
            badge.textContent = "Pending";
            badge.className = "artifact-badge pending";
        }
        const tab = document.querySelector(`.c3w-tab[data-c3witness="${wKey}"]`);
        if (tab) tab.classList.remove("is-evaluated");
    });
    if (c3wDiscoveredList) c3wDiscoveredList.innerHTML = "";
    if (c3wEvalFeedback) {
        c3wEvalFeedback.textContent = "";
        c3wEvalFeedback.className = "status";
    }
    if (c3wCheckQuestions) {
        c3wCheckQuestions.textContent = "○ 6 Interview questions asked across both witnesses";
        c3wCheckQuestions.classList.remove("done");
    }
    if (c3wCheckFacts) {
        c3wCheckFacts.textContent = "○ 6 Key facts discovered & logged";
        c3wCheckFacts.classList.remove("done");
    }
    if (c3wCheckEvaluated) {
        c3wCheckEvaluated.textContent = "○ 2 Witness roles & evidentiary limits verified";
        c3wCheckEvaluated.classList.remove("done");
    }
    if (c3wStatus) {
        c3wStatus.textContent = "Ask all questions and evaluate both witnesses to unlock the Case 003 AI Analysis Centre.";
        c3wStatus.className = "status";
    }
    if (finishWitness003) finishWitness003.hidden = true;

    c3AiSummaryReviewed = false;
    activeC3AiStatementId = null;
    auditedC3AiIds.clear();
    savedC3AiAudits = {};
    if (c3AiSummaryBadge) {
        c3AiSummaryBadge.textContent = "Review Required";
        c3AiSummaryBadge.className = "artifact-badge pending";
    }
    if (c3AcknowledgeAiBtn) {
        c3AcknowledgeAiBtn.disabled = false;
        c3AcknowledgeAiBtn.textContent = "Acknowledge AI Comparison & Proceed to Statement Audit";
    }
    if (c3AiCheckSummary) {
        c3AiCheckSummary.textContent = "○ AI comparison & hypotheses reviewed";
        c3AiCheckSummary.classList.remove("done");
    }
    if (c3AiCheckAudited) {
        c3AiCheckAudited.textContent = "○ 4 AI statements classified with evidence";
        c3AiCheckAudited.classList.remove("done");
    }
    if (c3AiCheckUncertainty) {
        c3AiCheckUncertainty.textContent = "○ Unverified hypotheses separated from proven facts";
        c3AiCheckUncertainty.classList.remove("done");
    }
    if (c3AiCentreStatus) {
        c3AiCentreStatus.textContent = "Review the AI comparison and audit all four AI statements to unlock the Case 003 Verdict Room.";
        c3AiCentreStatus.className = "status";
    }
    if (finishAiCentre003) finishAiCentre003.hidden = true;

    verdict003VerifiedIds.clear();
    case003Telemetry.labMistakes = 0;
    case003Telemetry.witnessMistakes = 0;
    case003Telemetry.aiAuditMistakes = 0;
    case003Telemetry.verdictMistakes = 0;
    case003Telemetry.reasonAttempts = 0;

    if (c3VerdictClaimsContainer) c3VerdictClaimsContainer.innerHTML = "";
    if (c3vCheckPub) {
        c3vCheckPub.textContent = "○ Official published version determined";
        c3vCheckPub.classList.remove("done");
    }
    if (c3vCheckExplained) {
        c3vCheckExplained.textContent = "○ Revision record explanation evaluated";
        c3vCheckExplained.classList.remove("done");
    }
    if (c3vCheckMisconduct) {
        c3vCheckMisconduct.textContent = "○ Intentional wrongdoing claim bounded by evidence";
        c3vCheckMisconduct.classList.remove("done");
    }
    if (c3VerdictFeedback) {
        c3VerdictFeedback.textContent = "Classify all four determinations above with short evidence-based explanations.";
        c3VerdictFeedback.className = "status";
    }
    if (c3VerdictFooterStatus) {
        c3VerdictFooterStatus.textContent = "Complete all four verdict decisions to unlock the Case 003 Completion Screen.";
    }
    if (c3OpenCompletionBtn) c3OpenCompletionBtn.hidden = true;

    route003Items.forEach((li, idx) => {
        li.className = idx === 0 ? "current" : "";
    });
}

if (c3ReturnToCasesBtn) {
    c3ReturnToCasesBtn.addEventListener("click", () => {
        const wasCompleted = case003Telemetry.completed;
        resetAllCase003State();
        if (wasCompleted) markCase003CompleteOnSelectionScreen();
        if (verdictRoom003Screen) verdictRoom003Screen.hidden = true;
        if (completion003Screen) completion003Screen.hidden = true;
        casesScreen.hidden = false;
        window.scrollTo(0, 0);
    });
}

if (c3RestartCaseBtn) {
    c3RestartCaseBtn.addEventListener("click", () => {
        resetAllCase003State();
        if (verdictRoom003Screen) verdictRoom003Screen.hidden = true;
        if (completion003Screen) completion003Screen.hidden = true;
        launchCase003();
    });
}

/* ---------- Buttons & Navigation Bindings ---------- */
if (startButton) {
    startButton.addEventListener("click", () => {
        if (investigatorNameInput) {
            const rawName = investigatorNameInput.value.trim();
            if (!rawName) {
                if (nameGateError) {
                    nameGateError.textContent = "Please enter your investigator name before starting.";
                    nameGateError.hidden = false;
                }
                investigatorNameInput.focus();
                return;
            }
            if (nameGateError) nameGateError.hidden = true;
            investigatorName = rawName;
            isAdminBypass = rawName === "AdminPSBBTest";
            if (isAdminBypass) {
                applyAdminBypassPerks();
            } else if (adminTestJumpBar) {
                adminTestJumpBar.hidden = true;
            }
        }

        stopDemo();
        introEl.hidden = true;
        casesScreen.hidden = false;
        closeCasePreview();
        window.scrollTo(0, 0);
        const firstLaunchBtn = document.querySelector("[data-launch-case]");
        if (firstLaunchBtn) firstLaunchBtn.focus();
    });
}

if (backToIntroButton) {
    backToIntroButton.addEventListener("click", () => {
        closeCasePreview();
        casesScreen.hidden = true;
        introEl.hidden = false;
        window.scrollTo(0, 0);
        alignGrid();
        runDemo();
        startButton.focus();
    });
}

previewCaseButtons.forEach(button => {
    button.addEventListener("click", () => {
        const caseId = button.dataset.previewCase;
        openCasePreview(caseId);
    });
});

if (closePreviewButton) {
    closePreviewButton.addEventListener("click", () => {
        closeCasePreview();
    });
}

launchCaseButtons.forEach(button => {
    button.addEventListener("click", () => {
        const caseId = button.dataset.launchCase;
        if (caseId === "001") {
            launchCase001();
        } else if (caseId === "002") {
            launchCase002();
        } else if (caseId === "003") {
            launchCase003();
        }
    });
});

if (nextBeat) {
    nextBeat.addEventListener("click", () => {
        if (beat < beats.length - 1) {
            beat++;
            showBeat();
        }
    });
}

/* ---------- Case 001: Digital Newsroom ---------- */
const newsroom = document.getElementById("newsroom");
const collectButtons = document.querySelectorAll(".collect-btn:not(.case002-collect-btn)");
const evidenceCount = document.getElementById("evidenceCount");
const newsStatus = document.getElementById("newsStatus");
const finishNewsroom = document.getElementById("finishNewsroom");

let collectedEvidence = new Set();

if (acceptCase) {
    acceptCase.addEventListener("click", () => {
        hq.hidden = true;
        newsroom.hidden = false;

        routeItems[0].className = "done";
        routeItems[1].className = "current";

        logTelemetryEvent("STOP 01 // HQ", "Accepted Case 001 investigation mandate.");
        window.scrollTo(0, 0);
    });
}

collectButtons.forEach(button => {
    button.addEventListener("click", () => {
        const id = button.dataset.evidence;

        if (collectedEvidence.has(id)) return;

        collectedEvidence.add(id);
        investigationTelemetry.newsExhibitsCollected = collectedEvidence.size;
        logTelemetryEvent("STOP 02 // NEWSROOM", `Collected digital exhibit #${Number(id) + 1} for intake verification.`);

        button.disabled = true;
        button.textContent = "Evidence collected ✓";

        evidenceCount.textContent = `Evidence collected: ${collectedEvidence.size} / 3`;

        if (collectedEvidence.size === 3) {
            newsStatus.textContent = "All exhibits collected. You are ready to proceed.";
            finishNewsroom.hidden = false;
        } else {
            newsStatus.textContent = "Good work. Continue examining the remaining exhibits.";
        }
    });
});

if (finishNewsroom) {
    finishNewsroom.addEventListener("click", () => {
        routeItems[1].className = "done";
        routeItems[2].className = "current";

        newsroom.hidden = true;
        labScreen.hidden = false;
        window.scrollTo(0, 0);
        initEvidenceLab();
    });
}

/* ---------- Case 001: Stage 1: Evidence Laboratory ---------- */
const labScreen = document.getElementById("lab");

const newsroomClueDetails = [
    {
        code: "CLUE A // SOCIAL MEDIA",
        title: "The Viral Post",
        summary: "\"BREAKING: City officials deliberately deleted an emergency warning! Share before this disappears!\"",
        labNote: "Lab intake note: Viral post relies on a cropped screenshot with no link to the city feed archive."
    },
    {
        code: "CLUE B // NEWS REPORT",
        title: "The Online Article",
        summary: "\"Residents question the disappearance of an emergency announcement...\"",
        labNote: "Lab intake note: Secondary coverage quotes social media reaction rather than official server logs."
    },
    {
        code: "CLUE C // SOURCE CHECK",
        title: "The Missing Original",
        summary: "Original announcement not located on the public front page; publication record requested from municipal archives.",
        labNote: "Lab intake note: Server ledger and internal document revisions have now arrived for forensic comparison."
    }
];

const labArtifacts = {
    screenshot: {
        code: "ITEM 01 // IMAGE CAPTURE",
        title: "Original Viral Screenshot",
        viewerHtml: `
            <div class="mock-screen">
                <div class="mock-screen-bar">
                    <span>AETHER CIVIC FEED // CAPTURE 18:14</span>
                    <span>RESOLUTION: CROPPED (640×310)</span>
                </div>
                <div class="mock-alert-banner">
                    <strong>EMERGENCY NOTICE [SECTOR 4]:</strong> Temporary water-main pressure drop detected. Boil advisory in effect until further update.
                </div>
                <p class="mock-crop-note">Forensic note: Bottom timestamp, expiry timer, and notice ID bar are cropped out of frame.</p>
            </div>
        `,
        provesOptions: [
            { value: "", text: "-- Select what this screenshot proves --" },
            { value: "existed", text: "An emergency notice about Sector 4 water pressure did appear on the feed." },
            { value: "deleted_intent", text: "Officials intentionally deleted the warning to cover up a crisis." },
            { value: "never_posted", text: "No emergency notice was ever published to citizens." }
        ],
        correctProves: "existed",
        uncertainOptions: [
            { value: "", text: "-- Select what remains uncertain --" },
            { value: "why_removed", text: "Why or how the notice left the feed, because the status footer is cropped out." },
            { value: "text_words", text: "Whether the notice mentioned Sector 4 water pressure." },
            { value: "share_count", text: "Whether citizens shared the screenshot online." }
        ],
        correctUncertain: "why_removed"
    },
    docV1: {
        code: "ITEM 02 // DOCUMENT REV A",
        title: "Emergency Notice — Version 1 (Draft)",
        viewerHtml: `
            <div class="doc-sheet">
                <div class="doc-sheet-meta">
                    <span>DOC ID: AC-2026-0419-V1</span>
                    <span>CREATED: 17:48 PM</span>
                    <span>TTL TIMER: 15 MIN AUTO-EXPIRE</span>
                </div>
                <p><strong>Subject:</strong> Sector 4 Emergency Water-Main Notice</p>
                <p>Initial field sensor triggered an automated emergency alert for Sector 4 while crews isolated Valve Station 9.</p>
                <p class="doc-highlight">System flag: Issued under automated 15-minute provisional window pending field engineer confirmation.</p>
            </div>
        `,
        provesOptions: [
            { value: "", text: "-- Select what Version 1 proves --" },
            { value: "provisional", text: "The first notice was issued at 17:48 pm with an automated 15-minute provisional window." },
            { value: "coverup", text: "Senior officials ordered a manual wipe of all city records." },
            { value: "fake_doc", text: "The viral screenshot was completely fabricated." }
        ],
        correctProves: "provisional",
        uncertainOptions: [
            { value: "", text: "-- Select what remains uncertain --" },
            { value: "manual_vs_auto", text: "Whether the 18:02 pm disappearance was an automatic expiry or manual removal." },
            { value: "creation_time", text: "What time Version 1 was created." },
            { value: "sector_num", text: "Which city sector the draft notice referenced." }
        ],
        correctUncertain: "manual_vs_auto"
    },
    docV2: {
        code: "ITEM 03 // DOCUMENT REV B",
        title: "Emergency Notice — Version 2 (Updated)",
        viewerHtml: `
            <div class="doc-sheet">
                <div class="doc-sheet-meta">
                    <span>DOC ID: AC-2026-0419-V2</span>
                    <span>PUBLISHED: 18:04 PM</span>
                    <span>CATEGORY: MAINTENANCE ADVISORY</span>
                </div>
                <p><strong>Subject:</strong> Sector 4 Scheduled Valve Maintenance Update</p>
                <p>Field inspection confirmed pressure remained within safe limits; emergency status downgraded to routine maintenance advisory.</p>
                <p class="doc-highlight">Supersedes provisional bulletin AC-2026-0419-V1.</p>
            </div>
        `,
        provesOptions: [
            { value: "", text: "-- Select what Version 2 proves --" },
            { value: "downgraded", text: "An updated advisory was published at 18:04 pm reclassifying the alert as maintenance." },
            { value: "no_update", text: "No follow-up communication was ever issued by the city." },
            { value: "viral_true", text: "The viral post accurately described a permanent deletion without replacement." }
        ],
        correctProves: "downgraded",
        uncertainOptions: [
            { value: "", text: "-- Select what remains uncertain --" },
            { value: "human_motive", text: "The internal operator's personal intent behind downgrading the classification." },
            { value: "pub_time_v2", text: "Whether Version 2 was published at 18:04 pm." },
            { value: "v1_reference", text: "Whether Version 2 referenced Version 1." }
        ],
        correctUncertain: "human_motive"
    },
    pubRecord: {
        code: "ITEM 04 // SYSTEM LEDGER",
        title: "Civic Feed Publication Record",
        viewerHtml: `
            <table class="ledger-table">
                <thead>
                    <tr>
                        <th>Timestamp</th>
                        <th>Record ID</th>
                        <th>Feed Event</th>
                        <th>Trigger</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>17:48:12</td>
                        <td>AC-2026-0419-V1</td>
                        <td>Published to Public Feed</td>
                        <td>Automated Sensor</td>
                    </tr>
                    <tr>
                        <td>18:02:00</td>
                        <td>AC-2026-0419-V1</td>
                        <td>Removed from Active Banner</td>
                        <td>TTL Timer / Operator Override*</td>
                    </tr>
                    <tr>
                        <td>18:04:09</td>
                        <td>AC-2026-0419-V2</td>
                        <td>Published Maintenance Notice</td>
                        <td>Control Desk Terminal #2</td>
                    </tr>
                </tbody>
            </table>
            <p class="mock-crop-note">*Audit note: Log shows status transition at 18:02:00, but terminal operator testimony is required to clarify manual override vs. timer.</p>
        `,
        provesOptions: [
            { value: "", text: "-- Select what the publication record proves --" },
            { value: "timeline", text: "V1 went live at 17:48, left the active banner at 18:02, and V2 posted at 18:04." },
            { value: "never_live", text: "V1 was never visible on the public feed." },
            { value: "motive_proven", text: "The operator acted with malicious intent to mislead residents." }
        ],
        correctProves: "timeline",
        uncertainOptions: [
            { value: "", text: "-- Select what remains uncertain --" },
            { value: "operator_reason", text: "Why the 18:02 transition occurred before V2 posted two minutes later." },
            { value: "exact_1802", text: "Whether the banner changed at 18:02:00." },
            { value: "v2_posted", text: "Whether V2 was published from Control Desk Terminal #2." }
        ],
        correctUncertain: "operator_reason"
    }
};

const validConnections = {
    "docV1|screenshot": {
        label: "Item 01 (Viral Screenshot) ↔ Item 02 (Document Version 1)",
        explanation: "The viral screenshot matches the exact wording of provisional bulletin V1 issued at 17:48 pm."
    },
    "docV1|pubRecord": {
        label: "Item 02 (Document Version 1) ↔ Item 04 (Publication Record)",
        explanation: "The publication ledger confirms V1's 17:48 pm publish timestamp and its 18:02 pm removal from the active banner."
    },
    "docV2|pubRecord": {
        label: "Item 03 (Document Version 2) ↔ Item 04 (Publication Record)",
        explanation: "The ledger verifies that revised advisory V2 replaced V1 on the feed at 18:04 pm."
    }
};

const cluePills = document.querySelectorAll(".clue-pill[data-clue]");
const clueInspectCount = document.getElementById("clueInspectCount");
const clueReadout = document.getElementById("clueReadout");

const artifactCards = document.querySelectorAll(".artifact-card");
const artifactVerifyCount = document.getElementById("artifactVerifyCount");
const inspectorCode = document.getElementById("inspectorCode");
const inspectorTitle = document.getElementById("inspectorTitle");
const inspectorStatusBadge = document.getElementById("inspectorStatusBadge");
const artifactViewer = document.getElementById("artifactViewer");
const provesSelect = document.getElementById("provesSelect");
const uncertainSelect = document.getElementById("uncertainSelect");
const verifyArtifactBtn = document.getElementById("verifyArtifactBtn");
const inspectorFeedback = document.getElementById("inspectorFeedback");

const nodeButtons = document.querySelectorAll(".node-btn[data-node]");
const linkEvidenceBtn = document.getElementById("linkEvidenceBtn");
const clearSelectionBtn = document.getElementById("clearSelectionBtn");
const connectionCount = document.getElementById("connectionCount");
const connectionFeedback = document.getElementById("connectionFeedback");
const linkedPairsList = document.getElementById("linkedPairsList");

const checkClues = document.getElementById("checkClues");
const checkArtifacts = document.getElementById("checkArtifacts");
const checkLinks = document.getElementById("checkLinks");
const labStatus = document.getElementById("labStatus");
const finishLab = document.getElementById("finishLab");

let reviewedClues = new Set();
let verifiedArtifacts = new Set();
let savedAssessments = {};
let activeArtifactKey = "screenshot";
let selectedNodes = [];
let establishedLinks = new Set();
let labInitialized = false;

function updateLabProgress() {
    if (clueInspectCount) clueInspectCount.textContent = `Clues reviewed: ${reviewedClues.size} / 3`;
    if (artifactVerifyCount) artifactVerifyCount.textContent = `Artifacts verified: ${verifiedArtifacts.size} / 4`;
    if (connectionCount) connectionCount.textContent = `Connections linked: ${establishedLinks.size} / 3`;

    if (reviewedClues.size === 3 && checkClues) {
        checkClues.textContent = "✓ 3 Newsroom clues reviewed";
        checkClues.classList.add("done");
    }
    if (verifiedArtifacts.size === 4 && checkArtifacts) {
        checkArtifacts.textContent = "✓ 4 Lab artifacts verified";
        checkArtifacts.classList.add("done");
    }
    if (establishedLinks.size === 3 && checkLinks) {
        checkLinks.textContent = "✓ 3 Evidence links established";
        checkLinks.classList.add("done");
    }

    if (reviewedClues.size === 3 && verifiedArtifacts.size === 4 && establishedLinks.size === 3 && labStatus && finishLab) {
        labStatus.textContent = "Laboratory forensics complete. All evidence verified and linked.";
        finishLab.hidden = false;
    }
}

function renderArtifactInspector(key) {
    const item = labArtifacts[key];
    if (!item) return;

    activeArtifactKey = key;

    artifactCards.forEach(card => {
        card.classList.toggle("is-selected", card.dataset.artifact === key);
    });

    if (inspectorCode) inspectorCode.textContent = item.code;
    if (inspectorTitle) inspectorTitle.textContent = item.title;
    if (artifactViewer) artifactViewer.innerHTML = item.viewerHtml;

    if (provesSelect) {
        provesSelect.innerHTML = "";
        item.provesOptions.forEach(opt => {
            const option = document.createElement("option");
            option.value = opt.value;
            option.textContent = opt.text;
            provesSelect.appendChild(option);
        });
    }

    if (uncertainSelect) {
        uncertainSelect.innerHTML = "";
        item.uncertainOptions.forEach(opt => {
            const option = document.createElement("option");
            option.value = opt.value;
            option.textContent = opt.text;
            uncertainSelect.appendChild(option);
        });
    }

    const isDone = verifiedArtifacts.has(key);
    if (isDone && savedAssessments[key]) {
        if (provesSelect) provesSelect.value = savedAssessments[key].proves;
        if (uncertainSelect) uncertainSelect.value = savedAssessments[key].uncertain;
        if (inspectorStatusBadge) {
            inspectorStatusBadge.textContent = "Verified ✓";
            inspectorStatusBadge.className = "artifact-badge verified";
        }
        if (inspectorFeedback) inspectorFeedback.textContent = "Forensic assessment logged for this artifact.";
    } else {
        if (inspectorStatusBadge) {
            inspectorStatusBadge.textContent = "Active Inspection";
            inspectorStatusBadge.className = "artifact-badge pending";
        }
        if (inspectorFeedback) inspectorFeedback.textContent = "";
    }
}

function clearNodeSelection() {
    selectedNodes = [];
    nodeButtons.forEach(btn => btn.classList.remove("is-picked"));
}

function initEvidenceLab() {
    if (!labInitialized) {
        cluePills.forEach(pill => {
            pill.addEventListener("click", () => {
                const idx = Number(pill.dataset.clue);
                const clue = newsroomClueDetails[idx];
                if (!clue) return;

                cluePills.forEach(p => p.classList.remove("is-active"));
                pill.classList.add("is-active", "is-reviewed");

                if (!reviewedClues.has(idx)) {
                    reviewedClues.add(idx);
                    investigationTelemetry.labCluesReviewed = reviewedClues.size;
                    logTelemetryEvent("STOP 03 // LAB", `Reviewed transferred newsroom clue: ${clue.title}.`);
                }

                const stateEl = document.getElementById(`clueState${idx}`);
                if (stateEl) stateEl.textContent = "Reviewed ✓";

                clueReadout.innerHTML = `
                    <span class="case-code">${clue.code}</span>
                    <h4>${clue.title}</h4>
                    <p>${clue.summary}</p>
                    <p class="clue-lab-note">${clue.labNote}</p>
                `;

                updateLabProgress();
            });
        });

        artifactCards.forEach(card => {
            card.addEventListener("click", () => {
                renderArtifactInspector(card.dataset.artifact);
            });
        });

        if (verifyArtifactBtn) {
            verifyArtifactBtn.addEventListener("click", () => {
                const item = labArtifacts[activeArtifactKey];
                if (!item) return;

                const chosenProves = provesSelect.value;
                const chosenUncertain = uncertainSelect.value;

                if (!chosenProves || !chosenUncertain) {
                    inspectorFeedback.textContent = "Select both what the item proves and what remains uncertain.";
                    return;
                }

                if (chosenProves !== item.correctProves || chosenUncertain !== item.correctUncertain) {
                    investigationTelemetry.labArtifactMistakes += 1;
                    logTelemetryEvent("STOP 03 // LAB PENALTY", `Misclassified forensic boundary on ${item.title}.`, true);
                    inspectorFeedback.textContent = "Not quite. Re-read the artifact details carefully to separate proven facts from unconfirmed claims.";
                    return;
                }

                if (!verifiedArtifacts.has(activeArtifactKey)) {
                    verifiedArtifacts.add(activeArtifactKey);
                    investigationTelemetry.labArtifactsVerified = verifiedArtifacts.size;
                    logTelemetryEvent("STOP 03 // LAB", `Verified forensic artifact: ${item.title}.`);
                }

                savedAssessments[activeArtifactKey] = {
                    proves: chosenProves,
                    uncertain: chosenUncertain
                };

                const card = document.querySelector(`.artifact-card[data-artifact="${activeArtifactKey}"]`);
                if (card) card.classList.add("is-verified");

                const cardBadge = document.getElementById(`badge-${activeArtifactKey}`);
                if (cardBadge) {
                    cardBadge.textContent = "Verified ✓";
                    cardBadge.className = "artifact-badge verified";
                }

                inspectorStatusBadge.textContent = "Verified ✓";
                inspectorStatusBadge.className = "artifact-badge verified";
                inspectorFeedback.textContent = "Assessment verified and logged to the case file.";

                updateLabProgress();
            });
        }

        nodeButtons.forEach(btn => {
            btn.addEventListener("click", () => {
                const nodeKey = btn.dataset.node;
                if (selectedNodes.includes(nodeKey)) {
                    selectedNodes = selectedNodes.filter(k => k !== nodeKey);
                    btn.classList.remove("is-picked");
                    return;
                }

                if (selectedNodes.length >= 2) {
                    const removed = selectedNodes.shift();
                    const oldBtn = document.querySelector(`.node-btn[data-node="${removed}"]`);
                    if (oldBtn) oldBtn.classList.remove("is-picked");
                }

                selectedNodes.push(nodeKey);
                btn.classList.add("is-picked");
            });
        });

        if (clearSelectionBtn) {
            clearSelectionBtn.addEventListener("click", () => {
                clearNodeSelection();
                connectionFeedback.textContent = "Selection cleared. Pick two evidence items to connect.";
            });
        }

        if (linkEvidenceBtn) {
            linkEvidenceBtn.addEventListener("click", () => {
                if (selectedNodes.length !== 2) {
                    connectionFeedback.textContent = "Select exactly two evidence items first.";
                    return;
                }

                const pairKey = [...selectedNodes].sort().join("|");
                const match = validConnections[pairKey];

                if (!match) {
                    investigationTelemetry.labLinkMistakes += 1;
                    logTelemetryEvent("STOP 03 // LAB PENALTY", "Attempted an unsupported forensic evidence link.", true);
                    connectionFeedback.textContent = "No direct forensic link between those two items. Try connecting a document revision with the screenshot or publication record.";
                    clearNodeSelection();
                    return;
                }

                if (establishedLinks.has(pairKey)) {
                    connectionFeedback.textContent = "That evidence connection is already recorded.";
                    clearNodeSelection();
                    return;
                }

                establishedLinks.add(pairKey);
                investigationTelemetry.labLinksEstablished = establishedLinks.size;
                logTelemetryEvent("STOP 03 // LAB", `Linked forensic records: ${match.label}.`);

                const li = document.createElement("li");
                li.innerHTML = `<strong>${match.label}</strong>${match.explanation}`;
                linkedPairsList.appendChild(li);

                connectionFeedback.textContent = `Connection verified (${establishedLinks.size} / 3): ${match.label}`;
                clearNodeSelection();
                updateLabProgress();
            });
        }

        if (finishLab) {
            finishLab.addEventListener("click", () => {
                routeItems[2].className = "done";
                routeItems[3].className = "current";

                labScreen.hidden = true;
                witnessRoomScreen.hidden = false;
                window.scrollTo(0, 0);
                initWitnessRoom();
            });
        }

        labInitialized = true;
    }

    renderArtifactInspector(activeArtifactKey);
    updateLabProgress();
}

/* ---------- Case 001: Stage 2: Witness Room ---------- */
const witnessRoomScreen = document.getElementById("witnessRoom");

const witnessRoomClues = [
    {
        code: "NEWSROOM CLUE 01 // VIRAL POST",
        title: "The Viral Post",
        summary: "\"BREAKING: City officials deliberately deleted an emergency warning! Share before this disappears!\"",
        note: "Key question for witnesses: Did anyone verify why the alert disappeared, or was motive assumed from a cropped image?"
    },
    {
        code: "NEWSROOM CLUE 02 // ONLINE ARTICLE",
        title: "The Online Article",
        summary: "\"Residents question the disappearance of an emergency announcement...\"",
        note: "Key question for witnesses: Amplified public suspicion without interviewing control-desk staff."
    },
    {
        code: "NEWSROOM CLUE 03 // MISSING ORIGINAL",
        title: "The Missing Original",
        summary: "Original emergency notice absent from the active feed after 18:02 pm, replaced by maintenance notice V2 at 18:04 pm.",
        note: "Key question for witnesses: Explains the two-minute gap between V1 expiring and V2 going live."
    }
];

const witnessProfiles = {
    devon: {
        idTag: "SUBJECT ID: W-01 // DEVON HALE",
        role: "Senior Feed Operator — Control Desk Terminal #2",
        context: "Logged on Terminal #2 when provisional alert V1 expired at 18:02 pm and published revised advisory V2 at 18:04 pm.",
        altAvatar: false,
        questions: [
            {
                q: "Why was the Sector 4 emergency notice removed at 18:02 pm?",
                answer: "\"I didn't scrub it to hide anything. Version 1 was triggered automatically by a pressure sensor with a 15-minute expiry timer. It timed out at 18:02 while I was typing the field engineer's update.\"",
                note: "Corroborates Document V1's 15-minute TTL flag and the 18:02:00 ledger entry."
            },
            {
                q: "Why did it take two minutes before Version 2 appeared?",
                answer: "\"Once V1 expired at 18:02, the active banner cleared automatically. Standard protocol requires supervisor sign-off before publishing a downgraded maintenance notice, which cleared at 18:04.\"",
                note: "Accounts for the 120-second gap between 18:02:00 and 18:04:09 in the server ledger."
            },
            {
                q: "Did anyone order you to conceal a water-main failure?",
                answer: "\"No. Field crews confirmed Valve Station 9 pressure never dropped below safety thresholds. Leaving an active emergency boil order up would have caused unnecessary panic.\"",
                note: "Consistent with Document V2's field inspection record; no evidence of cover-up."
            }
        ],
        verdictOptions: [
            { value: "", text: "-- Classify Devon Hale's testimony --" },
            { value: "corroborated", text: "Supported by system logs — explains the 18:02 expiry and 18:04 replacement." },
            { value: "confession", text: "Proves officials intentionally deleted the warning to hide a crisis." },
            { value: "fabricated", text: "Contradicted — no updated notice was ever published." }
        ],
        correctVerdict: "corroborated",
        reasonOptions: [
            { value: "", text: "-- Select supporting evidence --" },
            { value: "ttl_ledger", text: "Document V1's 15-minute TTL timer and the 18:04:09 V2 publication ledger entry." },
            { value: "viral_caption", text: "The viral social media post claiming officials deleted it on purpose." },
            { value: "no_logs", text: "The absence of any server logs from Control Desk Terminal #2." }
        ],
        correctReason: "ttl_ledger"
    },
    mira: {
        idTag: "SUBJECT ID: W-02 // MIRA SOLIS",
        role: "Sector 4 Resident & Original Screenshot Uploader",
        context: "Captured the Sector 4 alert on her phone and posted the cropped screenshot that sparked the viral deletion claim.",
        altAvatar: true,
        questions: [
            {
                q: "When did you take the screenshot and post it online?",
                answer: "\"I snapped it just before 6:00 pm when my neighbor texted me about the water alert. When I refreshed the city page around 6:03 pm, the red banner was gone, so I posted my screenshot at 6:14 pm.\"",
                note: "Refreshed during the 18:02–18:04 window before V2 was published."
            },
            {
                q: "Why was the bottom status bar missing from your image?",
                answer: "\"I cropped out my phone's battery bar and the bottom footer so the warning text looked bigger on mobile feeds. I didn't notice a countdown timer down there.\"",
                note: "Explains why the TTL expiry indicator was missing from the viral image."
            },
            {
                q: "Did you have direct proof that officials deleted it on purpose?",
                answer: "\"Honestly, no. Seeing an emergency warning vanish without explanation looked suspicious, so I wrote that officials must have deleted it. I didn't check back after 6:04 pm.\"",
                note: "Confirms the 'deliberate deletion' claim was speculation, not verified fact."
            }
        ],
        verdictOptions: [
            { value: "", text: "-- Classify Mira Solis's testimony --" },
            { value: "speculation", text: "Partially accurate — she saw V1 disappear at 6:03 pm, but guessed the motive." },
            { value: "proof_coverup", text: "Conclusive proof that city officials ordered a cover-up." },
            { value: "fake_screenshot", text: "Proves she digitally forged the Sector 4 emergency text." }
        ],
        correctVerdict: "speculation",
        reasonOptions: [
            { value: "", text: "-- Select supporting evidence --" },
            { value: "crop_gap", text: "She refreshed during the 18:02–18:04 gap and cropped out the timer footer." },
            { value: "article_quote", text: "The online news article repeated her post without checking archives." },
            { value: "sensor_failure", text: "Field sensors proved Sector 4 lost all water pressure." }
        ],
        correctReason: "crop_gap"
    }
};

const witnessEvidenceLinks = {
    "hale|ledger": {
        label: "Devon Hale's Testimony ↔ Civic Feed Publication Ledger",
        explanation: "Hale's account of the 15-minute auto-expiry at 18:02 and supervisor-approved V2 replacement at 18:04 matches the server ledger timestamps."
    },
    "cropped|solis": {
        label: "Mira Solis's Testimony ↔ Cropped Viral Post Clue",
        explanation: "Solis admits she cropped the mobile footer for readability and assumed deliberate deletion when refreshing at 6:03 pm."
    },
    "ledger|solis": {
        label: "Mira Solis's 6:03 pm Refresh ↔ 18:02–18:04 Feed Transition Window",
        explanation: "Solis checked the feed during the exact two-minute interval after V1 expired (18:02:00) and before V2 went live (18:04:09)."
    }
};

const wCluePills = document.querySelectorAll(".clue-pill[data-wclue]");
const wClueCount = document.getElementById("wClueCount");
const wClueReadout = document.getElementById("wClueReadout");

const witnessTabs = document.querySelectorAll(".witness-tab");
const witnessEvalCount = document.getElementById("witnessEvalCount");
const subjectAvatar = document.getElementById("subjectAvatar");
const subjectId = document.getElementById("subjectId");
const subjectRole = document.getElementById("subjectRole");
const subjectContext = document.getElementById("subjectContext");
const subjectQProgress = document.getElementById("subjectQProgress");
const questionButtons = document.getElementById("questionButtons");
const statementLog = document.getElementById("statementLog");
const evalInstruction = document.getElementById("evalInstruction");
const witnessVerdictSelect = document.getElementById("witnessVerdictSelect");
const witnessReasonSelect = document.getElementById("witnessReasonSelect");
const submitWitnessEvalBtn = document.getElementById("submitWitnessEvalBtn");
const witnessEvalFeedback = document.getElementById("witnessEvalFeedback");

const wNodeButtons = document.querySelectorAll(".node-btn[data-wnode]");
const wLinkBtn = document.getElementById("wLinkBtn");
const wClearBtn = document.getElementById("wClearBtn");
const wLinkCount = document.getElementById("wLinkCount");
const wLinkFeedback = document.getElementById("wLinkFeedback");
const wLinkedList = document.getElementById("wLinkedList");

const wCheckClues = document.getElementById("wCheckClues");
const wCheckWitnesses = document.getElementById("wCheckWitnesses");
const wCheckLinks = document.getElementById("wCheckLinks");
const witnessRoomStatus = document.getElementById("witnessRoomStatus");
const finishWitnessRoom = document.getElementById("finishWitnessRoom");

let wReviewedClues = new Set();
let activeWitnessKey = "devon";
let askedQuestions = { devon: new Set(), mira: new Set() };
let lastAskedIndex = { devon: null, mira: null };
let evaluatedWitnesses = new Set();
let savedWitnessEvals = {};
let selectedWNodes = [];
let establishedWLinks = new Set();
let witnessRoomInitialized = false;

function updateWitnessRoomProgress() {
    if (wClueCount) wClueCount.textContent = `Clues inspected: ${wReviewedClues.size} / 3`;
    if (witnessEvalCount) witnessEvalCount.textContent = `Statements evaluated: ${evaluatedWitnesses.size} / 2`;
    if (wLinkCount) wLinkCount.textContent = `Evidence links identified: ${establishedWLinks.size} / 3`;

    if (wReviewedClues.size === 3 && wCheckClues) {
        wCheckClues.textContent = "✓ 3 Newsroom clues reviewed";
        wCheckClues.classList.add("done");
    }
    if (evaluatedWitnesses.size === 2 && wCheckWitnesses) {
        wCheckWitnesses.textContent = "✓ 2 Witnesses interviewed & evaluated";
        wCheckWitnesses.classList.add("done");
    }
    if (establishedWLinks.size === 3 && wCheckLinks) {
        wCheckLinks.textContent = "✓ 3 Evidence links identified";
        wCheckLinks.classList.add("done");
    }

    if (wReviewedClues.size === 3 && evaluatedWitnesses.size === 2 && establishedWLinks.size === 3 && witnessRoomStatus && finishWitnessRoom) {
        witnessRoomStatus.textContent = "Witness Room complete. All testimonies evaluated and linked to case records.";
        finishWitnessRoom.hidden = false;
    }
}

function renderWitnessConsole(key) {
    const profile = witnessProfiles[key];
    if (!profile) return;

    activeWitnessKey = key;

    witnessTabs.forEach(tab => {
        const isCurrent = tab.dataset.witness === key;
        tab.classList.toggle("is-active", isCurrent);
        tab.setAttribute("aria-selected", String(isCurrent));
    });

    if (subjectAvatar) subjectAvatar.classList.toggle("alt-subject", profile.altAvatar);
    if (subjectId) subjectId.textContent = profile.idTag;
    if (subjectRole) subjectRole.textContent = profile.role;
    if (subjectContext) subjectContext.textContent = profile.context;

    const askedSet = askedQuestions[key];
    if (subjectQProgress) subjectQProgress.textContent = `${askedSet.size} / ${profile.questions.length} asked`;

    if (questionButtons) {
        questionButtons.innerHTML = "";
        profile.questions.forEach((item, idx) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "q-btn" + (askedSet.has(idx) ? " is-asked" : "");
            btn.textContent = `Q${idx + 1}: ${item.q}`;
            btn.addEventListener("click", () => {
                if (!askedSet.has(idx)) {
                    askedSet.add(idx);
                    investigationTelemetry.witnessQuestionsAsked =
                        askedQuestions.devon.size + askedQuestions.mira.size;
                    logTelemetryEvent("STOP 04 // WITNESS", `Asked ${key === "devon" ? "Devon Hale" : "Mira Solis"} Q${idx + 1}.`);
                }
                lastAskedIndex[key] = idx;
                renderWitnessConsole(key);
            });
            questionButtons.appendChild(btn);
        });
    }

    const lastIdx = lastAskedIndex[key];
    if (statementLog) {
        if (lastIdx !== null && profile.questions[lastIdx]) {
            const currentQ = profile.questions[lastIdx];
            statementLog.innerHTML = `
                <span class="q-asked-tag">RECORDED RESPONSE // Q${lastIdx + 1}</span>
                <blockquote>${currentQ.answer}</blockquote>
                <p class="statement-note">${currentQ.note}</p>
            `;
        } else {
            statementLog.innerHTML = `<p class="clue-readout-label">Choose a question above to record the witness's response.</p>`;
        }
    }

    if (witnessVerdictSelect) {
        witnessVerdictSelect.innerHTML = "";
        profile.verdictOptions.forEach(opt => {
            const option = document.createElement("option");
            option.value = opt.value;
            option.textContent = opt.text;
            witnessVerdictSelect.appendChild(option);
        });
    }

    if (witnessReasonSelect) {
        witnessReasonSelect.innerHTML = "";
        profile.reasonOptions.forEach(opt => {
            const option = document.createElement("option");
            option.value = opt.value;
            option.textContent = opt.text;
            witnessReasonSelect.appendChild(option);
        });
    }

    const allAsked = askedSet.size === profile.questions.length;
    const isEvaluated = evaluatedWitnesses.has(key);

    if (witnessVerdictSelect) witnessVerdictSelect.disabled = !allAsked;
    if (witnessReasonSelect) witnessReasonSelect.disabled = !allAsked;
    if (submitWitnessEvalBtn) submitWitnessEvalBtn.disabled = !allAsked;

    if (isEvaluated && savedWitnessEvals[key]) {
        if (witnessVerdictSelect) witnessVerdictSelect.value = savedWitnessEvals[key].verdict;
        if (witnessReasonSelect) witnessReasonSelect.value = savedWitnessEvals[key].reason;
        if (evalInstruction) evalInstruction.textContent = "Statement evaluation verified and filed.";
        if (witnessEvalFeedback) witnessEvalFeedback.textContent = "Witness evaluation logged to Case 001.";
    } else if (allAsked) {
        if (evalInstruction) evalInstruction.textContent = "All questions asked. Classify the witness's statement below.";
        if (witnessEvalFeedback) witnessEvalFeedback.textContent = "";
    } else {
        if (evalInstruction) evalInstruction.textContent = `Ask all ${profile.questions.length} questions (${askedSet.size}/${profile.questions.length} completed) to unlock statement evaluation.`;
        if (witnessEvalFeedback) witnessEvalFeedback.textContent = "";
    }
}

function clearWNodeSelection() {
    selectedWNodes = [];
    wNodeButtons.forEach(btn => btn.classList.remove("is-picked"));
}

function initWitnessRoom() {
    if (!witnessRoomInitialized) {
        wCluePills.forEach(pill => {
            pill.addEventListener("click", () => {
                const idx = Number(pill.dataset.wclue);
                const clue = witnessRoomClues[idx];
                if (!clue) return;

                wCluePills.forEach(p => p.classList.remove("is-active"));
                pill.classList.add("is-active", "is-reviewed");

                if (!wReviewedClues.has(idx)) {
                    wReviewedClues.add(idx);
                    investigationTelemetry.witnessCluesReviewed = wReviewedClues.size;
                    logTelemetryEvent("STOP 04 // WITNESS", `Reviewed witness brief clue: ${clue.title}.`);
                }

                const stateEl = document.getElementById(`wClueState${idx}`);
                if (stateEl) stateEl.textContent = "Reviewed ✓";

                wClueReadout.innerHTML = `
                    <span class="case-code">${clue.code}</span>
                    <h4>${clue.title}</h4>
                    <p>${clue.summary}</p>
                    <p class="clue-lab-note">${clue.note}</p>
                `;

                updateWitnessRoomProgress();
            });
        });

        witnessTabs.forEach(tab => {
            tab.addEventListener("click", () => {
                renderWitnessConsole(tab.dataset.witness);
            });
        });

        if (submitWitnessEvalBtn) {
            submitWitnessEvalBtn.addEventListener("click", () => {
                const profile = witnessProfiles[activeWitnessKey];
                if (!profile) return;

                const chosenVerdict = witnessVerdictSelect.value;
                const chosenReason = witnessReasonSelect.value;

                if (!chosenVerdict || !chosenReason) {
                    witnessEvalFeedback.textContent = "Select both a statement classification and supporting evidence.";
                    return;
                }

                if (chosenVerdict !== profile.correctVerdict || chosenReason !== profile.correctReason) {
                    investigationTelemetry.witnessEvalMistakes += 1;
                    logTelemetryEvent(
                        "STOP 04 // WITNESS PENALTY",
                        `Incorrect statement classification for ${activeWitnessKey === "devon" ? "Devon Hale" : "Mira Solis"}.`,
                        true
                    );
                    witnessEvalFeedback.textContent = "Re-examine the witness answers and compare them against the timeline timestamps.";
                    return;
                }

                if (!evaluatedWitnesses.has(activeWitnessKey)) {
                    evaluatedWitnesses.add(activeWitnessKey);
                    investigationTelemetry.witnessesEvaluated = evaluatedWitnesses.size;
                    logTelemetryEvent(
                        "STOP 04 // WITNESS",
                        `Verified testimony reliability for ${activeWitnessKey === "devon" ? "Devon Hale" : "Mira Solis"}.`
                    );
                }

                savedWitnessEvals[activeWitnessKey] = {
                    verdict: chosenVerdict,
                    reason: chosenReason
                };

                const tab = document.querySelector(`.witness-tab[data-witness="${activeWitnessKey}"]`);
                if (tab) tab.classList.add("is-evaluated");

                const badge = document.getElementById(`wBadge-${activeWitnessKey}`);
                if (badge) {
                    badge.textContent = "Evaluated ✓";
                    badge.className = "artifact-badge verified";
                }

                evalInstruction.textContent = "Statement evaluation verified and filed.";
                witnessEvalFeedback.textContent = "Witness testimony evaluated and recorded.";
                updateWitnessRoomProgress();
            });
        }

        wNodeButtons.forEach(btn => {
            btn.addEventListener("click", () => {
                const key = btn.dataset.wnode;
                if (selectedWNodes.includes(key)) {
                    selectedWNodes = selectedWNodes.filter(k => k !== key);
                    btn.classList.remove("is-picked");
                    return;
                }

                if (selectedWNodes.length >= 2) {
                    const removed = selectedWNodes.shift();
                    const oldBtn = document.querySelector(`.node-btn[data-wnode="${removed}"]`);
                    if (oldBtn) oldBtn.classList.remove("is-picked");
                }

                selectedWNodes.push(key);
                btn.classList.add("is-picked");
            });
        });

        if (wClearBtn) {
            wClearBtn.addEventListener("click", () => {
                clearWNodeSelection();
                wLinkFeedback.textContent = "Selection cleared. Pick two matching items to link.";
            });
        }

        if (wLinkBtn) {
            wLinkBtn.addEventListener("click", () => {
                if (selectedWNodes.length !== 2) {
                    wLinkFeedback.textContent = "Select exactly two items first.";
                    return;
                }

                const pairKey = [...selectedWNodes].sort().join("|");
                const match = witnessEvidenceLinks[pairKey];

                if (!match) {
                    investigationTelemetry.witnessLinkMistakes += 1;
                    logTelemetryEvent("STOP 04 // WITNESS PENALTY", "Attempted an unsupported testimony-to-evidence pairing.", true);
                    wLinkFeedback.textContent = "Those two items do not directly corroborate each other. Pair a witness statement with its matching record or clue.";
                    clearWNodeSelection();
                    return;
                }

                if (establishedWLinks.has(pairKey)) {
                    wLinkFeedback.textContent = "That testimony link is already recorded.";
                    clearWNodeSelection();
                    return;
                }

                establishedWLinks.add(pairKey);
                investigationTelemetry.witnessLinksEstablished = establishedWLinks.size;
                logTelemetryEvent("STOP 04 // WITNESS", `Connected testimony & evidence: ${match.label}.`);

                const li = document.createElement("li");
                li.innerHTML = `<strong>${match.label}</strong>${match.explanation}`;
                wLinkedList.appendChild(li);

                wLinkFeedback.textContent = `Evidence link verified (${establishedWLinks.size} / 3): ${match.label}`;
                clearWNodeSelection();
                updateWitnessRoomProgress();
            });
        }

        if (finishWitnessRoom) {
            finishWitnessRoom.addEventListener("click", () => {
                routeItems[3].className = "done";
                routeItems[4].className = "current";

                witnessRoomScreen.hidden = true;
                aiCentreScreen.hidden = false;
                window.scrollTo(0, 0);
                initAiCentre();
            });
        }

        witnessRoomInitialized = true;
    }

    renderWitnessConsole(activeWitnessKey);
    updateWitnessRoomProgress();
}

/* ---------- Case 001: Stage 3: AI Analysis Centre ---------- */
const aiCentreScreen = document.getElementById("aiCentre");

const aiPrompts = [
    {
        id: "motive",
        code: "PROMPT 01 // INTENT & COVER-UP",
        question: "Did officials delete the emergency warning on purpose to cover up a water crisis?",
        aiResponse: "\"Based on the pattern of a maintenance follow-up at 18:04, it is safe to conclude that officials proved no cover-up occurred and acted purely in good faith.\"",
        confidenceLabel: "AI CONFIDENCE: HIGH (OVERSTATED)",
        caveatHint: "Audit check: Distinguishing 'no proof of intentional cover-up found so far' from 'conclusively proven good faith'.",
        verdictOptions: [
            { value: "", text: "-- Audit the AI's explanation --" },
            { value: "misleading", text: "Misleading / Unverified overreach — overstates what current records prove about intent." },
            { value: "fully_supported", text: "Fully Supported — logs prove internal human motives with certainty." },
            { value: "contradicted_exists", text: "Contradicted — proves no notice ever existed on the feed." }
        ],
        correctVerdict: "misleading",
        checkOptions: [
            { value: "", text: "-- Select the evidence check that tests this claim --" },
            { value: "motive_boundary", text: "Ledger & V1 flag show a 15-min timer/transition, while personal motive remains unverified." },
            { value: "no_v2", text: "Document V2 proves no updated notice was ever created." },
            { value: "viral_proof", text: "Mira Solis's cropped screenshot proves officials deleted it maliciously." }
        ],
        correctCheck: "motive_boundary"
    },
    {
        id: "timeline",
        code: "PROMPT 02 // FEED TIMELINE",
        question: "What do the publication records actually show happened around 6:02 pm?",
        aiResponse: "\"The feed ledger records V1 going live at 17:48:12, leaving the active banner at 18:02:00, and revised notice V2 posting at 18:04:09 after supervisor sign-off.\"",
        confidenceLabel: "AI CONFIDENCE: MODERATE",
        caveatHint: "Audit check: Compare every timestamp and event against Item 04 (Publication Ledger) and Devon Hale's testimony.",
        verdictOptions: [
            { value: "", text: "-- Audit the AI's explanation --" },
            { value: "supported_timeline", text: "Supported — aligns with the 17:48, 18:02, and 18:04 ledger entries and Hale's account." },
            { value: "contradicted_time", text: "Contradicted — the ledger shows V2 was published at 15:10." },
            { value: "unverified_all", text: "Unverified — no timestamps appear anywhere in the lab or witness notes." }
        ],
        correctVerdict: "supported_timeline",
        checkOptions: [
            { value: "", text: "-- Select the evidence check that tests this claim --" },
            { value: "ledger_match", text: "Item 04 ledger timestamps (17:48:12, 18:02:00, 18:04:09) match Hale's shift log." },
            { value: "crop_only", text: "The cropped viral screenshot contains the full 18:04 server log." },
            { value: "news_only", text: "The online news article independently audited Terminal #2." }
        ],
        correctCheck: "ledger_match"
    },
    {
        id: "reach",
        code: "PROMPT 03 // AUDIENCE REACH",
        question: "Does the viral screenshot prove that every citizen saw the warning before it vanished?",
        aiResponse: "\"Because the screenshot circulated widely at 18:14, every resident in Aether City clearly saw the emergency banner before it left the feed.\"",
        confidenceLabel: "AI CONFIDENCE: HIGH (UNSUPPORTED)",
        caveatHint: "Audit check: A cropped capture and viral reposts do not establish universal viewership across the whole city.",
        verdictOptions: [
            { value: "", text: "-- Audit the AI's explanation --" },
            { value: "misleading_reach", text: "Misleading — leaps from one cropped capture and viral shares to 'every resident'." },
            { value: "supported_every", text: "Supported — the screenshot includes a full citywide read-receipt log." },
            { value: "no_banner", text: "Contradicted — Mira Solis never saw any notice before 18:00." }
        ],
        correctVerdict: "misleading_reach",
        checkOptions: [
            { value: "", text: "-- Select the evidence check that tests this claim --" },
            { value: "partial_view", text: "Screenshot is cropped (640×310) and shows one resident's capture, not citywide read logs." },
            { value: "ttl_skip", text: "V1 never appeared at 17:48 according to the server ledger." },
            { value: "auto_all", text: "An automatic timer guarantees every phone screen displayed the banner." }
        ],
        correctCheck: "partial_view"
    }
];

const aiReconciliationPairs = {
    "ai_motive|ev_motive": {
        label: "AI Claim (Cover-Up Proven Ruled Out) ↔ Unverified Intent vs. Logged Timer",
        explanation: "Records document the 18:02 banner transition and 18:04 maintenance update, while internal intent cannot be treated as a proven blanket certainty."
    },
    "ai_timeline|ev_ledger": {
        label: "AI Claim (17:48 / 18:02 / 18:04 Sequence) ↔ 18:02 Banner Exit & 18:04 V2 Log",
        explanation: "The publication ledger directly supports the recorded sequence of V1 publication, 18:02 banner removal, and 18:04 V2 posting."
    },
    "ai_every|ev_reach": {
        label: "AI Claim (Every Citizen Saw Banner) ↔ Cropped Capture & Single User",
        explanation: "A single cropped screenshot and social shares do not prove every citizen saw the notice before 18:02 pm."
    }
};

const aiPromptList = document.getElementById("aiPromptList");
const aiAuditedCount = document.getElementById("aiAuditedCount");
const aiResponseBox = document.getElementById("aiResponseBox");
const aiAuditInstruction = document.getElementById("aiAuditInstruction");
const aiVerdictSelect = document.getElementById("aiVerdictSelect");
const aiCheckSelect = document.getElementById("aiCheckSelect");
const submitAiAuditBtn = document.getElementById("submitAiAuditBtn");
const aiAuditFeedback = document.getElementById("aiAuditFeedback");

const aiNodeButtons = document.querySelectorAll(".node-btn[data-ainode]");
const aiLinkBtn = document.getElementById("aiLinkBtn");
const aiClearBtn = document.getElementById("aiClearBtn");
const aiReconciledCount = document.getElementById("aiReconciledCount");
const aiLinkFeedback = document.getElementById("aiLinkFeedback");
const aiLinkedList = document.getElementById("aiLinkedList");

const aiCheckAsked = document.getElementById("aiCheckAsked");
const aiCheckAudited = document.getElementById("aiCheckAudited");
const aiCheckLinks = document.getElementById("aiCheckLinks");
const aiCentreStatus = document.getElementById("aiCentreStatus");
const finishAiCentre = document.getElementById("finishAiCentre");

let queriedAiIds = new Set();
let auditedAiIds = new Set();
let savedAiAudits = {};
let activeAiId = null;
let selectedAiNodes = [];
let reconciledAiLinks = new Set();
let aiCentreInitialized = false;

function updateAiCentreProgress() {
    if (aiAuditedCount) aiAuditedCount.textContent = `Explanations audited: ${auditedAiIds.size} / 3`;
    if (aiReconciledCount) aiReconciledCount.textContent = `Pairs reconciled: ${reconciledAiLinks.size} / 3`;

    if (queriedAiIds.size === 3 && aiCheckAsked) {
        aiCheckAsked.textContent = "✓ 3 AI prompts queried";
        aiCheckAsked.classList.add("done");
    }
    if (auditedAiIds.size === 3 && aiCheckAudited) {
        aiCheckAudited.textContent = "✓ 3 AI explanations audited";
        aiCheckAudited.classList.add("done");
    }
    if (reconciledAiLinks.size === 3 && aiCheckLinks) {
        aiCheckLinks.textContent = "✓ 3 Claim-evidence links reconciled";
        aiCheckLinks.classList.add("done");
    }

    if (queriedAiIds.size === 3 && auditedAiIds.size === 3 && reconciledAiLinks.size === 3 && aiCentreStatus && finishAiCentre) {
        aiCentreStatus.textContent = "AI Analysis Centre complete. All explanations audited and reconciled against evidence.";
        finishAiCentre.hidden = false;
    }
}

function renderAiPrompts() {
    if (!aiPromptList) return;
    aiPromptList.innerHTML = "";
    aiPrompts.forEach(item => {
        const btn = document.createElement("button");
        btn.type = "button";
        const isSelected = item.id === activeAiId;
        const isAudited = auditedAiIds.has(item.id);
        btn.className = "ai-prompt-btn card-3d" + (isSelected ? " is-selected" : "") + (isAudited ? " is-audited" : "");

        const statusLabel = isAudited ? "Audited ✓" : (queriedAiIds.has(item.id) ? "Needs Audit" : "Ask AI");
        btn.innerHTML = `
            <div class="ai-prompt-meta">
                <span class="case-code">${item.code}</span>
                <span class="artifact-badge ${isAudited ? "verified" : "pending"}">${statusLabel}</span>
            </div>
            <span class="ai-prompt-text">${item.question}</span>
        `;

        btn.addEventListener("click", () => {
            if (!queriedAiIds.has(item.id)) {
                queriedAiIds.add(item.id);
                investigationTelemetry.aiPromptsQueried = queriedAiIds.size;
                logTelemetryEvent("STOP 05 // AI AUDIT", `Queried Bureau AI on ${item.code}.`);
            }
            activeAiId = item.id;
            renderAiPrompts();
            renderAiInspector(item.id);
            updateAiCentreProgress();
        });

        aiPromptList.appendChild(btn);
    });
}

function renderAiInspector(promptId) {
    const item = aiPrompts.find(p => p.id === promptId);
    if (!item) {
        if (aiResponseBox) aiResponseBox.innerHTML = `<p class="clue-readout-label">Ask a question on the left to inspect the AI assistant's explanation.</p>`;
        if (aiVerdictSelect) aiVerdictSelect.disabled = true;
        if (aiCheckSelect) aiCheckSelect.disabled = true;
        if (submitAiAuditBtn) submitAiAuditBtn.disabled = true;
        return;
    }

    if (aiResponseBox) {
        aiResponseBox.innerHTML = `
            <div class="ai-bubble-header">
                <span>BUREAU AI ASSISTANT // RESPONSE</span>
                <span class="ai-confidence-tag">${item.confidenceLabel}</span>
            </div>
            <blockquote>${item.aiResponse}</blockquote>
            <p class="ai-caveat-hint">${item.caveatHint}</p>
        `;
    }

    if (aiVerdictSelect) {
        aiVerdictSelect.innerHTML = "";
        item.verdictOptions.forEach(opt => {
            const option = document.createElement("option");
            option.value = opt.value;
            option.textContent = opt.text;
            aiVerdictSelect.appendChild(option);
        });
    }

    if (aiCheckSelect) {
        aiCheckSelect.innerHTML = "";
        item.checkOptions.forEach(opt => {
            const option = document.createElement("option");
            option.value = opt.value;
            option.textContent = opt.text;
            aiCheckSelect.appendChild(option);
        });
    }

    if (aiVerdictSelect) aiVerdictSelect.disabled = false;
    if (aiCheckSelect) aiCheckSelect.disabled = false;
    if (submitAiAuditBtn) submitAiAuditBtn.disabled = false;

    if (auditedAiIds.has(promptId) && savedAiAudits[promptId]) {
        if (aiVerdictSelect) aiVerdictSelect.value = savedAiAudits[promptId].verdict;
        if (aiCheckSelect) aiCheckSelect.value = savedAiAudits[promptId].check;
        if (aiAuditInstruction) aiAuditInstruction.textContent = "Evidence audit logged for this AI explanation.";
        if (aiAuditFeedback) aiAuditFeedback.textContent = "Audit verified and recorded.";
    } else {
        if (aiAuditInstruction) aiAuditInstruction.textContent = "Compare the AI's explanation against the lab ledger, documents, and witness records.";
        if (aiAuditFeedback) aiAuditFeedback.textContent = "";
    }
}

function clearAiNodeSelection() {
    selectedAiNodes = [];
    aiNodeButtons.forEach(btn => btn.classList.remove("is-picked"));
}

function initAiCentre() {
    if (!aiCentreInitialized) {
        if (submitAiAuditBtn) {
            submitAiAuditBtn.addEventListener("click", () => {
                const item = aiPrompts.find(p => p.id === activeAiId);
                if (!item) return;

                const chosenVerdict = aiVerdictSelect.value;
                const chosenCheck = aiCheckSelect.value;

                if (!chosenVerdict || !chosenCheck) {
                    aiAuditFeedback.textContent = "Choose both an evidence rating and a supporting evidence check.";
                    return;
                }

                if (chosenVerdict !== item.correctVerdict || chosenCheck !== item.correctCheck) {
                    investigationTelemetry.aiAuditMistakes += 1;
                    logTelemetryEvent("STOP 05 // AI AUDIT PENALTY", `Failed evidence audit check on ${item.code}.`, true);
                    aiAuditFeedback.textContent = "Check the AI wording carefully against the ledger timestamps, screenshot crop, and witness records.";
                    return;
                }

                if (!auditedAiIds.has(item.id)) {
                    auditedAiIds.add(item.id);
                    investigationTelemetry.aiAuditsCompleted = auditedAiIds.size;
                    logTelemetryEvent("STOP 05 // AI AUDIT", `Verified AI explanation audit for ${item.code}.`);
                }

                savedAiAudits[item.id] = { verdict: chosenVerdict, check: chosenCheck };
                aiAuditInstruction.textContent = "Evidence audit logged for this AI explanation.";
                aiAuditFeedback.textContent = "Audit verified and recorded.";
                renderAiPrompts();
                updateAiCentreProgress();
            });
        }

        aiNodeButtons.forEach(btn => {
            btn.addEventListener("click", () => {
                const key = btn.dataset.ainode;
                if (selectedAiNodes.includes(key)) {
                    selectedAiNodes = selectedAiNodes.filter(k => k !== key);
                    btn.classList.remove("is-picked");
                    return;
                }

                if (selectedAiNodes.length >= 2) {
                    const removed = selectedAiNodes.shift();
                    const oldBtn = document.querySelector(`.node-btn[data-ainode="${removed}"]`);
                    if (oldBtn) oldBtn.classList.remove("is-picked");
                }

                selectedAiNodes.push(key);
                btn.classList.add("is-picked");
            });
        });

        if (aiClearBtn) {
            aiClearBtn.addEventListener("click", () => {
                clearAiNodeSelection();
                aiLinkFeedback.textContent = "Selection cleared. Select one AI claim and one evidence finding.";
            });
        }

        if (aiLinkBtn) {
            aiLinkBtn.addEventListener("click", () => {
                if (selectedAiNodes.length !== 2) {
                    aiLinkFeedback.textContent = "Select two items first — one AI claim and one evidence finding.";
                    return;
                }

                const pairKey = [...selectedAiNodes].sort().join("|");
                const match = aiReconciliationPairs[pairKey];

                if (!match) {
                    investigationTelemetry.aiLinkMistakes += 1;
                    logTelemetryEvent("STOP 05 // AI AUDIT PENALTY", "Attempted an invalid AI claim-to-evidence pairing.", true);
                    aiLinkFeedback.textContent = "Those two items do not pair directly. Match each AI claim with its corresponding evidence finding.";
                    clearAiNodeSelection();
                    return;
                }

                if (reconciledAiLinks.has(pairKey)) {
                    aiLinkFeedback.textContent = "That claim-evidence reconciliation is already recorded.";
                    clearAiNodeSelection();
                    return;
                }

                reconciledAiLinks.add(pairKey);
                investigationTelemetry.aiLinksReconciled = reconciledAiLinks.size;
                logTelemetryEvent("STOP 05 // AI AUDIT", `Reconciled AI claim: ${match.label}.`);

                const li = document.createElement("li");
                li.innerHTML = `<strong>${match.label}</strong>${match.explanation}`;
                aiLinkedList.appendChild(li);

                aiLinkFeedback.textContent = `Reconciliation logged (${reconciledAiLinks.size} / 3): ${match.label}`;
                clearAiNodeSelection();
                updateAiCentreProgress();
            });
        }

        if (finishAiCentre) {
            finishAiCentre.addEventListener("click", () => {
                routeItems[4].className = "done";
                routeItems[5].className = "current";

                aiCentreScreen.hidden = true;
                verdictRoomScreen.hidden = false;
                window.scrollTo(0, 0);
                renderVerdictRoom();
            });
        }

        aiCentreInitialized = true;
    }

    renderAiPrompts();
    renderAiInspector(activeAiId);
    updateAiCentreProgress();
}

/* ---------- Case 001: Stage 4: Verdict Room (Stop 06) ---------- */
const verdictRoomScreen = document.getElementById("verdictRoom");
const verdictTotalScoreEl = document.getElementById("verdictTotalScore");
const verdictRankBadgeEl = document.getElementById("verdictRankBadge");
const verdictAccuracySummaryEl = document.getElementById("verdictAccuracySummary");
const scoreAccountabilityEl = document.getElementById("scoreAccountability");
const scoreIntegrityEl = document.getElementById("scoreIntegrity");
const scoreResponsibilityEl = document.getElementById("scoreResponsibility");
const noteAccountabilityEl = document.getElementById("noteAccountability");
const noteIntegrityEl = document.getElementById("noteIntegrity");
const noteResponsibilityEl = document.getElementById("noteResponsibility");
const verdictActionLogEl = document.getElementById("verdictActionLog");
const returnToCasesBtn = document.getElementById("returnToCasesBtn");
const restartCaseBtn = document.getElementById("restartCaseBtn");

function renderVerdictRoom() {
    const scores = computeVerdictScores();
    const t = investigationTelemetry;

    if (verdictTotalScoreEl) verdictTotalScoreEl.textContent = scores.total;
    if (verdictRankBadgeEl) verdictRankBadgeEl.textContent = scores.rank;

    const trophyWrap = document.getElementById("verdictTrophyWrap");
    const trophySvg = document.getElementById("verdictTrophySvg");
    if (trophyWrap && trophySvg) {
        let accent = "#facc15";
        let border = "rgba(250, 204, 21, 0.45)";
        if (scores.total < 70) {
            accent = "#d97706";
            border = "rgba(217, 119, 6, 0.45)";
        } else if (scores.total < 85) {
            accent = "#cbd5e1";
            border = "rgba(203, 213, 225, 0.45)";
        }
        trophyWrap.style.borderColor = border;
        trophySvg.querySelectorAll("[stroke]").forEach(el => el.setAttribute("stroke", accent));
        trophySvg.querySelectorAll("polygon").forEach(el => el.setAttribute("fill", accent));
    }

    if (verdictAccuracySummaryEl) {
        verdictAccuracySummaryEl.textContent =
            scores.totalMistakes === 0
                ? "100% precision across all evidence audits, witness evaluations, and claim reconciliations."
                : `${scores.totalMistakes} unsupported classification or pairing attempt${scores.totalMistakes > 1 ? "s" : ""} recorded across Stops 03–05.`;
    }

    if (scoreAccountabilityEl) scoreAccountabilityEl.textContent = `${scores.accountability} / 35`;
    if (scoreIntegrityEl) scoreIntegrityEl.textContent = `${scores.integrity} / 35`;
    if (scoreResponsibilityEl) scoreResponsibilityEl.textContent = `${scores.responsibility} / 30`;

    if (noteAccountabilityEl) {
        noteAccountabilityEl.textContent =
            `Collected ${t.newsExhibitsCollected}/3 newsroom exhibits, reviewed ${t.labCluesReviewed + t.witnessCluesReviewed}/6 case briefs, asked ${t.witnessQuestionsAsked}/6 witness questions, and queried ${t.aiPromptsQueried}/3 AI prompts.`;
    }

    if (noteIntegrityEl) {
        noteIntegrityEl.textContent =
            scores.totalEvalMistakes === 0
                ? `Verified all 4 forensic artifacts, 2 witness testimonies, and 3 AI explanations on the first attempt with zero false logs.`
                : `Completed all 9 forensic & AI evaluations with ${scores.totalEvalMistakes} incorrect classification attempt${scores.totalEvalMistakes > 1 ? "s" : ""} penalized.`;
    }

    if (noteResponsibilityEl) {
        noteResponsibilityEl.textContent =
            scores.totalLinkMistakes === 0
                ? `Established all 9 evidence correlations across the Lab, Witness Room, and AI Centre without jumping to unsupported conclusions.`
                : `Established all 9 corroborating links with ${scores.totalLinkMistakes} mismatched pairing attempt${scores.totalLinkMistakes > 1 ? "s" : ""} penalized.`;
    }

    if (verdictActionLogEl) {
        verdictActionLogEl.innerHTML = "";
        t.actionLog.forEach(entry => {
            const li = document.createElement("li");
            if (entry.isPenalty) {
                li.style.borderColor = "rgba(239, 68, 68, 0.5)";
            }
            li.innerHTML = `<strong>[${entry.timestamp}] ${entry.stage}</strong>${entry.detail}`;
            verdictActionLogEl.appendChild(li);
        });
    }

    if (routeItems && routeItems[5]) routeItems[5].className = "done";
}

function resetAllCase001State() {
    resetInvestigationTelemetry();

    collectedEvidence.clear();
    collectButtons.forEach(btn => {
        btn.disabled = false;
        btn.textContent = "Collect evidence";
    });
    if (evidenceCount) evidenceCount.textContent = "Evidence collected: 0 / 3";
    if (newsStatus) newsStatus.textContent = "Examine all three exhibits.";
    if (finishNewsroom) finishNewsroom.hidden = true;

    reviewedClues.clear();
    verifiedArtifacts.clear();
    savedAssessments = {};
    activeArtifactKey = "screenshot";
    selectedNodes = [];
    establishedLinks.clear();
    cluePills.forEach((pill, i) => {
        pill.classList.remove("is-active", "is-reviewed");
        const st = document.getElementById(`clueState${i}`);
        if (st) st.textContent = "Click to inspect";
    });
    if (clueReadout) clueReadout.innerHTML = `<p class="clue-readout-label">Select a transferred clue above to review its newsroom intake notes.</p>`;
    artifactCards.forEach(card => {
        card.classList.remove("is-verified");
        const key = card.dataset.artifact;
        const badge = document.getElementById(`badge-${key}`);
        if (badge) {
            badge.textContent = "Uninspected";
            badge.className = "artifact-badge pending";
        }
    });
    if (linkedPairsList) linkedPairsList.innerHTML = "";
    if (checkClues) {
        checkClues.textContent = "○ 3 Newsroom clues reviewed";
        checkClues.classList.remove("done");
    }
    if (checkArtifacts) {
        checkArtifacts.textContent = "○ 4 Lab artifacts verified";
        checkArtifacts.classList.remove("done");
    }
    if (checkLinks) {
        checkLinks.textContent = "○ 3 Evidence links established";
        checkLinks.classList.remove("done");
    }
    if (labStatus) labStatus.textContent = "Complete all three laboratory steps to unlock the Witness Room.";
    if (finishLab) finishLab.hidden = true;

    wReviewedClues.clear();
    activeWitnessKey = "devon";
    askedQuestions = { devon: new Set(), mira: new Set() };
    lastAskedIndex = { devon: null, mira: null };
    evaluatedWitnesses.clear();
    savedWitnessEvals = {};
    selectedWNodes = [];
    establishedWLinks.clear();
    wCluePills.forEach((pill, i) => {
        pill.classList.remove("is-active", "is-reviewed");
        const st = document.getElementById(`wClueState${i}`);
        if (st) st.textContent = "Click to inspect";
    });
    if (wClueReadout) wClueReadout.innerHTML = `<p class="clue-readout-label">Inspect each clue from the Digital Newsroom before questioning the witnesses.</p>`;
    witnessTabs.forEach(tab => {
        tab.classList.remove("is-evaluated");
        const key = tab.dataset.witness;
        const badge = document.getElementById(`wBadge-${key}`);
        if (badge) {
            badge.textContent = "Pending";
            badge.className = "artifact-badge pending";
        }
    });
    if (wLinkedList) wLinkedList.innerHTML = "";
    if (wCheckClues) {
        wCheckClues.textContent = "○ 3 Newsroom clues reviewed";
        wCheckClues.classList.remove("done");
    }
    if (wCheckWitnesses) {
        wCheckWitnesses.textContent = "○ 2 Witnesses interviewed & evaluated";
        wCheckWitnesses.classList.remove("done");
    }
    if (wCheckLinks) {
        wCheckLinks.textContent = "○ 3 Evidence links identified";
        wCheckLinks.classList.remove("done");
    }
    if (witnessRoomStatus) witnessRoomStatus.textContent = "Complete all Witness Room objectives to unlock the AI Analysis Centre.";
    if (finishWitnessRoom) finishWitnessRoom.hidden = true;

    queriedAiIds.clear();
    auditedAiIds.clear();
    savedAiAudits = {};
    activeAiId = null;
    selectedAiNodes = [];
    reconciledAiLinks.clear();
    if (aiLinkedList) aiLinkedList.innerHTML = "";
    if (aiCheckAsked) {
        aiCheckAsked.textContent = "○ 3 AI prompts queried";
        aiCheckAsked.classList.remove("done");
    }
    if (aiCheckAudited) {
        aiCheckAudited.textContent = "○ 3 AI explanations audited";
        aiCheckAudited.classList.remove("done");
    }
    if (aiCheckLinks) {
        aiCheckLinks.textContent = "○ 3 Claim-evidence links reconciled";
        aiCheckLinks.classList.remove("done");
    }
    if (aiCentreStatus) aiCentreStatus.textContent = "Query, audit, and reconcile all three AI explanations to complete Stage 3.";
    if (finishAiCentre) {
        finishAiCentre.hidden = true;
        finishAiCentre.disabled = false;
        finishAiCentre.textContent = "Proceed to Verdict Room";
    }

    routeItems.forEach((li, idx) => {
        li.className = idx === 0 ? "current" : "";
    });
}

if (returnToCasesBtn) {
    returnToCasesBtn.addEventListener("click", () => {
        resetAllCase001State();
        verdictRoomScreen.hidden = true;
        casesScreen.hidden = false;
        window.scrollTo(0, 0);
    });
}

if (restartCaseBtn) {
    restartCaseBtn.addEventListener("click", () => {
        resetAllCase001State();
        verdictRoomScreen.hidden = true;
        launchCase001();
    });
}

/* ---------- Investigator Name & AdminPSBBTest Bypass ---------- */
const investigatorNameInput = document.getElementById("investigatorNameInput");
const nameGateError = document.getElementById("nameGateError");
const adminTestJumpBar = document.getElementById("adminTestJumpBar");

let investigatorName = "";
let isAdminBypass = false;

if (investigatorNameInput) {
    investigatorNameInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && startButton) {
            e.preventDefault();
            startButton.click();
        }
    });
}

function autoFillAdminVerdicts() {
    if (!isAdminBypass) return;

    // Auto-fill Case 002 Verdict forms if rendered
    if (typeof case002VerdictClaims !== "undefined") {
        const allC2 = [case002VerdictClaims.main, ...(case002VerdictClaims.supporting || [])];
        allC2.forEach(item => {
            const labelEl = document.getElementById(`vlabel-${item.id}`);
            const reasonEl = document.getElementById(`vreason-${item.id}`);
            if (labelEl && item.correctLabel) labelEl.value = item.correctLabel;
            if (reasonEl && !reasonEl.value.trim()) {
                reasonEl.value = "Verified against official municipal logs, metadata timestamps, and witness cross-checks.";
            }
        });
    }

    // Auto-fill Case 003 Verdict forms if rendered
    if (typeof case003VerdictClaims !== "undefined") {
        case003VerdictClaims.forEach(item => {
            const labelEl = document.getElementById(`c3-vlabel-${item.id}`);
            const reasonEl = document.getElementById(`c3-vreason-${item.id}`);
            if (labelEl && item.correctLabel) labelEl.value = item.correctLabel;
            if (reasonEl && !reasonEl.value.trim()) {
                reasonEl.value = "Verified against official archive revision logs, signed records, and witness testimony.";
            }
        });
    }
}

function applyAdminBypassPerks() {
    if (!isAdminBypass) return;

    if (adminTestJumpBar) adminTestJumpBar.hidden = false;

    // Unlock and reveal all progression buttons across Cases 001, 002, and 003
    [
        acceptCase, finishNewsroom, finishLab, finishWitnessRoom, finishAiCentre,
        acceptCase002, finishIntake002, finishLab002, finishWitness002, finishAiCentre002, c2OpenCompletionBtn,
        acceptCase003, finishIntake003, finishLab003, finishWitness003, finishAiCentre003, c3OpenCompletionBtn
    ].forEach(btn => {
        if (btn) {
            btn.hidden = false;
            btn.disabled = false;
        }
    });

    // Enable disabled selects/buttons in witness & AI panels
    [
        c2wClassifySelect, c2wFactSelect, c2wSubmitEvalBtn,
        c2AiLabelSelect, c2AiEvidenceSelect, c2SubmitAiAuditBtn,
        c3wRoleSelect, c3wLimitSelect, c3wSubmitEvalBtn,
        c3AiLabelSelect, c3AiEvidenceSelect, c3SubmitAiAuditBtn,
        witnessVerdictSelect, witnessReasonSelect, submitWitnessEvalBtn,
        aiVerdictSelect, aiCheckSelect, submitAiAuditBtn
    ].forEach(el => {
        if (el) el.disabled = false;
    });

    autoFillAdminVerdicts();
}

function hideAllCaseScreens() {
    if (typeof window.closeAetherCityHub === "function") {
        window.closeAetherCityHub();
    }
    [
        introEl, casesScreen, document.getElementById("aetherHub3D"),
        hq, newsroom, labScreen, witnessRoomScreen, aiCentreScreen, verdictRoomScreen,
        hq002, newsroom002, lab002, witnessRoom002Screen, aiCentre002Screen, verdictRoom002Screen, completion002Screen,
        hq003, newsroom003, lab003, witnessRoom003Screen, aiCentre003Screen, verdictRoom003Screen, completion003Screen
    ].forEach(el => {
        if (el) el.hidden = true;
    });
}

function adminJumpTo(target) {
    if (!isAdminBypass) return;
    stopDemo();
    hideAllCaseScreens();
    applyAdminBypassPerks();

    const [caseId, stage] = target.split(":");
    window.scrollTo(0, 0);

    if (caseId === "hub" && typeof window.openAetherCityHub === "function") {
        window.openAetherCityHub();
        return;
    }

    if (caseId === "001") {
        if (stage === "hq") { hq.hidden = false; resetHqBriefing(); }
        if (stage === "newsroom") { newsroom.hidden = false; }
        if (stage === "lab") { labScreen.hidden = false; initEvidenceLab(); }
        if (stage === "witness") { witnessRoomScreen.hidden = false; initWitnessRoom(); }
        if (stage === "ai") { aiCentreScreen.hidden = false; initAiCentre(); }
        if (stage === "verdict") { verdictRoomScreen.hidden = false; renderVerdictRoom(); }
    } else if (caseId === "002") {
        if (stage === "hq") { hq002.hidden = false; resetHqBriefing002(); }
        if (stage === "intake") { newsroom002.hidden = false; }
        if (stage === "lab") { lab002.hidden = false; initCase002Lab(); }
        if (stage === "witness") { witnessRoom002Screen.hidden = false; initCase002WitnessRoom(); }
        if (stage === "ai") { aiCentre002Screen.hidden = false; initCase002AiCentre(); }
        if (stage === "verdict") { verdictRoom002Screen.hidden = false; renderCase002VerdictRoom(); }
    } else if (caseId === "003") {
        if (stage === "hq") { hq003.hidden = false; resetHqBriefing003(); }
        if (stage === "intake") { newsroom003.hidden = false; }
        if (stage === "lab") { lab003.hidden = false; initCase003Lab(); }
        if (stage === "witness") { witnessRoom003Screen.hidden = false; initCase003WitnessRoom(); }
        if (stage === "ai") { aiCentre003Screen.hidden = false; initCase003AiCentre(); }
        if (stage === "verdict") { verdictRoom003Screen.hidden = false; renderCase003VerdictRoom(); }
    }

    applyAdminBypassPerks();
}

document.querySelectorAll("[data-admin-jump]").forEach(btn => {
    btn.addEventListener("click", () => adminJumpTo(btn.dataset.adminJump));
});
// --- 1. CONFIGURATION ---
const urlParams = new URLSearchParams(window.location.search);
const locKey = urlParams.get('loc') || 'dildar'; 
const DAYS_TO_MATURITY = 7; 

const locations = {
    dildar: { name: 'Dildar Nagar', sky: 'bg-dildar', soilClass: 'soil-alluvial', soilName: 'Alluvial Soil' },
    varanasi: { name: 'Varanasi', sky: 'bg-varanasi', soilClass: 'soil-alluvial', soilName: 'Alluvial Soil' },
    ranchi: { name: 'Ranchi', sky: 'bg-ranchi', soilClass: 'soil-red', soilName: 'Red Laterite' },
    bangalore: { name: 'Bangalore', sky: 'bg-bangalore', soilClass: 'soil-red', soilName: 'Red Loamy' },
    vizag: { name: 'Vishakhapatnam', sky: 'bg-vizag', soilClass: 'soil-sandy', soilName: 'Sandy Loam' },
    vadodara: { name: 'Vadodara', sky: 'bg-vadodara', soilClass: 'soil-black', soilName: 'Black Cotton' }
};

const currentLoc = locations[locKey];
const masterTL = gsap.timeline({ paused: true });
let isPlaying = false;

function init() {
    document.getElementById('locDisplay').innerText = `LOC: ${currentLoc.name.toUpperCase()}`;
    document.getElementById('sky').className = `absolute inset-0 transition-colors duration-[2000ms] ${currentLoc.sky}`;
    document.getElementById('soilLayer').classList.add(currentLoc.soilClass);

    // Reset Visuals
    const stem = document.getElementById('stem');
    const len = stem.getTotalLength();
    gsap.set(stem, { strokeDasharray: len, strokeDashoffset: len });
    gsap.set([".rose-part"], { scale: 0 });
    document.getElementById('roseSVG').style.filter = "none";

    // Build Timeline
    masterTL.clear(); 
    masterTL.to(stem, { strokeDashoffset: 0, duration: 3, ease: "power1.out" })
            .to("#thorn1", { scale: 1, duration: 0.5, ease: "back.out" }, 0.5)
            .to("#leaf1", { scale: 1, duration: 1, ease: "elastic.out(1, 0.5)" }, 0.8)
            .to("#thorn2", { scale: 1, duration: 0.5, ease: "back.out" }, 1.2)
            .to("#leaf2", { scale: 1, duration: 1, ease: "elastic.out(1, 0.5)" }, 1.5)
            .to("#leaf3", { scale: 1, duration: 1, ease: "elastic.out(1, 0.5)" }, 2.0)
            .to("#flower", { scale: 1, duration: 1, ease: "back.out(1.2)" }, 2.5)
            .to("#petal-core", { scale: 1, duration: 0.5 }, 2.8)
            .to("#petal-inner", { scale: 1, duration: 0.8 }, 3.0)
            .to("#petal-outer", { scale: 1, duration: 1 }, 3.2);

    gsap.to("#roseSVG", { rotation: 2, transformOrigin: "bottom center", yoyo: true, repeat: -1, duration: 3, ease: "sine.inOut" });

    // Initial Date
    const now = new Date();
    const localIso = new Date(now.getTime() - (now.getTimezoneOffset() * 60000)).toISOString().slice(0, 16);
    document.getElementById('targetDateInput').value = localIso;
}

// --- CELESTIAL ENGINE (Day/Night Cycle) ---
function updateEnvironment(simDate) {
    const hours = simDate.getHours() + (simDate.getMinutes() / 60);
    const celestial = document.getElementById('celestial');
    const nightLayer = document.getElementById('nightLayer');

    // Sun/Moon Cycle Logic (Simplified: Sunrise 6AM, Sunset 6PM)
    let isDay = hours >= 6 && hours < 18;
    let progress = 0; // 0 to 1 across the sky

    if (isDay) {
        // DAYTIME (06:00 to 18:00)
        progress = (hours - 6) / 12; // 0 at 6am, 1 at 6pm
        
        // Sun Visuals
        celestial.style.background = "#facc15"; // Yellow
        celestial.style.boxShadow = "0 0 100px rgba(253,224,71,0.8)";
        
        // Sky Brightness
        nightLayer.style.opacity = "0"; // Hide Night Overlay
    } else {
        // NIGHTTIME (18:00 to 06:00)
        if(hours >= 18) progress = (hours - 18) / 12; // 18:00 to 24:00
        else progress = (hours + 6) / 12; // 00:00 to 06:00
        
        // Moon Visuals
        celestial.style.background = "#e2e8f0"; // White/Grey
        celestial.style.boxShadow = "0 0 60px rgba(255,255,255,0.3)";
        
        // Sky Darkness
        nightLayer.style.opacity = "1"; // Show Night Overlay
    }

    // Move Celestial Body (Arc Movement)
    // X: 0% (Left) to 100% (Right)
    // Y: High in middle, Low at edges
    const xPos = progress * 100;
    const yPos = Math.sin(progress * Math.PI) * 50; // Arc Height

    celestial.style.left = `${xPos}%`;
    celestial.style.bottom = `${20 + yPos}%`; 
}

function updateTimeDisplay(startDate, endDate, progress) {
    const totalMs = endDate - startDate;
    const currentMs = startDate.getTime() + (totalMs * progress);
    const simDate = new Date(currentMs);

    // Update Clock UI
    const d = String(simDate.getDate()).padStart(2, '0');
    const m = String(simDate.getMonth() + 1).padStart(2, '0');
    const y = simDate.getFullYear();
    const hh = String(simDate.getHours()).padStart(2, '0');
    const mm = String(simDate.getMinutes()).padStart(2, '0');
    document.getElementById('simDate').innerText = `${d}/${m}/${y}`;
    document.getElementById('simClock').innerText = `${hh}:${mm}`;

    // Update Sun/Moon & Sky
    updateEnvironment(simDate);
}

async function toggleSim() {
    const btn = document.getElementById('playBtn');
    const btnText = btn.querySelector('span');
    const btnIcon = btn.querySelector('i');
    
    // UI Panels
    const timePanel = document.getElementById('timePanel');
    const leftPanel = document.getElementById('liveDataPanel');
    const rightPanel = document.getElementById('analysisPanel');
    const roseSVG = document.getElementById('roseSVG');

    if (isPlaying) {
        isPlaying = false;
        masterTL.pause();
        btnIcon.innerText = "play_arrow";
        btnText.innerText = "RESUME";
        btn.classList.replace('from-red-600', 'from-emerald-600');
        btn.classList.replace('to-red-500', 'to-green-500');
    } else {
        const targetVal = document.getElementById('targetDateInput').value;
        if(!targetVal) return alert("Please set a harvest date first.");

        const now = new Date();
        const targetDate = new Date(targetVal);
        if (targetDate <= now) return alert("Target date must be in the future!");

        btnIcon.innerText = "sync";
        btnText.innerText = "BIO-ANALYZING...";
        
        try {
            // UPDATED: Points to your live Render server
            const response = await fetch('https://baghban-eba-teambones.onrender.com/predict', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    location: currentLoc.name,
                    soil: currentLoc.soilName
                })
            });

            const data = await response.json();
            if(data.error) throw new Error(data.error);

            // 1. Fill Data
            document.getElementById('liveTemp').innerText = `${Math.round(data.temp)}°`;
            document.getElementById('liveHumid').innerText = `${data.humidity}%`;
            document.getElementById('liveWind').innerText = `${data.wind}km`;
            document.getElementById('liveDesc').innerText = data.desc;

            // 2. BIO-LOGIC
            const stats = data.analysis;
            const health = stats.health;
            
            const diffMs = targetDate - now;
            const diffDays = diffMs / (1000 * 60 * 60 * 24);
            let timeCap = diffDays / DAYS_TO_MATURITY;
            if (timeCap > 1) timeCap = 1;

            let healthCap = health / 100; 
            let finalGrowth = Math.min(timeCap, healthCap);
            if (finalGrowth < 0.1) finalGrowth = 0.1;

            // 3. DYNAMIC ANIMATION
            masterTL.clear();
            const stem = document.getElementById('stem');
            masterTL.to(stem, { strokeDashoffset: 0, duration: 3, ease: "power1.out" });

            if (finalGrowth > 0.3) {
                masterTL.to("#thorn1", { scale: 1, duration: 0.5 }, 0.5)
                        .to("#leaf1", { scale: 1, duration: 1 }, 0.8)
                        .to("#thorn2", { scale: 1, duration: 0.5 }, 1.2);
            }
            if (finalGrowth > 0.5) {
                masterTL.to("#leaf2", { scale: 1, duration: 1 }, 1.5)
                        .to("#leaf3", { scale: 1, duration: 1 }, 2.0);
            }
            if (finalGrowth > 0.8) {
                masterTL.to("#flower", { scale: 1, duration: 1, ease: "back.out(1.2)" }, 2.5)
                        .to("#petal-core", { scale: 1, duration: 0.5 }, 2.8)
                        .to("#petal-inner", { scale: 1, duration: 0.8 }, 3.0)
                        .to("#petal-outer", { scale: 1, duration: 1 }, 3.2);
            } else {
                stats.log += " (Stunted: Failed to bloom)";
            }

            // Wither Logic
            if (health < 40) {
                gsap.to(roseSVG, { filter: "grayscale(100%) sepia(100%) hue-rotate(-50deg) saturate(300%)", duration: 5 });
                stats.log = "CRITICAL FAILURE: Plant withered.";
            } else {
                roseSVG.style.filter = "none";
            }

            // Update Report UI
            document.getElementById('healthScore').innerText = `${health}%`;
            document.getElementById('healthBar').style.width = `${health}%`;
            document.getElementById('reportHeight').innerText = `${(stats.height_cm * finalGrowth).toFixed(1)} cm`;
            document.getElementById('reportSize').innerText = (finalGrowth > 0.8) ? `${stats.flower_cm} cm` : "0 cm";
            document.getElementById('reportYield').innerText = `${(stats.yield_mass * finalGrowth).toFixed(2)} kg`;
            document.getElementById('reportQuality').innerText = (finalGrowth > 0.8) ? stats.quality : "Immature";
            document.getElementById('reportLog').innerText = stats.log;

            const qEl = document.getElementById('reportQuality');
            if(finalGrowth < 0.8) qEl.className = "text-sm font-black text-slate-400";
            else if(health > 80) qEl.className = "text-sm font-black text-emerald-400";
            else qEl.className = "text-sm font-black text-yellow-400";

            // Show UI
            leftPanel.classList.remove('hidden'); leftPanel.classList.add('flex');
            rightPanel.classList.remove('hidden'); rightPanel.classList.add('flex');
            timePanel.classList.remove('hidden');

            // 4. EXECUTION
            isPlaying = true;
            btnIcon.innerText = "pause";
            btnText.innerText = "GROWING";
            btn.classList.replace('from-emerald-600', 'from-red-600');
            btn.classList.replace('to-green-500', 'to-red-500');

            const totalDuration = masterTL.totalDuration();
            const stopPoint = totalDuration * finalGrowth;
            let playSpeed = 5 * finalGrowth; 
            if (playSpeed < 2) playSpeed = 2;

            // *** THE TIME WARP LINK ***
            masterTL.eventCallback("onUpdate", function() {
                updateTimeDisplay(now, targetDate, this.progress() / finalGrowth);
            });

            masterTL.tweenTo(stopPoint, { duration: playSpeed, ease: "power1.inOut" });

        } catch (error) {
            console.error(error);
            // Hint for the user if the server is sleeping
            alert("Wake-up Call: The server is starting up. Please wait 30 seconds and try again!");
            btnIcon.innerText = "error";
            btnText.innerText = "OFFLINE";
        }
    }
}

function resetSim() {
    isPlaying = false;
    masterTL.pause();
    masterTL.progress(0);
    document.getElementById('roseSVG').style.filter = "none";
    
    document.getElementById('liveDataPanel').classList.add('hidden');
    document.getElementById('analysisPanel').classList.add('hidden');
    document.getElementById('timePanel').classList.add('hidden');
    document.getElementById('nightLayer').style.opacity = "0";

    const btn = document.getElementById('playBtn');
    btn.innerHTML = `<i class="material-icons">rocket_launch</i> <span>START</span>`;
    btn.classList.replace('from-red-600', 'from-emerald-600');
    btn.classList.replace('to-red-500', 'to-green-500');
}

init();
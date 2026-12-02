/* The ordinary weekly report owns time, pause, speed, seeking, and reduced motion. */
const StudentSeasonReport = (() => {
  const art = Object.create(null);
  const loading = new Map();
  const byCanvas = new WeakMap();
  const speakingMs = 300;
  const victoryMs = 180;

  function drawing(job, action) {
    if (!loading.has(job)) {
      const script = document.createElement("script");
      const ready = new Promise((resolve, reject) => {
        script.onload = resolve;
        script.onerror = reject;
      });
      script.src = (NSF_REL+"assets/v2/mockups/") + (job === "puppeteer" ? job : job + "-v2") + "/seasonal-report-art.js";
      loading.set(job, ready.catch(error => { loading.delete(job); throw error; }));
      document.head.append(script);
    }
    return loading.get(job).then(() => art[job][action]);
  }

  function paint(actor) {
    if (!actor.drawing || !actor.layer.isConnected) return;
    const visible = actor.frame >= 0;
    actor.layer.hidden = !visible;
    actor.base.style.visibility = visible ? "hidden" : "";
    if (visible) {
      displayOriginalCel(actor.layer, actor.drawing, actor.frame);
      actor.layer.dataset.frame = actor.frame;
    }
  }

  function shadow(canvas) {
    const actor = byCanvas.get(canvas);
    if (!actor?.drawing?.bounds || actor.frame < 0 || actor.layer.hidden) return null;
    const index = actor.frame, drawing = actor.drawing;
    const flip = actor.layer.style.transform === "scaleX(-1)";
    return ReportSpriteLayout.mask(drawing, index, actor.image, flip);
  }

  function mount(root, scene, students, normalDuration) {
    if (scene.phase !== "am" || scene.job) return null;
    const fireside = scene.season === "winter" && scene.trainingId === "sfire";
    const summer = scene.season === "summer" && ["sbeach", "smelon"].includes(scene.trainingId);
    if (!fireside && !summer) return null;
    const group = root.querySelector("#drStudents");
    const actors = [];
    students.forEach((student, index) => {
      if (student.state !== "trained") return;
      const seat = group.querySelector('[data-dr-student="' + index + '"]');
      const avatar = seat?.querySelector(".dr-avatar");
      const base = avatar?.firstElementChild;
      if (!base) return;
      const layer = document.createElement("span");
      layer.className = "dr-season-cel";
      layer.style.cssText = "position:absolute;left:-64px;top:-64px;width:256px;height:256px;transform-origin:50% 66.40625%;pointer-events:none";
      if (base.querySelector(".flip")) layer.style.transform = "scaleX(-1)";
      layer.hidden = true;
      avatar.append(layer);
      const action = fireside ? "fireside" : "summerwin";
      layer.dataset.seasonAction = action;
      layer.dataset.seasonJob = student.job;
      const actor = {seat, base, layer, job:student.job, frame:-1, drawing:null};
      const canvas = base.querySelector("canvas.spr");
      if (canvas) byCanvas.set(canvas, actor);
      actors.push(actor);
      drawing(student.job, action).then(async entry => {
        const image = new Image();
        image.src = entry.url;
        await image.decode();
        actor.image = image;
        actor.drawing = ReportSpriteLayout.registered(entry);
        paint(actor);
      }).catch(() => { /* Keep the ordinary report sprite when an asset is unavailable. */ });
    });
    if (!actors.length) return null;
    if (fireside) {
      const puppeteer = actors.findIndex(actor => actor.job === "puppeteer");
      if (puppeteer > 0) actors.unshift(...actors.splice(puppeteer, 1));
      actors.forEach((actor, index) => {
        const right = index % 2 === 1, row = Math.floor(index / 2);
        const count = Math.ceil((actors.length - (right ? 1 : 0)) / 2);
        const x = count < 2 ? 34 : 38 - 10 * row;
        const y = row % 2 ? 76 : 61;
        actor.seat.style.left = (right ? 100 - x : x) + "%";
        actor.seat.style.top = y + "%";
        actor.seat.style.zIndex = Math.round(y);
        actor.layer.style.transform = right ? "scaleX(-1)" : "";
      });
      const fire = document.createElement("img");
      fire.alt = "";
      fire.src = "assets/svar/season/fire.png";
      fire.style.cssText = "position:absolute;width:6%;left:47%;top:46%;pointer-events:none;image-rendering:pixelated";
      group.prepend(fire);
    }
    const duration = fireside ? Math.max(normalDuration, actors.length * 4 * speakingMs + speakingMs)
                              : normalDuration + 4 * victoryMs;
    return {actors, fireside, normalDuration, duration};
  }

  function tick(scene, elapsed, reduced) {
    if (!scene) return;
    const turn = Math.floor(elapsed / speakingMs);
    scene.actors.forEach((actor, index) => {
      let frame = -1;
      if (scene.fireside) {
        frame = !reduced && Math.floor(turn / 4) === index ? turn % 4 : 0;
      } else if (elapsed >= scene.normalDuration) {
        frame = reduced ? 3 : Math.min(3, Math.floor((elapsed - scene.normalDuration) / victoryMs));
      }
      if (actor.frame !== frame) {
        actor.frame = frame;
        paint(actor);
      }
    });
  }
  function preview() {
    const job = originalStudentArt.job;
    const jobs = [...new Set([job, "paladin", "wizard", "darkpriest"])].slice(0, 3);
    if (!S) newGame("계절 훈련 시험 학원");
    reportPlayerStop();
    const records = ["sfire", "smelon"].map((id, day) => ({
      day, phase:"am", trainingId:id, training:TR[id].n, season:TR[id].season,
      facility:day === 0 ? "library" : "beach", color:cardColor(id).c, bonus:0,
      students:jobs.map((key, index) => ({
        id:key, name:JOBS[key].name, job:key, palette:0, changes:[],
        state:day === 1 && index === 2 ? "rest" : "trained", condition:{from:87,to:90},
      }))
    }));
    const footer = '<div class="btnrow"><button type="button" class="btn primary" id="repOk">닫기</button></div>';
    showModal(reportSceneShell(records, []) + footer, () => {
      reportSceneBind(records);
      document.getElementById("repOk").onclick = () => { reportPlayerStop(); closeModal(); render(); };
    }, true);
  }
  window.addEventListener("load", () => {
    if (location.hash === "#seasonal-results") preview();
  }, {once:true});
  return {art, mount, tick, shadow};
})();

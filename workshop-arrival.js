export const WORKSHOP_ARRIVAL_BEATS = Object.freeze([
  Object.freeze({
    id: "threshold",
    title: "A place waiting to be made",
    caption: "A quiet creative floor resolves from darkness. The work begins with a deliberate choice.",
    evidence: "Threshold · introduction only"
  }),
  Object.freeze({
    id: "reveal",
    title: "Different disciplines. One workshop.",
    caption: "Cosmos, The Forge, Creator's Floor, and Warehouse Studio reveal distinct kinds of work. Their current browser exhibits are local prototypes with explicit limits.",
    evidence: "Reveal · prototype surfaces, not live cross-repository runtimes"
  }),
  Object.freeze({
    id: "demonstration",
    title: "Make the connections visible",
    caption: "Inspect typed tools, propose a compatible connection, approve it deliberately, and review the resulting candidate snapshot.",
    evidence: "Demonstration · fixture-backed Creator's Floor reference core"
  }),
  Object.freeze({
    id: "identity",
    title: "The Singularity Workshop",
    caption: "An Experience for creating Experiences and MicroBundles.",
    evidence: "Identity · authoring environment"
  }),
  Object.freeze({
    id: "invitation",
    title: "The next world is yours to compose",
    caption: "Enter a studio. Experiment with a candidate. Inspect its source and evidence. Nothing is published or activated by simply exploring.",
    evidence: "Invitation · explore safely"
  })
]);

export function createWorkshopArrivalSequence() {
  let index = 0;
  let completed = false;
  return Object.freeze({
    get index() { return index; },
    get current() { return WORKSHOP_ARRIVAL_BEATS[index]; },
    get completed() { return completed; },
    get isFinalBeat() { return index === WORKSHOP_ARRIVAL_BEATS.length - 1; },
    get progress() { return { current: index + 1, total: WORKSHOP_ARRIVAL_BEATS.length }; },
    advance() {
      if (completed) return false;
      if (index < WORKSHOP_ARRIVAL_BEATS.length - 1) {
        index += 1;
        return true;
      }
      completed = true;
      return false;
    },
    skip() {
      completed = true;
      return false;
    },
    reset() {
      index = 0;
      completed = false;
      return WORKSHOP_ARRIVAL_BEATS[index];
    }
  });
}

function initializeWorkshopArrival() {
  if (typeof document === "undefined" || !document.body) return null;
  if (document.getElementById("workshopArrival")) return null;

  const style = document.createElement("style");
  style.textContent = `
    .workshop-arrival{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;padding:24px;background:radial-gradient(ellipse at 50% 40%,#243b57 0,#0b1422 48%,#050912 100%);color:#edf4ff;font:15px/1.5 system-ui,sans-serif}
    .workshop-arrival[hidden]{display:none}
    .workshop-arrival__shell{width:min(1040px,100%);display:grid;grid-template-columns:minmax(0,1.1fr) minmax(280px,.9fr);gap:clamp(24px,5vw,64px);align-items:center}
    .workshop-arrival__stage{min-height:420px;position:relative;display:grid;place-items:center;overflow:hidden;border:1px solid #72d9ef35;border-radius:24px;background:radial-gradient(ellipse at center,#1b3048,#08111f 70%);box-shadow:0 25px 90px #0008}
    .workshop-arrival__stage:before,.workshop-arrival__stage:after{content:"";position:absolute;width:70%;aspect-ratio:1;border:1px solid #72d9ef38;border-radius:50%;transform:rotate(-24deg);animation:workshop-orbit 18s linear infinite}
    .workshop-arrival__stage:after{width:48%;border-color:#f2c66d44;transform:rotate(30deg);animation-direction:reverse}
    .workshop-arrival__sigil{position:relative;z-index:2;width:112px;height:112px;border:1px solid #f2c66d;border-radius:50%;display:grid;place-items:center;color:#f2c66d;font-size:58px;box-shadow:0 0 42px #f2c66d55, inset 0 0 28px #f2c66d22}
    .workshop-arrival__artifact{position:absolute;z-index:3;padding:10px 13px;border:1px solid #72d9ef77;border-radius:10px;background:#0b1a2beF;color:#dff8ff;font-size:11px;letter-spacing:.12em;text-transform:uppercase;box-shadow:0 10px 30px #0007;animation:workshop-float 5s ease-in-out infinite;transition:opacity .7s ease,transform .7s ease}
    .workshop-arrival__artifact:nth-of-type(2){top:13%;left:12%;animation-delay:-1s}
    .workshop-arrival__artifact:nth-of-type(3){top:18%;right:10%;animation-delay:-2.2s;border-color:#b7a0ff77}
    .workshop-arrival__artifact:nth-of-type(4){bottom:17%;left:9%;animation-delay:-3.1s;border-color:#f2c66d77}
    .workshop-arrival__artifact:nth-of-type(5){bottom:13%;right:9%;animation-delay:-.7s;border-color:#8ee0b277}
    .workshop-arrival[data-scene="threshold"] .workshop-arrival__artifact{opacity:0;transform:translateY(18px)}
    .workshop-arrival[data-scene="reveal"] .workshop-arrival__artifact,.workshop-arrival[data-scene="demonstration"] .workshop-arrival__artifact{opacity:1}
    .workshop-arrival[data-scene="demonstration"] .workshop-arrival__sigil{box-shadow:0 0 65px #72d9ef77,inset 0 0 30px #72d9ef33}
    .workshop-arrival[data-scene="identity"] .workshop-arrival__sigil{transform:scale(1.35);box-shadow:0 0 80px #f2c66d88,inset 0 0 30px #f2c66d44}
    .workshop-arrival[data-scene="invitation"] .workshop-arrival__stage{border-color:#f2c66d99}
    .workshop-arrival__copy .eyebrow{color:#f2c66d;font-size:11px;letter-spacing:.2em;text-transform:uppercase}
    .workshop-arrival__copy h2{font-size:clamp(30px,4vw,48px);line-height:1.08;margin:12px 0}
    .workshop-arrival__copy p{color:#bdcde0;max-width:460px}
    .workshop-arrival__evidence{color:#8da6c2;font-size:11px;margin-top:22px}
    .workshop-arrival__progress{display:flex;align-items:center;gap:8px;margin:24px 0 14px;color:#9cafc8;font-size:11px}
    .workshop-arrival__track{height:3px;flex:1;background:#ffffff20;border-radius:9px;overflow:hidden}
    .workshop-arrival__fill{height:100%;width:20%;background:#f2c66d;transition:width .35s ease}
    .workshop-arrival__actions{display:flex;gap:9px;flex-wrap:wrap}
    .workshop-arrival button{font:inherit;border:1px solid #48627e;border-radius:9px;padding:10px 14px;background:#172a40;color:#edf4ff;cursor:pointer}
    .workshop-arrival button:hover,.workshop-arrival button:focus-visible{border-color:#72d9ef;outline:2px solid #72d9ef66;outline-offset:2px}
    .workshop-arrival button.primary{background:#5b4825;border-color:#f2c66d;color:#fff2ce}
    #workshopReplayArrival{margin-left:4px}
    @keyframes workshop-orbit{to{transform:rotate(336deg)}}
    @keyframes workshop-float{0%,100%{translate:0 0}50%{translate:0 -9px}}
    @media(max-width:760px){.workshop-arrival__shell{grid-template-columns:1fr;gap:20px}.workshop-arrival__stage{min-height:260px}.workshop-arrival__copy h2{font-size:32px}.workshop-arrival__copy p{margin:8px 0}.workshop-arrival__evidence{margin-top:10px}.workshop-arrival__progress{margin:12px 0}}
    @media(prefers-reduced-motion:reduce){.workshop-arrival__stage:before,.workshop-arrival__stage:after,.workshop-arrival__artifact{animation:none!important}.workshop-arrival__fill,.workshop-arrival__sigil{transition:none!important}}
  `;
  document.head.append(style);

  const overlay = document.createElement("section");
  overlay.id = "workshopArrival";
  overlay.className = "workshop-arrival";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-labelledby", "workshopArrivalTitle");
  overlay.setAttribute("aria-describedby", "workshopArrivalCaption");
  overlay.innerHTML = `
    <div class="workshop-arrival__shell">
      <div class="workshop-arrival__stage" data-stage aria-hidden="true">
        <div class="workshop-arrival__sigil">✧</div>
        <div class="workshop-arrival__artifact">Cosmos</div>
        <div class="workshop-arrival__artifact">The Forge</div>
        <div class="workshop-arrival__artifact">Creator's Floor</div>
        <div class="workshop-arrival__artifact">Warehouse Studio</div>
      </div>
      <div class="workshop-arrival__copy">
        <div class="eyebrow">The Singularity Workshop · Arrival</div>
        <h2 id="workshopArrivalTitle"></h2>
        <p id="workshopArrivalCaption" aria-live="polite"></p>
        <div class="workshop-arrival__evidence" id="workshopArrivalEvidence"></div>
        <div class="workshop-arrival__progress"><span id="workshopArrivalCount"></span><span class="workshop-arrival__track" role="progressbar" aria-label="Arrival progress" aria-valuemin="1" aria-valuemax="5" aria-valuenow="1" id="workshopArrivalProgress"><span class="workshop-arrival__fill" id="workshopArrivalFill"></span></span></div>
        <div class="workshop-arrival__actions">
          <button type="button" id="workshopArrivalSkip">Skip introduction</button>
          <button type="button" id="workshopArrivalPause">Pause</button>
          <button type="button" class="primary" id="workshopArrivalNext">Next beat</button>
        </div>
      </div>
    </div>`;
  document.body.append(overlay);

  const headerNav = document.querySelector("header nav");
  const replay = document.createElement("button");
  replay.type = "button";
  replay.id = "workshopReplayArrival";
  replay.textContent = "Replay arrival";
  replay.setAttribute("aria-label", "Replay Workshop arrival introduction");
  headerNav?.append(replay);

  const sequence = createWorkshopArrivalSequence();
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const siblings = Array.from(document.body.children).filter(element => element !== overlay && element !== style).map(element => ({
    element,
    originalInert: element.inert,
    ariaHidden: element.getAttribute("aria-hidden")
  }));
  const previousBodyOverflow = document.body.style.overflow;
  let timer = null;
  let paused = false;

  function setBackgroundInert(inert) {
    siblings.forEach(({ element, originalInert, ariaHidden }) => {
      element.inert = inert ? true : originalInert;
      if (inert) element.setAttribute("aria-hidden", "true");
      else if (ariaHidden === null) element.removeAttribute("aria-hidden");
      else element.setAttribute("aria-hidden", ariaHidden);
    });
    document.body.style.overflow = inert ? "hidden" : previousBodyOverflow;
  }
  function render() {
    const beat = sequence.current;
    const progress = sequence.progress;
    overlay.dataset.scene = beat.id;
    document.getElementById("workshopArrivalTitle").textContent = beat.title;
    document.getElementById("workshopArrivalCaption").textContent = beat.caption;
    document.getElementById("workshopArrivalEvidence").textContent = beat.evidence;
    document.getElementById("workshopArrivalCount").textContent = String(progress.current).padStart(2, "0") + " / " + progress.total;
    document.getElementById("workshopArrivalFill").style.width = (progress.current / progress.total * 100) + "%";
    document.getElementById("workshopArrivalProgress").setAttribute("aria-valuemax", String(progress.total));
    document.getElementById("workshopArrivalProgress").setAttribute("aria-valuenow", String(progress.current));
    document.getElementById("workshopArrivalNext").textContent = sequence.isFinalBeat ? "Enter Workshop" : "Next beat";
  }
  function stopTimer() {
    if (timer !== null) window.clearTimeout(timer);
    timer = null;
  }
  function close() {
    sequence.skip();
    stopTimer();
    overlay.hidden = true;
    setBackgroundInert(false);
    try { sessionStorage.setItem("workshop-arrival-seen", "1"); } catch {}
    replay.focus();
  }
  function schedule() {
    stopTimer();
    if (reducedMotion || paused || overlay.hidden || sequence.isFinalBeat) return;
    timer = window.setTimeout(() => {
      sequence.advance();
      render();
      schedule();
    }, 5500);
  }
  function open() {
    sequence.reset();
    paused = false;
    overlay.hidden = false;
    setBackgroundInert(true);
    render();
    document.getElementById("workshopArrivalPause").textContent = "Pause";
    document.getElementById("workshopArrivalPause").setAttribute("aria-pressed", "false");
    document.getElementById("workshopArrivalSkip").focus();
    schedule();
  }

  overlay.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    if (event.key !== "Tab") return;
    const controls = [
      document.getElementById("workshopArrivalSkip"),
      document.getElementById("workshopArrivalPause"),
      document.getElementById("workshopArrivalNext")
    ];
    const first = controls[0], last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
  document.getElementById("workshopArrivalSkip").addEventListener("click", close);
  document.getElementById("workshopArrivalPause").addEventListener("click", () => {
    paused = !paused;
    document.getElementById("workshopArrivalPause").textContent = paused ? "Resume" : "Pause";
    document.getElementById("workshopArrivalPause").setAttribute("aria-pressed", String(paused));
    schedule();
  });
  document.getElementById("workshopArrivalNext").addEventListener("click", () => {
    if (sequence.isFinalBeat) { close(); return; }
    sequence.advance();
    render();
    schedule();
  });
  replay.addEventListener("click", open);

  let seen = false;
  try { seen = sessionStorage.getItem("workshop-arrival-seen") === "1"; } catch {}
  if (seen) overlay.hidden = true;
  else open();

  return Object.freeze({ replay: open, skip: close, get sequence() { return sequence; } });
}

if (typeof document !== "undefined") initializeWorkshopArrival();

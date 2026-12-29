gsap.registerPlugin(CustomEase, SplitText);
document.documentElement.classList.remove("basic");

const stage = document.querySelector(".stage");
const portrait = document.querySelector(".portrait");
const identity = document.querySelector(".identity");
const panel = document.querySelector("#profile");
const surface = panel.querySelector(".profile-surface");
const homeLinks = document.querySelector(".home-links");
const profileLinks = document.querySelector(".profile-links");
const openButton = document.querySelector(".open");
const backButton = document.querySelector(".back");
const projectList = document.querySelector(".project-list");
const nextProject = document.querySelector(".next-project");
const detailDialog = document.querySelector("#project-detail");
const scrollCue = document.querySelector(".scroll-cue");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const mobile = matchMedia("(orientation: portrait)");
const opening = stage.querySelector(".opening");
const smallLandscape = matchMedia("(orientation: landscape) and (max-width: 960px), (orientation: landscape) and (max-height: 530px)");
const revealEase = CustomEase.create("reveal", "0.2,0.75,0.25,1");

for (const link of homeLinks.querySelectorAll('a[href^="https://www.linkedin.com/"], a[href^="mailto:"]')) {
  profileLinks.append(link.cloneNode(true));
}

let expanded = false;
let drag = null;
// Photo, panel and typography share one reversible playhead.
const swipe = { position: 0, velocity: 0 };
let movement;
let reveal;
let animationContext;
let paragraph;
let coverHeight = 0;
let lastCoverage = -1;
panel.inert = true;

function updateCover() {
  if (!mobile.matches || !coverHeight) return;
  const offset = Math.max(0, window.scrollY);
  const coverage = Math.min(1, offset / coverHeight);
  const hidden = !expanded || offset >= 60;
  if (backButton.inert !== hidden) backButton.inert = hidden;
  if (coverage === lastCoverage) return;
  lastCoverage = coverage;
  surface.style.setProperty("--cover-shade", reduced.matches ? 0 : coverage * .52);
}

function setAccessibleScene(showProfile) {
  expanded = showProfile;
  if (!showProfile && scrollY <= 1 && ["#profile", "#projects", "#research"].includes(location.hash)) {
    history.replaceState(null, "", "#intro");
  }
  scrollCue.href = showProfile ? "#projects" : "#profile";
  scrollCue.setAttribute("aria-label", showProfile ? "Scroll to selected work" : "Explore my profile");
  openButton.setAttribute("aria-expanded", String(showProfile));
  panel.inert = backButton.inert = !showProfile;
  openButton.inert = homeLinks.inert = showProfile;
  updateCover();
}

function createScene() {
  const scrolling = panel.scrollTop;
  animationContext?.revert();
  paragraph?.revert();
  const width = stage.clientWidth;
  const compact = mobile.matches;
  const height = compact ? opening.clientHeight : stage.clientHeight;
  // Every desktop layer shares the 1920 × 1080 reference coordinate system.
  const unit = Math.min(width / 1920, height / 1080);
  const left = (width - 1920 * unit) / 2;
  const top = (height - 1080 * unit) / 2;
  stage.style.setProperty("--unit", unit);
  stage.style.setProperty("--origin-x", left + "px");
  stage.style.setProperty("--origin-y", top + "px");
  // Keep the mobile return button on the same layer as the portrait.
  if (compact && backButton.parentElement !== surface) surface.append(backButton);
  if (!compact && backButton.parentElement !== stage) stage.insertBefore(backButton, panel);
  backButton.inert = !expanded;
  const header = document.querySelector(".content").offsetTop;
  coverHeight = compact ? header : 0;
  lastCoverage = -1;
  paragraph = compact ? null : SplitText.create(".about p", { type: "lines", mask: "lines" });
  // The same facial landmarks map the introduction to a 1408 × 792 crop
  // at (-263, 75) in the expanded photograph.
  const scale = compact
    ? Math.min(header / portrait.offsetHeight, width * 1.05 / portrait.offsetWidth)
    : 792 / 1080;
  const photoCenter = compact
    ? width * .78 - portrait.offsetWidth * scale * .047
    : left + 441 * unit;
  const introSize = parseFloat(getComputedStyle(identity).fontSize);
  const nameScale = compact
    ? Math.min(1, width * .54 / identity.offsetWidth)
    : smallLandscape.matches ? Math.min(1, width * .38 / identity.offsetWidth) : 27.3 * unit / introSize;
  animationContext = gsap.context(() => {
    // Keep centering independent of the animated pixel offset. Fractional
    // image widths can otherwise turn the CSS -50% into a fixed x value.
    gsap.set(portrait, { xPercent: -50, x: 0 });
    // Keep spatial motion linear here so a drag can position the scene directly.
    movement = gsap.timeline({
      paused: true, defaults: { duration: .9, ease: "none" }
    })
      .fromTo(compact || smallLandscape.matches ? panel : surface, { opacity: 0 },
        { opacity: 1, duration: .72, ease: "sine.inOut" }, 0)
      .to(portrait, {
        scale,
        x: photoCenter - portrait.offsetLeft,
        y: compact ? header - portrait.offsetTop - portrait.offsetHeight : (867 - 1080) * unit
      }, 0)
      .to(".shade", { opacity: 0 }, 0)
      .to(identity, {
        x: (compact ? width * .055 : smallLandscape.matches ? width * .025 : left + 45 * unit) - identity.offsetLeft,
        y: (compact ? header * .2 : smallLandscape.matches ? height * .09 : top + 131 * unit) - identity.offsetTop,
        scale: nameScale
      }, 0)
      .to("h1", {
        x: compact ? 0 : introSize * .08,
        y: compact ? 0 : introSize * .29
      }, 0)
      .to(".role", { y: compact ? 0 : introSize * .51 }, 0)
      // Keep the leading edge of the text just beyond the moving face.
      .fromTo(panel, {
        xPercent: 0, x: compact ? 0 : smallLandscape.matches ? width * .3 : 632 * unit,
        y: compact ? portrait.offsetTop + portrait.offsetHeight - header : 0
      }, { x: 0, y: 0 }, 0)
      .to(openButton, { opacity: 0, duration: .28 }, 0)
      .to(homeLinks, { opacity: 0, x: -24, duration: .28 }, 0)
      .to(backButton, { opacity: 1, duration: .28 }, .62);

    if (compact || smallLandscape.matches) {
      movement.to(scrollCue, { autoAlpha: 0, duration: .28, ease: "sine.inOut" }, 0);
    }
    if (compact) {
      movement.to(".original", { opacity: .88, duration: .42, ease: "sine.inOut" }, .1)
        .to(".original", { opacity: .59, duration: .38, ease: "sine.inOut" }, .52)
        .to(portrait, { opacity: .82, ease: "sine.inOut" }, 0);
    } else {
      // Blend two pre-styled layers without repainting a full-screen blur.
      movement.to(".profile-photo", { opacity: 1, duration: .48, ease: "sine.inOut" }, 0)
        .to(".intro-photo", { opacity: 0, duration: .7, ease: "sine.inOut" }, .12);
    }

    const heading = { yPercent: 100, opacity: 0, duration: .35 };
    heading.ease = "sine.inOut";
    const lift = { y: 12, opacity: 0, duration: .28 };
    reveal = gsap.timeline({ paused: true, defaults: { ease: revealEase } })
      .from(".content > section:first-child h2 span", heading, .3)
      .from(".category", lift, .39)
      .from(".tools li", { ...lift, scale: .9, stagger: .045 }, .43)
      .from(".workspace h2 span", heading, .56)
      .from(".workspace-group p", { ...lift, stagger: .13 }, .64)
      .from(".workspace-group li", {
        ...lift, scale: .96, stagger: .04, duration: .35
      }, .69)
      .from(".about h2 span", heading, .83)
      .from(paragraph?.lines ?? ".about p", { ...lift, yPercent: 35, stagger: .05 }, .93);

    document.querySelectorAll(".details section").forEach((section, i) => {
      const start = 1 + i * .035;
      reveal.from(section.querySelector("h3"), lift, start)
        .from(section.querySelectorAll("p"), { ...lift, duration: .22, stagger: .04 }, start + .1);
    });
    reveal.from(".profile-links a", { ...lift, duration: .22, stagger: .04 }, 1.2);
    renderSwipe();
  }, stage);
  panel.scrollTop = scrolling;
  updateCover();
}

function renderSwipe() {
  const p = swipe.position;
  movement.progress(p);
  // Let the portrait lead slightly, following the same path in reverse.
  reveal.progress(p * (.68 + .32 * p));
}

// Sample input once per display frame. A critically damped response smooths
// uneven pointer events without introducing overshoot or a queue of tweens.
function followPointer(_, elapsed) {
  if (!drag?.active) return;
  const dt = Math.min(elapsed, 34) / 1000;
  const rate = 38;
  const gap = swipe.position - drag.position;
  const coefficient = swipe.velocity + rate * gap;
  const decay = Math.exp(-rate * dt);
  // Bound the distance covered in a single frame after a sparse input event.
  const next = drag.position + (gap + coefficient * dt) * decay;
  const limit = 4.5 * dt;
  const step = gsap.utils.clamp(-limit, limit, next - swipe.position);
  swipe.velocity = gsap.utils.clamp(-4.5, 4.5, (swipe.velocity - rate * coefficient * dt) * decay);
  swipe.position = gsap.utils.clamp(0, 1, swipe.position + step);
  renderSwipe();
}

function settle(showProfile, keyboard = false) {
  if (!movement) createScene();
  gsap.ticker.remove(followPointer);
  gsap.killTweensOf(swipe);
  setAccessibleScene(showProfile);
  if (keyboard) (showProfile ? panel : openButton).focus({ preventScroll: true });

  const target = Number(showProfile);
  const delta = target - swipe.position;
  const distance = Math.abs(delta);
  const finish = () => {
    swipe.position = target;
    swipe.velocity = 0;
    renderSwipe();
    if (!expanded) panel.scrollTop = 0;
  };
  if (reduced.matches || distance < .0001) return finish();

  // Match the rendered velocity at handoff. Shorten a fast flick so the
  // cubic can decelerate to a standstill without bouncing past the endpoint.
  const speed = Math.max(0, Math.sign(delta) * swipe.velocity);
  const base = mobile.matches ? .82 : .94;
  const duration = Math.min(base * Math.sqrt(distance), speed ? 2.65 * distance / speed : base);
  const slope = speed * duration / distance;
  const glide = t => t * t * (3 - 2 * t) + slope * t * (1 - t) ** 2;
  gsap.to(swipe, {
    position: target, duration, ease: glide,
    onUpdate() {
      const t = this.progress();
      swipe.velocity = delta / duration * (1 - t) * (6 * t + slope * (1 - 3 * t));
      renderSwipe();
    },
    onComplete: finish
  });
}

openButton.addEventListener("click", event => settle(true, event.detail === 0));
backButton.addEventListener("click", event => {
  if (scrollY > 1) return returnToIntro();
  settle(false, event.detail === 0);
});
function explore(event) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (!expanded) return settle(true, event.detail === 0);
  const work = document.querySelector("#projects");
  history.replaceState(null, "", "#projects");
  work.focus({ preventScroll: true });
  work.scrollIntoView({ behavior: reduced.matches ? "instant" : "smooth" });
}
scrollCue.addEventListener("click", explore);
document.querySelector(".profile-next").addEventListener("click", explore);

// One vertical gesture at the top plays the same timeline as a horizontal
// swipe. Leave subsequent vertical scrolling to the browser.
function navigateIntro(down, keyboard = false) {
  if (detailDialog.open || scrollY > 1 || drag?.active) return false;
  if (down === expanded || (!down && panel.scrollTop > 1)) return false;
  settle(down, keyboard);
  return true;
}

// Ease discrete wheel notches. Trackpads, touch and nested scrollers keep
// their native momentum. New input can interrupt the glide immediately.
let wheelGlide;
let wheelTarget = 0;
function stopWheelGlide() {
  wheelGlide?.kill();
  wheelGlide = null;
}
for (const type of ["pointerdown", "keydown", "resize", "hashchange"]) {
  window.addEventListener(type, stopWheelGlide, { passive: true });
}
let lastWheel = -Infinity;
let lastDirection;
let wheelConsumed = false;
window.addEventListener("wheel", event => {
  if (detailDialog.open || event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
  const now = performance.now();
  const down = event.deltaY > 0;
  const fresh = now - lastWheel > 125 || down !== lastDirection;
  lastWheel = now;
  lastDirection = down;
  if (fresh || (expanded && down && movement?.progress() === 1)) wheelConsumed = false;
  if (!event.cancelable) return stopWheelGlide();
  if (scrollY <= 1 && (wheelConsumed || (fresh && navigateIntro(down)))) {
    event.preventDefault();
    stopWheelGlide();
    wheelConsumed = true;
    return;
  }
  const notch = event.deltaMode === 1 || (Number.isInteger(event.deltaY) && Math.abs(event.deltaY) >= 80);
  if (!notch || mobile.matches || smallLandscape.matches || reduced.matches) return stopWheelGlide();
  event.preventDefault();
  const start = scrollY;
  const delta = event.deltaY * (event.deltaMode === 1 ? 18 : 1);
  const limit = document.documentElement.scrollHeight - innerHeight;
  const carry = wheelGlide && Math.sign(wheelTarget - start) === Math.sign(delta);
  wheelTarget = gsap.utils.clamp(0, limit, (carry ? wheelTarget : start) + delta);
  stopWheelGlide();
  const position = { y: start };
  wheelGlide = gsap.to(position, {
    y: wheelTarget, duration: .32, ease: "power2.out",
    onUpdate: () => window.scrollTo(0, position.y),
    onComplete: () => { wheelGlide = null; }
  });
}, { passive: false });

let touchStart;
stage.addEventListener("touchstart", event => {
  const point = event.touches[0];
  touchStart = event.touches.length === 1 && scrollY <= 1
    ? { x: point.clientX, y: point.clientY, atTop: panel.scrollTop <= 1, expanded }
    : null;
}, { passive: true });
function landscapeGesture(event) {
  if (!touchStart || event.touches.length !== 1 || !event.cancelable) return;
  const dx = touchStart.x - event.touches[0].clientX;
  const dy = touchStart.y - event.touches[0].clientY;
  if (!touchStart.consumed) {
    if (Math.abs(dx) >= Math.abs(dy)) return;
    if (!touchStart.atTop || !navigateIntro(dy > 0)) {
      touchStart = null;
      return;
    }
    touchStart.consumed = true;
  }
  event.preventDefault();
}
function syncTouchMode() {
  stage.removeEventListener("touchmove", landscapeGesture);
  if (!mobile.matches) stage.addEventListener("touchmove", landscapeGesture, { passive: false });
}
syncTouchMode();
mobile.addEventListener("change", syncTouchMode);
stage.addEventListener("touchend", event => {
  if (!mobile.matches || !touchStart?.expanded || !expanded || scrollY > 1 || event.touches.length) return;
  const point = event.changedTouches[0];
  const pull = point.clientY - touchStart.y;
  if (pull > 54 && pull > Math.abs(point.clientX - touchStart.x) * 1.4) settle(false);
}, { passive: true });

window.addEventListener("keydown", event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || drag || detailDialog.open) return;
  const down = ["PageDown", "ArrowDown", "End", " "].includes(event.key);
  const up = ["PageUp", "ArrowUp"].includes(event.key);
  if (event.key === " " && event.target.closest("button")) return;
  if ((down || up) && navigateIntro(down, true)) {
    event.preventDefault();
    return;
  }
  if (scrollY > 1 || event.target.closest(".projects, footer")) return;
  if (event.key === "ArrowLeft" || event.key === "ArrowRight" || (expanded && event.key === "Escape")) {
    event.preventDefault();
    if (!event.repeat) settle(!expanded, true);
  }
});

stage.addEventListener("pointerdown", event => {
  if (!event.isPrimary || event.button !== 0) return;
  if (scrollY > 1 && !mobile.matches) return;
  if (event.target.closest("a") && !(mobile.matches && !expanded && event.pointerType === "touch")) return;
  if (!movement) createScene();
  // Let mouse users select text. Touch users can swipe across the text too.
  if (event.pointerType === "mouse" && event.target.closest("p, h1, h2, h3")) return;
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY, width: stage.clientWidth, time: event.timeStamp, active: false };
});
stage.addEventListener("dragstart", event => {
  if (event.target.closest(".tools")) event.preventDefault();
});

window.addEventListener("pointermove", event => {
  if (event.pointerId !== drag?.id) return;
  const dx = drag.x - event.clientX;
  const dy = drag.y - event.clientY;
  if (!drag.active) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
    if (Math.abs(dx) < Math.abs(dy)) {
      drag = null;
      if (mobile.matches && !expanded && dy > 0 && event.pointerType === "touch") settle(true);
      return;
    }
    if (scrollY > 1) {
      if (dx < -45) {
        drag = null;
        returnToIntro();
      }
      return;
    }
    stage.setPointerCapture(drag.id);
    stage.classList.add("dragging");
    gsap.killTweensOf(swipe);
    drag.active = true;
    drag.start = swipe.position;
    drag.last = drag.x;
    drag.position = drag.start;
    if (!reduced.matches) gsap.ticker.add(followPointer);
  }
  const delta = Math.sign(dx) * Math.max(0, Math.abs(dx) - 7) / (drag.width * .68);
  const speed = (drag.last - event.clientX) / Math.max(8, event.timeStamp - drag.time);
  drag.velocity = drag.velocity == null ? speed : drag.velocity * .55 + speed * .45;
  drag.last = event.clientX;
  drag.time = event.timeStamp;
  drag.position = gsap.utils.clamp(0, 1, drag.start + delta);
});

function finishDrag(event) {
  if (event.pointerId !== drag?.id) return;
  if (drag.active) {
    stage.classList.remove("dragging");
    const velocity = event.timeStamp - drag.time < 100 ? drag.velocity : 0;
    const open = Math.abs(velocity) > .45 ? velocity > 0 : drag.position > (expanded ? .65 : .35);
    settle(event.type === "pointercancel" ? expanded : open);
  }
  drag = null;
}
window.addEventListener("pointerup", finishDrag);
window.addEventListener("pointercancel", finishDrag);

function restoreSection() {
  if (location.hash === "#profile") settle(true);
  else if (location.hash === "#intro" && scrollY <= 1) settle(false);
}
document.fonts.ready.then(() => {
  createScene();
  restoreSection();
});
window.addEventListener("hashchange", restoreSection);
if (!reduced.matches) {
  gsap.timeline({ defaults: { ease: revealEase } })
    .from(".identity span", { yPercent: 75, filter: "blur(6px)", opacity: 0, duration: .74, stagger: .1 })
    .from(".home-links a", { opacity: 0, y: 14, duration: .5, stagger: .07 }, .42)
    .from(".open .ring, .open span + span", { opacity: 0, x: 10, duration: .5, stagger: .08 }, .62);
}

let resizeFrame;
let lastWidth = innerWidth;
let wasPortrait = mobile.matches;
function refreshLayout() {
  // The phone's address bar changes the visual viewport during a scroll.
  // Rebuilding the swipe timeline for those events interrupts the gesture.
  if (mobile.matches && wasPortrait && innerWidth === lastWidth && navigator.maxTouchPoints) return;
  lastWidth = innerWidth;
  wasPortrait = mobile.matches;
  cancelAnimationFrame(resizeFrame);
  resizeFrame = requestAnimationFrame(() => document.fonts.ready.then(createScene));
}
window.addEventListener("resize", refreshLayout);
reduced.addEventListener("change", () => settle(expanded));

// Keep the correct return scene after a deep link or history restore.
let returningHome = false;
window.addEventListener("scroll", () => {
  if (mobile.matches) updateCover();
  if (returningHome && scrollY <= 1) {
    returningHome = false;
    stage.focus({ preventScroll: true });
    settle(false);
  }
  if (scrollY > 1 && !expanded && !drag?.active) settle(true);
}, { passive: true });
function returnToIntro() {
  history.replaceState(null, "", "#intro");
  returningHome = true;
  window.scrollTo({ top: 0, behavior: reduced.matches ? "instant" : "smooth" });
}
document.querySelector(".back-to-top").addEventListener("click", event => {
  event.preventDefault();
  returnToIntro();
});
window.addEventListener("scrollend", () => { returningHome = false; });

// Every control follows the carousel's native scroll position.
const projects = [...projectList.children];
const dotGroup = document.querySelector(".project-dots");
const dots = projects.map((project, index) => {
  const dot = document.createElement("button");
  const title = project.querySelector(".project-title").textContent;
  dot.type = "button";
  dot.setAttribute("aria-label", `Show ${title}, ${index + 1} of ${projects.length}`);
  dot.setAttribute("aria-controls", projectList.id);
  dot.addEventListener("click", () => showProject(index));
  dotGroup.append(dot);
  return dot;
});

function currentProject() {
  if (projectList.scrollWidth <= projectList.clientWidth) return 0;
  const step = projects[1].offsetLeft - projects[0].offsetLeft;
  return gsap.utils.clamp(0, projects.length - 1, Math.round(projectList.scrollLeft / step));
}

let activeDot;
function syncDots() {
  const dot = dots[currentProject()];
  if (activeDot === dot) return;
  activeDot?.removeAttribute("aria-current");
  dot.setAttribute("aria-current", "true");
  activeDot = dot;
}
projectList.addEventListener("scroll", syncDots, { passive: true });
new ResizeObserver(syncDots).observe(projectList);
syncDots();

function showProject(index) {
  projectList.scrollTo({
    left: projects[index].offsetLeft - projects[0].offsetLeft,
    behavior: reduced.matches ? "instant" : "smooth"
  });
  if (projectList.contains(document.activeElement)) {
    projects[index].querySelector(".project-link").focus({ preventScroll: true });
  }
}

function changeProject(direction) {
  const index = (currentProject() + direction + projects.length) % projects.length;
  if (dotGroup.contains(document.activeElement)) dots[index].focus({ preventScroll: true });
  showProject(index);
}

nextProject.addEventListener("click", () => changeProject(1));
document.querySelector(".projects").addEventListener("keydown", event => {
  if (projectList.scrollWidth <= projectList.clientWidth || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
    event.preventDefault();
    changeProject(event.key === "ArrowRight" ? 1 : -1);
  }
});
projectList.addEventListener("scrollend", () => {
  const index = currentProject();
  const title = projects[index].querySelector(".project-title").textContent;
  document.querySelector(".projects [role=status]").textContent = `${title}, ${index + 1} of ${projects.length}`;
});


// Start the carousel clock on entry, not at page load. A sticky project
// list can still intersect the viewport behind the research section.
const workSection = document.querySelector(".projects");
const researchSection = document.querySelector("#research");
let autoTimer;
let workVisible = false;
function planAdvance(delay = 3500) {
  clearTimeout(autoTimer);
  autoTimer = null;
  if (!workVisible || reduced.matches || document.hidden || detailDialog.open) return;
  autoTimer = setTimeout(() => {
    autoTimer = null;
    if (detailDialog.open || document.hidden) return;
    if (projectList.scrollWidth <= projectList.clientWidth + 4) return;
    if (researchSection.getBoundingClientRect().top <= projectList.getBoundingClientRect().bottom) return;
    if (!workSection.matches(":focus-within, :active")) changeProject(1);
    planAdvance();
  }, delay);
}
new IntersectionObserver(entries => {
  workVisible = entries[entries.length - 1].intersectionRatio >= .6;
  planAdvance();
}, { threshold: .6 }).observe(projectList);
for (const type of ["pointerdown", "wheel", "focusin", "keydown"]) {
  workSection.addEventListener(type, () => planAdvance(8000), { passive: true });
}
window.addEventListener("scroll", () => {
  if (workVisible && !autoTimer) planAdvance();
}, { passive: true });
document.addEventListener("visibilitychange", () => planAdvance());
detailDialog.addEventListener("close", () => planAdvance(8000));
reduced.addEventListener("change", () => planAdvance());

const detailImage = detailDialog.querySelector(".detail-image img");
const detailBody = detailDialog.querySelector(".detail-body");
let dialogMotion;
let closing = false;
for (const project of projects) {
  for (const logo of project.querySelectorAll(".stack img")) logo.title = logo.alt;
  const projectLink = project.querySelector(".project-link");
  projectLink.setAttribute("aria-haspopup", "dialog");
  projectLink.setAttribute("aria-controls", detailDialog.id);
  projectLink.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    const title = project.querySelector(".project-title").textContent;
    detailDialog.querySelector("h2").textContent = title;
    const thumbnail = project.querySelector(".art");
    detailImage.src = thumbnail.src;
    detailImage.parentElement.href = thumbnail.src;
    detailImage.className = thumbnail.className;
    detailImage.alt = title + (thumbnail.classList.contains("workflow") ? " workflow" : " screenshot");
    const link = detailBody.querySelector("a");
    link.href = projectLink.href;
    link.querySelector("span").textContent = link.href === thumbnail.src ? "View full screenshot" : "View on GitHub";
    detailBody.querySelector(".stack")?.remove();
    const stack = project.querySelector(".stack");
    if (stack) link.before(stack.cloneNode(true));
    const copy = project.querySelectorAll("p");
    detailDialog.querySelectorAll("p").forEach((line, index) => {
      line.textContent = copy[index].textContent;
    });
    gsap.set(detailImage, { clearProps: "opacity,transform" });
    detailDialog.showModal();
    detailDialog.scrollTop = 0;
    updateDetailImage();
    dialogMotion = gsap.timeline({ defaults: { ease: revealEase } })
      .fromTo(detailDialog, { "--dim": 0, opacity: 0, y: 22, scale: .975 },
        { "--dim": .8, opacity: 1, y: 0, scale: 1, duration: .48 })
      .fromTo(detailBody, { y: 20 }, { y: 0, duration: .55 }, .05)
      .fromTo(detailBody.querySelectorAll("h2, p, .stack img, a"),
        { opacity: 0, y: 12 }, { opacity: 1, y: 0, stagger: .035, duration: .42 }, .09);
    if (reduced.matches) dialogMotion.progress(1);
  });
}

function closeDetail() {
  if (closing) return;
  closing = true;
  dialogMotion.kill();
  gsap.killTweensOf(detailDialog);
  gsap.to(detailDialog, {
    "--dim": 0, opacity: 0, scale: .98, y: 14, duration: reduced.matches ? 0 : .29, ease: "power2.inOut",
    onComplete: () => {
      detailDialog.close();
      closing = false;
    }
  });
}
detailDialog.querySelector("button").addEventListener("click", closeDetail);
detailDialog.addEventListener("cancel", event => {
  event.preventDefault();
  closeDetail();
});
detailDialog.addEventListener("click", event => {
  if (event.target !== detailDialog) return;
  const box = detailDialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) {
    closeDetail();
  }
});
// The copy moves over a pinned screenshot. Keep touch scrolling native.
function updateDetailImage() {
  const remaining = detailDialog.scrollHeight - detailDialog.clientHeight - detailDialog.scrollTop;
  detailDialog.style.setProperty("--fade", gsap.utils.clamp(0, 28, remaining) + "px");
  if (reduced.matches) return;
  const fraction = Math.min(1, detailDialog.scrollTop / Math.max(1, detailImage.parentElement.offsetHeight));
  gsap.set(detailImage, { opacity: 1 - fraction * .72, yPercent: -fraction * 14 });
}
detailDialog.addEventListener("scroll", updateDetailImage, { passive: true });
detailImage.addEventListener("load", updateDetailImage);
let detailTarget = 0;
let detailScroll;
detailDialog.addEventListener("wheel", event => {
  if (reduced.matches || event.ctrlKey || !event.cancelable || closing) return;
  const max = detailDialog.scrollHeight - detailDialog.clientHeight;
  if (!max) return;
  event.preventDefault();
  if (!detailScroll?.isActive()) detailTarget = detailDialog.scrollTop;
  const unit = [1, 18, detailDialog.clientHeight][event.deltaMode];
  detailTarget = gsap.utils.clamp(0, max, detailTarget + event.deltaY * unit);
  detailScroll = gsap.to(detailDialog, {
    scrollTop: detailTarget, duration: .4, ease: "power2.out", overwrite: "auto"
  });
}, { passive: false });

// The browser pins each sheet. Only remeasure when its actual size changes.
const sheets = document.querySelectorAll("main, .stage, #projects");
const sizes = new ResizeObserver(entries => {
  for (const {target, borderBoxSize} of entries) {
    const height = borderBoxSize?.[0]?.blockSize ?? target.offsetHeight;
    target.style.setProperty("--sheet-size", height + "px");
  }
});
sheets.forEach(sheet => sizes.observe(sheet));

// Observe the stationary containers, not the animated children. The carousel
// enters as one unit so horizontal swipes never hide the next screenshot.
const reveals = new IntersectionObserver(entries => {
  for (const entry of entries) {
    const below = !entry.isIntersecting && entry.boundingClientRect.top >= (entry.rootBounds?.bottom ?? innerHeight) - 1;
    entry.target.classList.toggle("waiting", below);
  }
}, { rootMargin: "0px 0px 24px" });
document.querySelectorAll("#projects-heading, .project-list, .research .art-frame, #research-heading, .footer-contact, .footer-bottom")
  .forEach(el => reveals.observe(el));

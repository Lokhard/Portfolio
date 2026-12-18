"use strict";

(() => {
  const prefersReduced = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const scene = document.querySelector(".stage");
  const intensity = document.querySelector("#intensity");
  const tilt = document.querySelector("#tilt");
  const intensityValue = document.querySelector("#intensity-value");
  const tiltValue = document.querySelector("#tilt-value");
  const lightChoices = [...document.querySelectorAll(".light-choice")];
  const lightNames = {warm: "Тёплый свет", cool: "Холодный свет", neutral: "Нейтральный свет"};
  const mode = document.querySelector("#scene-mode");
  const materials = {
    ceramic: ["Керамическая чаша", "Слоновая кость и мягкие блики"],
    metal: ["Металлическая дуга", "Графит и медные акценты"],
    fabric: ["Тканевая амбушюра", "Глубокая текстура и мягкость"]
  };
  const focus = document.querySelector(".material-view");
  const materialControls = [...document.querySelectorAll("[data-material]")];
  function selectMaterial(key) {
    if (!Object.hasOwn(materials,key)) return;
    focus.dataset.focused = key;
    materialControls.forEach(button => {
      const selected = button.dataset.material === key;
      button.classList.toggle("active",selected);
      button.setAttribute("aria-pressed",String(selected));
    });
    document.querySelector("#material-name").textContent = materials[key][0];
    document.querySelector("#material-detail").textContent = materials[key][1];
  }
  materialControls.forEach(button => button.addEventListener("click", () => selectMaterial(button.dataset.material)));
  function setLight(key) {
    if (!Object.hasOwn(lightNames,key)) return;
    scene.dataset.light = key;
    mode.textContent = lightNames[key];
    lightChoices.forEach(button => {
      const selected = button.dataset.light === key;
      button.classList.toggle("selected",selected);
      button.setAttribute("aria-pressed",String(selected));
    });
  }
  function setIntensity() {
    const value = clamp(Number(intensity.value),20,100);
    scene.style.setProperty("--intensity",String(value/100));
    intensityValue.value = value+"%";
  }
  function setTilt() {
    const value = clamp(Number(tilt.value),-12,12);
    scene.style.setProperty("--tilt",value+"deg");
    tiltValue.value = value+"°";
  }
  lightChoices.forEach(button => button.addEventListener("click", () => setLight(button.dataset.light)));
  intensity.addEventListener("input",setIntensity);
  tilt.addEventListener("input",setTilt);
  function resetDepth(el) {
    for (const property of ["--px","--py"]) el.style.setProperty(property,"0px");
    for (const property of ["--rx","--ry"]) el.style.setProperty(property,"0deg");
  }
  const scenes = [...document.querySelectorAll("[data-depth]")];
  // Coalesce pointer input into one frame; no idle rendering loop.
  scenes.forEach(el => {
    let frame = 0;
    let pending = null;
    function move(event) {
      pending = {x:event.clientX,y:event.clientY};
      if (prefersReduced.matches || frame) return;
      frame = requestAnimationFrame(() => {
        frame=0;
        if (prefersReduced.matches || !pending) return;
        const rect=el.getBoundingClientRect();
        const x=clamp((pending.x-rect.left)/rect.width*2-1,-1,1);
        const y=clamp((pending.y-rect.top)/rect.height*2-1,-1,1);
        el.style.setProperty("--px",(x*16).toFixed(2)+"px");
        el.style.setProperty("--py",(y*12).toFixed(2)+"px");
        el.style.setProperty("--rx",(-y*5).toFixed(2)+"deg");
        el.style.setProperty("--ry",(x*7).toFixed(2)+"deg");
      });
    }
    const end = () => {
      if(frame) cancelAnimationFrame(frame);
      frame=0; pending=null; resetDepth(el);
    };
    el.addEventListener("pointermove",move,{passive:true});
    el.addEventListener("pointerleave",end);
    el.addEventListener("pointercancel",end);
    el.addEventListener("pointerup",end);
    prefersReduced.addEventListener("change",end);
    if (el === scene) document.querySelector("#reset").addEventListener("click",end);
  });
  document.querySelector("#reset").addEventListener("click",() => {
    intensity.value="70"; tilt.value="0"; setLight("warm"); setIntensity(); setTilt();
  });
  setIntensity();setTilt();
})();

// Real-photo guide: circles the part on a CC BY-SA photo of a wall split unit.
// x/y are percentages of the image. hidden = the part sits behind the cover.
export const PHOTO = {
  src: "img/split-unit-mhi.jpg",
  credit: 'Photo: Dinkun Chen (Mitsubishi Heavy Industries), <a href="https://commons.wikimedia.org/wiki/File:MITSUBISHI_HEAVY_INDUSTRIES_AIR_CONDITIONER_INDOOR_UNIT_SRK285CENF_W.jpg" target="_blank" rel="noopener">Wikimedia Commons</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>'
};

export const HOTSPOTS = {
  panel:      { x: 47, y: 30, r: 16, note: "Front panel: lift it from the bottom edge until it clicks open." },
  filters:    { x: 47, y: 30, r: 14, hidden: true, note: "The mesh filters sit right behind the front panel." },
  coils:      { x: 47, y: 40, r: 14, hidden: true, note: "The evaporator coils sit behind the filters." },
  drain_tray: { x: 50, y: 78, r: 12, hidden: true, note: "The drain tray sits inside, along the bottom, below the coils." },
  louver:     { x: 49, y: 66, r: 12, note: "Air louver: the flap where cold air comes out." },
  pcb:        { x: 81, y: 47, r: 6,  note: "LED display. The control board (PCB) sits behind the right side." },
  drain_pipe: { x: 12, y: 93, r: 7,  note: "Drain hose: it leaves the unit at the bottom and runs outside or to a drain." },
  chassis:    { x: 50, y: 50, r: 34, note: "The whole indoor unit." },
  isolator:   { none: true, note: "The isolator switch is on the wall near the unit, not on the aircon itself. Look for a switch with a red or white rocker." }
};

export function showPhotoPart(container, part) {
  const h = HOTSPOTS[part];
  const img = container.querySelector(".photo-img");
  const ring = container.querySelector(".photo-ring");
  const note = container.querySelector(".photo-note");
  if (!h) { ring.style.display = "none"; note.textContent = ""; return; }
  note.textContent = h.note;
  if (h.none) { ring.style.display = "none"; return; }
  ring.style.display = "block";
  ring.style.left = `${h.x}%`;
  ring.style.top = `${h.y}%`;
  ring.style.width = ring.style.height = `${h.r * 2}%`;
  ring.style.aspectRatio = "1";
  ring.classList.toggle("photo-ring-hidden", !!h.hidden);
  ring.style.height = "auto";
  // restart the pulse
  ring.classList.remove("pulse"); void ring.offsetWidth; ring.classList.add("pulse");
}

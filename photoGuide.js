// Real-photo guide: circles the part on a CC BY-SA photo of a wall split unit.
// x/y are percentages of the image. hidden = the part sits behind the cover.
export const PHOTO = {
  src: "img/starmex-ref.jpg",
  credit: "Reference illustration: Mitsubishi Electric Starmex wall-mounted split unit (AI-generated schematic reference)"
};

export const HOTSPOTS = {
  panel:      { x: 50, y: 38, r: 16, note: "Front panel: lift from the bottom-left and bottom-right edges until it clicks open." },
  filters:    { x: 50, y: 38, r: 14, hidden: true, note: "Dual Nano-Platinum mesh filters sit directly behind the front panel." },
  coils:      { x: 47, y: 44, r: 13, hidden: true, note: "Evaporator coils sit behind the mesh filters—do not bend or touch the sharp aluminum fins." },
  drain_tray: { x: 47, y: 57, r: 10, hidden: true, note: "Condensate drain tray sits inside along the bottom, below the coils." },
  louver:     { x: 47, y: 57, r: 11, note: "Easy-Clean horizontal vanes: ensure they click firmly back into place after cleaning." },
  pcb:        { x: 74.5, y: 57, r: 6, note: "Operation LEDs & control board (PCB) sit on the right side—keep water strictly away." },
  drain_pipe: { x: 74.5, y: 74, r: 7, note: "Drain pipe / trunking exits the bottom-right and runs to the floor drain or outdoor ledge." },
  chassis:    { x: 50, y: 45, r: 30, note: "The full indoor split-unit." },
  isolator:   { none: true, note: "The 20A isolator switch is on the wall near the unit, not on the aircon itself. Switch it OFF before opening the cover." }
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

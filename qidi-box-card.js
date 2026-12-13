// qidi-box-card: Fluidd-style spool view and controls for a QIDI Box in Home Assistant.
// Install through HACS (Luca-Bachini-Barr/ha-qidi-box-card) as a dashboard plugin.
//
// type: custom:qidi-box-card
// title: QIDI Box 1                       # optional
// slots:                                  # "Box Slot N Filament" sensors (Moonraker or ha-qidi-box)
//   - sensor.dining_room_q2_box_slot_1_filament
//   - ...
// labels: [1A, 1B, 1C, 1D]                # optional, default 1A..1D
// humidity: sensor.q2_heater_box1_humidity        # optional
// temperature: sensor.q2_heater_box1_temperature  # optional
// drying: binary_sensor.dining_room_q2_box_1_drying # optional
// device_id: <printer device id>          # enables the controls (qidi_box.send_gcode)
// print_state: sensor.q2_current_print_state     # controls are disabled while "printing"
// change: sensor.dining_room_q2_box_filament_change  # optional: banner during a colour change
// warnings: sensor.dining_room_q2_box_warnings       # optional: shows box warnings
// nozzle: sensor.q2_extruder_temperature             # optional: shown while heating
// nozzle_target: number.q2_extruder_target           # optional: shown while heating
// filaments:                              # optional: extra filaments for the dropdowns, e.g. ones
//   Test: [[QFL90, PLA, PLA, 190, 240]]   # added to the printer's filament-0.4.json by hand
// color_names:                            # optional: names for exact colours, e.g. from FilaMan
//   "#68724D": Matte Dark Green           # (other colours get the nearest common colour name)
// colors                                  # optional override of the colour palette
//                                         # (the last swatch picks any other colour)
//
// Controls send what the Q2 touchscreen (QIDI_Client) sends on firmware with the Box V2
// multi_color_controller (n = 0-based slot as a bare integer; "SLOT=slot2" fails with
// "unable to parse slot2"):
//   LOAD_FILAMENT_CONTROL / UNLOAD_FILAMENT_CONTROL / EJECT_FILAMENT_CONTROL SLOT=<n>
//   UPDATE_FILAMENT_INFORMATION SLOT=<n> COLOR='<hex>' VENDOR='<vendor>' FILAMENT='<filament name>'
// (all four confirmed by capturing the touchscreen's own commands on 2026-10-23)
// (Fluidd's E_LOAD / E_UNLOAD / E_BOX and its 2-vendor SAVE_VARIABLE lists are legacy and
// not registered on this firmware.)

// Box V2 material database: /home/qidi/QIDI_Client/resource/filament_config/filament-0.4.json on the Q2
// (the same list the touchscreen and multi_color_controller use). [filament_id, name, type, min °C, max °C]
const FILAMENT_DB = {
  "QIDI": [
    ["QFB53", "ABS Odorless", "ABS", 240, 280],
    ["QFB54", "ABS Rapido", "ABS", 240, 280],
    ["QFB55", "ABS Rapido Metal", "ABS", 240, 280],
    ["QFB50", "ABS-GF", "ABS-GF", 240, 280],
    ["QFB01", "ASA", "ASA", 240, 280],
    ["QFB02", "ASA-Aero", "ASA-AERO", 240, 280],
    ["QFB51", "ASA-CF20 Core", "ASA-CF", 260, 280],
    ["QFN12", "PA12-CF", "PA12-CF", 280, 300],
    ["QFN05", "PA6-CF", "PA6-CF", 280, 300],
    ["QFN04", "PAHT-CF", "PAHT-CF", 300, 320],
    ["QFN14", "PAHT-GF", "PAHT-GF", 300, 320],
    ["QFC02", "PC/ABS-FR", "PC-ABS-FR", 240, 280],
    ["QFU03", "PEBA 95A", "PEBA", 230, 260],
    ["QFT01", "PET-CF", "PET-CF", 280, 320],
    ["QFT02", "PET-GF", "PET-GF", 280, 320],
    ["QFG00", "PETG Basic", "PETG", 240, 280],
    ["QFG02", "PETG Rapido", "PETG", 240, 275],
    ["QFG03", "PETG Tough", "PETG", 220, 270],
    ["QFG04", "PETG Translucent", "PETG", 240, 280],
    ["QFG50", "PETG-CF", "PETG-CF", 240, 270],
    ["QFG51", "PETG-GF", "PETG-GF", 240, 270],
    ["QFA00", "PLA Basic", "PLA", 190, 240],
    ["QFA01", "PLA Matte Basic", "PLA", 190, 240],
    ["QFA02", "PLA Rapido", "PLA", 190, 240],
    ["QFA03", "PLA Rapido Matte", "PLA", 190, 240],
    ["QFA04", "PLA Rapido Metal", "PLA", 190, 240],
    ["QFA05", "PLA Silk", "PLA", 190, 240],
    ["QFA50", "PLA-CF", "PLA-CF", 210, 250],
    ["QFP01", "PPS-CF", "PPS-CF", 300, 350],
    ["QFP02", "PPS-GF", "PPS-GF", 300, 350],
    ["QFS03", "Support For PAHT", "PAHT-S", 260, 280],
    ["QFS01", "Support For PET/PA", "PA-S", 260, 280],
    ["QFU01", "TPU 95A-HF", "TPU", 200, 250],
    ["QFU00", "TPU-Aero", "TPU-AERO", 230, 270],
    ["QFU02", "TPU-GF", "TPU-GF", 240, 270],
    ["QFN20", "UltraPA", "UltraPA", 250, 290],
    ["QFN21", "UltraPA-CF25", "UltraPA-CF25", 300, 320],
    ["QFA16", "WOOD Rapido", "PLA", 190, 220],
  ],
  "Generic": [
    ["QFB91", "ABS", "ABS", 240, 280],
    ["QFC90", "PC", "PC", 260, 290],
    ["QFG90", "PETG", "PETG", 220, 270],
    ["QFA90", "PLA", "PLA", 190, 240],
    ["QFA92", "PLA Silk", "PLA", 190, 240],
    ["QFA91", "PLA+", "PLA", 190, 240],
    ["QFU91", "TPU 95A", "TPU", 200, 250],
  ],
  "Bambu": [
    ["QFL32", "ABS", "ABS", 240, 280],
    ["QFL31", "PETG", "PETG", 220, 270],
    ["QFL30", "PLA", "PLA", 190, 240],
  ],
  "HATCHBOX": [
    ["QFL12", "ABS", "ABS", 240, 280],
    ["QFL11", "PETG", "PETG", 220, 270],
    ["QFL10", "PLA", "PLA", 190, 240],
  ],
  "Overture": [
    ["QFL62", "ABS", "ABS", 240, 280],
    ["QFL60", "PLA", "PLA", 190, 240],
  ],
  "Polymaker": [
    ["QFL22", "ABS", "ABS", 240, 280],
    ["QFL20", "PLA", "PLA", 190, 240],
    ["QFL24", "PLA-HT", "PLA", 190, 240],
  ],
};

// Colour palette from [colordict] in officiall_filas_list.cfg.
const DEFAULT_COLORS = {
  1: "#FAFAFA", 2: "#060606", 3: "#D9E3ED", 4: "#5CF30F", 5: "#63E492", 6: "#2850FF", 7: "#FE98FE", 8: "#DFD628",
  9: "#228332", 10: "#99DEFF", 11: "#1714B0", 12: "#CEC0FE", 13: "#CADE4B", 14: "#1353AB", 15: "#5EA9FD", 16: "#A878FF",
  17: "#FE717A", 18: "#FF362D", 19: "#E2DFCD", 20: "#898F9B", 21: "#6E3812", 22: "#CAC59F", 23: "#F28636", 24: "#B87F2B",
};

// Common colour names, for naming a slot's colour when `color_names:` doesn't have it.
const COLOR_NAMES = {
  "#000000": "Black", "#FFFFFF": "White", "#F5F0DC": "Cream", "#DFD1A7": "Beige", "#C0C0C0": "Light Grey",
  "#8A8F96": "Grey", "#4A4D52": "Dark Grey", "#A6A9AA": "Silver", "#E4BD68": "Gold", "#847D48": "Bronze",
  "#E00000": "Red", "#8B0000": "Dark Red", "#F45D6D": "Watermelon Red", "#FF8FB4": "Pink", "#E8AFCF": "Light Pink",
  "#FF00FF": "Magenta", "#8344B0": "Purple", "#4B1F6F": "Dark Purple", "#AE96D4": "Lilac", "#B8ACD6": "Lavender",
  "#0050FF": "Bright Blue", "#2F6EBA": "Blue", "#C08A3E": "Tan", "#1714B0": "Royal Blue", "#0C2340": "Navy", "#042F56": "Dark Blue", "#5EA9FD": "Sky Blue",
  "#A3D8E1": "Ice Blue", "#00C8D8": "Cyan", "#008080": "Teal", "#2C9A2C": "Green", "#1E5631": "Dark Green",
  "#68724D": "Olive Green", "#A6E22E": "Lime", "#98E5C1": "Mint", "#FFE000": "Yellow", "#FFC72C": "Amber",
  "#FF8C00": "Orange", "#FF6A13": "Bright Orange", "#6E3812": "Brown", "#7D6556": "Dark Brown", "#B19870": "Wood",
};

const rgb = (hex) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

// A name for a colour: from `color_names:` when it lists the exact colour, else the
// closest common colour (by "redmean" distance, which roughly follows how we see colour).
const colorName = (hex, names) => {
  const c = rgb(hex);
  if (!c) return "";
  const key = Object.keys(names || {}).find((k) => k.replace("#", "").toLowerCase() === hex.replace("#", "").toLowerCase());
  if (key) return String(names[key]);
  let best = "", bestD = Infinity;
  for (const [h, name] of Object.entries(COLOR_NAMES)) {
    const [r, g, b] = rgb(h);
    const rm = (c[0] + r) / 2;
    const d = (2 + rm / 256) * (c[0] - r) ** 2 + 4 * (c[1] - g) ** 2 + (2 + (255 - rm) / 256) * (c[2] - b) ** 2;
    if (d < bestD) { bestD = d; best = name; }
  }
  return best;
};

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// Pick black or white text for a hex background.
const inkFor = (hex) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return "var(--primary-text-color)";
  const n = parseInt(m[1], 16);
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.6 ? "#000" : "#fff";
};

const keyFor = (dict, value) => Object.keys(dict).find((k) => String(dict[k]).toLowerCase() === String(value ?? "").toLowerCase());

// The card's filament list: FILAMENT_DB, plus the card's `filaments:` option, plus any filament a
// slot reports that the list doesn't have. The last two cover filaments added to the printer's
// filament-0.4.json by hand, which the touchscreen and the Box accept but this card can't know.
// `filaments:` takes, per vendor, [id, name, type, min, max] lists or
// { id, name, type, min_temp, max_temp } objects.
// Vendor and name are sent quoted in G-code, so entries that can't be are left out.
// The db has no prototype, so a vendor called "constructor" or "__proto__" is just a vendor.
const sendable = (text) => typeof text === "string" && text.trim() !== "" && !/['"\r\n]/.test(text);

const buildDb = (extra, slotAttrs) => {
  const db = Object.create(null);
  for (const [v, list] of Object.entries(FILAMENT_DB)) db[v] = [...list];
  const add = (vendor, f) => {
    if (!sendable(vendor) || !sendable(f[1])) return;
    const list = Object.hasOwn(db, vendor) ? db[vendor] : (db[vendor] = []);
    if (!list.some((x) => (f[0] && x[0] === f[0]) || x[1] === f[1])) list.push(f);
  };
  for (const [vendor, list] of Object.entries(extra || {})) {
    for (const e of Array.isArray(list) ? list : []) {
      const f = Array.isArray(e) ? e : [e?.id, e?.name, e?.type, e?.min_temp, e?.max_temp];
      add(String(vendor), [String(f[0] ?? `${vendor} ${f[1]}`), String(f[1] ?? ""), f[2] ?? "", f[3] ?? "?", f[4] ?? "?"]);
    }
  }
  for (const { s, a } of slotAttrs) {
    if (!s || !a.vendor || ["Empty", "unavailable", "unknown", ""].includes(s.state)) continue;
    add(a.vendor, [a.filament_id || `${a.vendor} ${s.state}`, s.state, a.filament_type || "", a.min_temp ?? "?", a.max_temp ?? "?"]);
  }
  return db;
};

// By id, in the given vendor's list first: the same id may be in more than one.
const findFilament = (db, id, vendor) => {
  const order = vendor && Object.hasOwn(db, vendor) ? [[vendor, db[vendor]], ...Object.entries(db)] : Object.entries(db);
  for (const [vendor, list] of order) {
    const f = list.find((x) => x[0] === id);
    if (f) return { vendor, id: f[0], name: f[1] };
  }
  return null;
};

// A slot sensor's filament: by filament_id (the QIDI Box integration's sensors), else by vendor
// and name (the Moonraker integration's Box Slot N Filament sensors carry no filament_id).
const slotFilament = (db, s, a) => {
  const byId = findFilament(db, a.filament_id, a.vendor);
  if (byId) return byId;
  const f = (Object.hasOwn(db, a.vendor ?? "") ? db[a.vendor] : []).find((x) => x[1] === s?.state);
  return f ? { vendor: a.vendor, id: f[0], name: f[1] } : null;
};

const spool = (color, empty) => {
  const body = empty ? "none" : color;
  const dash = empty ? ' stroke-dasharray="3 3"' : "";
  return `<svg viewBox="0 0 64 72" class="spool" aria-hidden="true">
    <ellipse cx="12" cy="36" rx="9" ry="33" class="flange"/>
    <rect x="12" y="10" width="40" height="52" fill="${body}" class="body"${dash}/>
    <ellipse cx="52" cy="36" rx="9" ry="33" class="flange"/>
    <ellipse cx="52" cy="36" rx="3" ry="9" class="hub"/>
  </svg>`;
};

const BUTTONS = [
  { cmd: "EJECT_FILAMENT_CONTROL", label: "Eject", confirm: "Eject the filament in slot {slot} back out of the box?" },
  { cmd: "LOAD_FILAMENT_CONTROL", label: "Load", confirm: "Load the filament from slot {slot} into the toolhead?" },
  { cmd: "UNLOAD_FILAMENT_CONTROL", label: "Unload", confirm: "Unload the filament in slot {slot} from the toolhead?" },
];

class QidiBoxCard extends HTMLElement {
  setConfig(config) {
    if (!Array.isArray(config.slots) || !config.slots.length) throw new Error("slots: list of slot filament sensors is required");
    this._config = config;
    this._key = "";
    this._selected = this._selected ?? 0;
    if (!this.shadowRoot) this.attachShadow({ mode: "open" });
  }

  set hass(hass) {
    this._hass = hass;
    const c = this._config;
    const ids = [...c.slots, c.humidity, c.temperature, c.drying, c.print_state, c.change, c.warnings, c.nozzle, c.nozzle_target].filter(Boolean);
    // Only re-render when one of our entities changed, and never while a dropdown or the
    // colour picker is open.
    const key = ids.map((id) => { const s = hass.states[id]; return s ? s.state + JSON.stringify(s.attributes) : "-"; }).join("|");
    if (key === this._key) return;
    this._key = key;
    this._renderWhenFree();
  }

  // Re-render now, or once the open dropdown or colour picker loses focus.
  _renderWhenFree() {
    if (["SELECT", "INPUT"].includes(this.shadowRoot.activeElement?.tagName)) { this._pending = true; return; }
    this._render();
  }

  // The card's filament list, from its config and what the slots report now.
  _buildDb() {
    return buildDb(this._config.filaments, this._config.slots.map((_, i) => this._slotInfo(i)));
  }

  _slotInfo(i) {
    const s = this._hass.states[this._config.slots[i]];
    const a = s?.attributes || {};
    const empty = !s || s.state === "Empty" || a.runout === true;
    return { s, a, empty, loaded: !empty && (a.active === true || a.slot_state === 2) };
  }

  // Load/unload/eject take ~2.5 min, so they are sent with wait: false (ha-qidi-box's
  // qidi_box.send_gcode): the call returns after a few seconds and still fails if Klipper
  // rejects the command straight away.
  _send(gcode, long = false) {
    return this._hass.callService("qidi_box", "send_gcode", { device_id: this._config.device_id, gcode, ...(long && { wait: false }) })
      .catch((e) => alert(`QIDI Box: "${gcode}" failed: ${e.message || e}`));
  }

  _render() {
    const hass = this._hass, c = this._config;
    const labels = c.labels || c.slots.map((_, i) => `1${String.fromCharCode(65 + i)}`);
    const colors = c.colors || DEFAULT_COLORS;
    const sel = Math.min(this._selected, c.slots.length - 1);
    const db = this._buildDb();

    const slots = c.slots.map((id, i) => {
      const { s, a, empty, loaded } = this._slotInfo(i);
      const color = a.color || "#888";
      const name = empty ? "Empty" : s.state === "unavailable" || s.state === "unknown" ? "?" : s.state;
      const temps = !empty && a.min_temp && a.max_temp ? `${a.min_temp}–${a.max_temp} °C` : "";
      const cname = colorName(a.color, c.color_names) || a.filament_type || "";
      return `<div class="slot${empty ? " empty" : ""}${loaded ? " loaded" : ""}${i === sel ? " selected" : ""}" data-slot="${i}">
        <div class="label">${esc(labels[i])}</div>
        ${spool(color, empty)}
        <div class="marker">${loaded ? "▲" : ""}</div>
        <div class="name">${esc(name)}</div>
        <div class="meta">${empty ? "&nbsp;" : `<span class="chip" title="${esc(String(color).toUpperCase())}" style="background:${esc(color)};color:${inkFor(color)}">${esc(cname)}</span>`}</div>
        <div class="meta">${esc(temps) || "&nbsp;"}</div>
      </div>`;
    }).join("");

    const st = (id) => (id && hass.states[id]) || null;
    const hum = st(c.humidity), temp = st(c.temperature), dry = st(c.drying);
    const footer = [
      dry ? `<span class="pill" data-entity="${esc(c.drying)}"><span class="dot ${dry.state === "on" ? "on" : ""}"></span>${dry.state === "on" ? "DRYING" : "NOT DRYING"}</span>` : "",
      temp ? `<span class="pill" data-entity="${esc(c.temperature)}">🌡 ${esc(temp.state)}${esc(temp.attributes.unit_of_measurement || "")}</span>` : "",
      hum ? `<span class="pill" data-entity="${esc(c.humidity)}">💧 ${esc(hum.state)}${esc(hum.attributes.unit_of_measurement || "%")}</span>` : "",
    ].join("");

    // Filament change banner (Box Filament Change sensor from the Moonraker integration).
    let banner = "";
    const chg = st(c.change);
    const slotLabel = (n) => (n ? labels[n - 1] || `#${n}` : "");
    if (chg && !["idle", "unknown", "unavailable"].includes(chg.state)) {
      const ca = chg.attributes || {};
      // Remember the slot we came from and are going to, so "changing" after the
      // task ends can be shown as purging the new filament. The "from" slot is only
      // known before the task starts or while it runs; during the purge loaded_slot
      // already holds the new filament.
      if (ca.target_slot) {
        this._changeTo = ca.target_slot;
        const from = this._preFrom ?? (ca.loaded_slot !== ca.target_slot ? ca.loaded_slot : null);
        if (!this._changeFrom && from && from !== ca.target_slot) this._changeFrom = from;
      } else if (!this._changeTo && ca.loaded_slot) {
        this._preFrom = ca.loaded_slot;
      }
      const steps = ["cutting", "unloading", "loading"];
      const idx = steps.indexOf(chg.state);
      const words = { starting: "Starting", heat: "Heating", cutting: "Cutting filament", unloading: "Unloading", loading: "Loading", wipe: "Wiping nozzle", eject: "Ejecting", paused: "Paused" };
      let text = chg.state === "changing"
        ? (this._changeTo ? `Purging ${slotLabel(this._changeTo)}` : "In progress")
        : words[chg.state] || chg.state;
      // Unloading works on the slot currently in the toolhead (loaded_slot, which differs from
      // target_slot during a swap); loading and ejecting work on target_slot.
      const stepSlot = { unloading: ca.loaded_slot ?? this._changeFrom ?? ca.target_slot, loading: ca.target_slot, eject: ca.target_slot }[chg.state];
      if (stepSlot) text += ` Slot ${slotLabel(stepSlot)}`;
      const noz = Number(st(c.nozzle)?.state), tgt = Number(st(c.nozzle_target)?.state);
      if (chg.state === "heat" && Number.isFinite(noz))
        text += ` ${Math.round(noz)}${Number.isFinite(tgt) && tgt > 0 ? ` / ${Math.round(tgt)}` : ""} °C`;
      const route = this._changeTo
        ? `${this._changeFrom ? esc(slotLabel(this._changeFrom)) + " " : ""}→ ${esc(slotLabel(this._changeTo))}`
        : "";
      const done = chg.state === "changing" && this._changeTo ? 3 : idx;
      const bar = steps.map((s, n) => `<span class="seg${n < done ? " done" : n === done ? " now" : ""}" title="${s}"></span>`).join("");
      banner = `<div class="change" data-entity="${esc(c.change)}">
          <div class="change-row"><span class="spin"></span><b>Filament change</b>${route ? `<span class="route">${route}</span>` : ""}<span class="what">${esc(text)}</span></div>
          <div class="bar">${bar}</div>
        </div>`;
    } else if (chg) {
      this._changeTo = null; this._changeFrom = null; this._preFrom = null;
    }
    const warn = st(c.warnings);
    if (warn && Number(warn.state) > 0) {
      const list = (warn.attributes.warnings || []).map((w) => esc(typeof w === "string" ? w : JSON.stringify(w))).join("<br>");
      banner += `<div class="warn" data-entity="${esc(c.warnings)}">⚠ Box warning${Number(warn.state) > 1 ? "s" : ""}: ${list || esc(warn.state)}</div>`;
    }

    let controls = "";
    if (c.device_id) {
      const { s, a, empty, loaded } = this._slotInfo(sel);
      const printing = st(c.print_state)?.state === "printing";
      const off = printing ? "disabled" : "";
      // A load/unload/eject runs for minutes after the call returns. Lock the buttons while the
      // change sensor shows it running, plus a grace period for the sensor's polling delay,
      // so a second press doesn't queue another flow.
      const busy = Date.now() < (this._busyUntil || 0) || (chg && !["idle", "unknown", "unavailable"].includes(chg.state));
      // Same enable rules as QIDI's Fluidd box card.
      const enabled = [!empty, !empty && !loaded, loaded].map((ok) => ok && !printing && !busy);
      const buttons = BUTTONS.map((b, n) => `<button class="action" data-action="${n}" ${enabled[n] ? "" : "disabled"}>${b.label}</button>`).join("");
      // Vendor picked in the dropdown but no filament chosen yet is kept as a local draft.
      const current = slotFilament(db, s, a);
      const vendor = (this._draft?.slot === sel && this._draft.vendor) || current?.vendor || "";
      const fil = current && current.vendor === vendor ? current.id : "";
      const cKey = keyFor(colors, a.color);
      this._ctl = { vendor, fil: current && current.vendor === vendor ? current.id : "", color: a.color || "" };
      const vendorOpts = (vendor ? "" : `<option value="" selected>—</option>`) +
        Object.keys(db).map((v) => `<option value="${esc(v)}" ${v === vendor ? "selected" : ""}>${esc(v)}</option>`).join("");
      const filOpts = (fil ? "" : `<option value="" selected>${vendor ? "Choose filament…" : "—"}</option>`) +
        (Object.hasOwn(db, vendor) ? db[vendor] : []).map(([id, name, , lo, hi]) =>
          `<option value="${esc(id)}" ${id === fil ? "selected" : ""}>${esc(name)} (${esc(lo)}–${esc(hi)} °C)</option>`).join("");
      // Any colour outside the palette: the Box stores and reports it exactly.
      const custom = /^#[0-9a-f]{6}$/i.test(a.color || "") && !cKey;
      const swatches = Object.entries(colors).map(([k, hex]) =>
        `<button class="swatch${k === cKey ? " current" : ""}" data-color="${esc(hex)}" title="${esc(hex)}" style="background:${esc(hex)}" ${off}></button>`).join("") +
        `<label class="swatch picker${custom ? " current" : ""}" title="${custom ? esc(a.color.toUpperCase()) : "Other colour…"}"
           style="background:${custom ? esc(a.color) : "conic-gradient(red, yellow, lime, aqua, blue, magenta, red)"}">
           <input type="color" data-custom value="${esc(custom ? a.color.toLowerCase() : "#fafafa")}" ${off}></label>`;
      controls = `
        <div class="controls">
          <div class="buttons">${buttons}
            ${printing ? `<div class="note">Controls are disabled while printing</div>` : ""}</div>
          <div class="settings">
            <div class="row"><span>Slot</span><b>${esc(labels[sel])}</b></div>
            <label class="row"><span>Vendor</span><select data-var="vendor" ${off}>${vendorOpts}</select></label>
            <label class="row"><span>Filament</span><select data-var="filament" ${off}>${filOpts}</select></label>
            <div class="row color"><span>Color</span><div class="swatches">${swatches}</div></div>
            ${/^#[0-9a-f]{6}$/i.test(a.color || "") ? `<div class="row"><span></span><span class="cname">${esc(colorName(a.color, c.color_names))} · ${esc(a.color.toUpperCase())}</span></div>` : ""}
          </div>
        </div>`;
    }

    this.shadowRoot.innerHTML = `
      <style>
        ha-card { padding: 12px 12px 10px; }
        .title { font-size: 16px; font-weight: 500; margin: 0 4px 8px; }
        .box { border: 1px solid var(--divider-color); border-radius: 12px; padding: 10px 6px 8px; }
        .slots { display: grid; grid-template-columns: repeat(${c.slots.length}, 1fr); gap: 4px; }
        .slot { display: flex; flex-direction: column; align-items: center; cursor: pointer; border-radius: 10px; padding: 4px 2px; min-width: 0; border: 1.5px solid transparent; }
        .slot:hover { background: var(--secondary-background-color); }
        .slot.selected { border-color: var(--primary-color); }
        .label { font-size: 12px; font-weight: 600; color: var(--secondary-text-color); border: 1.5px solid var(--secondary-text-color);
                 border-radius: 50%; width: 26px; height: 26px; display: flex; align-items: center; justify-content: center; margin-bottom: 6px; }
        .loaded .label { color: var(--primary-color); border-color: var(--primary-color); }
        .spool { width: 100%; max-width: 72px; height: auto; }
        .flange { fill: var(--card-background-color, #1c1c1c); stroke: var(--secondary-text-color); stroke-width: 1.5; }
        .body { stroke: var(--secondary-text-color); stroke-width: 1.5; }
        .hub { fill: none; stroke: var(--secondary-text-color); stroke-width: 1.2; }
        .empty .spool { opacity: .45; }
        .marker { height: 14px; font-size: 11px; line-height: 14px; color: var(--primary-color); }
        .name { font-size: 13px; font-weight: 500; text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
        .empty .name { color: var(--secondary-text-color); font-weight: 400; }
        .meta { font-size: 11px; color: var(--secondary-text-color); margin-top: 3px; white-space: nowrap; }
        .chip { padding: 1px 6px; border-radius: 6px; font-weight: 600; font-size: 10px; border: 1px solid var(--divider-color);
          display: inline-block; max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; vertical-align: bottom; }
        .cname { font-size: 12px; color: var(--secondary-text-color); }
        .footer { display: flex; justify-content: flex-end; gap: 6px; margin-top: 8px; flex-wrap: wrap; }
        .pill { font-size: 12px; font-weight: 600; letter-spacing: .03em; border: 1px solid var(--divider-color); border-radius: 8px;
                padding: 3px 8px; display: inline-flex; align-items: center; gap: 6px; cursor: pointer; }
        .dot { width: 7px; height: 7px; border-radius: 50%; background: var(--disabled-text-color, #777); }
        .dot.on { background: var(--warning-color, #ff9800); }
        .controls { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr); gap: 14px; margin-top: 12px; }
        @media (max-width: 520px) { .controls { grid-template-columns: 1fr; } }
        .buttons { display: flex; flex-direction: column; gap: 8px; }
        .action { font: inherit; font-size: 13px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; padding: 10px;
                  border-radius: 8px; border: none; cursor: pointer; background: var(--primary-color); color: var(--text-primary-color, #fff); }
        .action:disabled { background: var(--secondary-background-color); color: var(--disabled-text-color, #777); cursor: default; }
        .note { font-size: 11px; color: var(--secondary-text-color); text-align: center; }
        .settings { display: flex; flex-direction: column; gap: 8px; }
        .row { display: grid; grid-template-columns: 72px 1fr; align-items: center; gap: 8px; font-size: 14px; }
        .row span { color: var(--secondary-text-color); }
        select { font: inherit; padding: 7px 8px; border-radius: 8px; border: 1px solid var(--divider-color);
                 background: var(--secondary-background-color); color: var(--primary-text-color); min-width: 0; }
        .row.color { align-items: start; }
        .swatches { display: grid; grid-template-columns: repeat(auto-fill, minmax(22px, 1fr)); gap: 5px; }
        .swatch { width: 22px; height: 22px; border-radius: 50%; border: 1px solid var(--divider-color); cursor: pointer; padding: 0; }
        .swatch.current { outline: 2px solid var(--primary-color); outline-offset: 2px; }
        .swatch.picker { display: block; position: relative; overflow: hidden; box-sizing: border-box; }
        .swatch.picker input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; border: 0; padding: 0; }
        .change { margin-top: 10px; padding: 10px 12px; border-radius: 10px; cursor: pointer;
                  border: 1px solid var(--primary-color); background: color-mix(in srgb, var(--primary-color) 12%, transparent); }
        .change-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 14px; }
        .route { font-weight: 600; color: var(--primary-color); }
        .what { margin-left: auto; color: var(--secondary-text-color); }
        .spin { width: 12px; height: 12px; border-radius: 50%; border: 2px solid var(--primary-color); border-top-color: transparent;
                animation: spin 1s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }
        .bar { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; margin-top: 8px; }
        .seg { height: 4px; border-radius: 2px; background: var(--divider-color); }
        .seg.done { background: var(--primary-color); }
        .seg.now { background: var(--primary-color); opacity: .5; animation: pulse 1.2s ease-in-out infinite; }
        @keyframes pulse { 50% { opacity: .15; } }
        .warn { margin-top: 8px; padding: 8px 12px; border-radius: 10px; cursor: pointer; font-size: 13px;
                border: 1px solid var(--error-color, #db4437); color: var(--error-color, #db4437); }
      </style>
      <ha-card>
        ${c.title ? `<div class="title">${esc(c.title)}</div>` : ""}
        <div class="box"><div class="slots">${slots}</div></div>
        ${banner}
        ${footer ? `<div class="footer">${footer}</div>` : ""}
        ${controls}
      </ha-card>`;

    const root = this.shadowRoot;
    root.querySelectorAll("[data-entity]").forEach((el) =>
      el.addEventListener("click", () => this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: el.dataset.entity }, bubbles: true, composed: true })))
    );
    root.querySelectorAll("[data-slot]").forEach((el) =>
      el.addEventListener("click", () => { this._selected = Number(el.dataset.slot); this._render(); })
    );
    root.querySelectorAll("[data-action]").forEach((el) =>
      el.addEventListener("click", () => {
        const b = BUTTONS[Number(el.dataset.action)];
        if (!confirm(b.confirm.replace("{slot}", labels[sel]))) return;
        this._busyUntil = Date.now() + 60000;
        setTimeout(() => this._renderWhenFree(), 60000);
        this._render();
        this._send(`${b.cmd} SLOT=${sel}`, true);
      })
    );
    const update = (vendor, fil, color) => {
      const hex = String(color || "#FAFAFA").replace("#", "").toUpperCase();
      this._draft = null;
      // The touchscreen sends the filament's name (FILAMENT='PLA+'), not its id. The list is
      // built again from the slots' current state, which may have changed since the render.
      const name = findFilament(this._buildDb(), fil, vendor)?.name || fil;
      if (!sendable(vendor) || !sendable(name)) return;
      this._send(`UPDATE_FILAMENT_INFORMATION SLOT=${sel} COLOR='${hex}' VENDOR='${vendor}' FILAMENT='${name}'`);
    };
    root.querySelectorAll("select[data-var]").forEach((el) => {
      el.addEventListener("change", () => {
        if (el.value === "") return;
        if (el.dataset.var === "vendor") { this._draft = { slot: sel, vendor: el.value }; this._render(); }
        else update(this._ctl.vendor, el.value, this._ctl.color);
      });
      el.addEventListener("blur", () => { if (this._pending) { this._pending = false; this._render(); } });
    });
    root.querySelectorAll("[data-color]").forEach((el) =>
      el.addEventListener("click", () => {
        if (!this._ctl.fil) { alert("Choose a vendor and filament for this slot first."); return; }
        update(this._ctl.vendor, this._ctl.fil, el.dataset.color);
      })
    );
    const picker = root.querySelector("input[data-custom]");
    if (picker) {
      picker.addEventListener("click", (e) => {
        if (!this._ctl.fil) { e.preventDefault(); alert("Choose a vendor and filament for this slot first."); }
      });
      // "change" fires once the colour is confirmed, not on every drag. The slot's
      // vendor and filament are read again, as they may have changed while it was open.
      picker.addEventListener("change", () => {
        const info = this._slotInfo(sel);
        const now = slotFilament(this._buildDb(), info.s, info.a);
        update(now?.vendor || this._ctl.vendor, now?.id || this._ctl.fil, picker.value);
        picker.blur();
      });
      picker.addEventListener("blur", () => { if (this._pending) { this._pending = false; this._render(); } });
    }
  }

  getCardSize() { return this._config?.device_id ? 8 : 4; }
  getGridOptions() { return { columns: 12, rows: "auto", min_rows: 4 }; }
}

if (!customElements.get("qidi-box-card")) customElements.define("qidi-box-card", QidiBoxCard);
window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "qidi-box-card"))
  window.customCards.push({ type: "qidi-box-card", name: "QIDI Box", description: "Fluidd-style spool view and controls for a QIDI Box" });

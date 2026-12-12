/**
 * Border picker presets (30 Nous-style viewport frames).
 *
 * Each preset is self-contained: `html` is the static frame markup that goes
 * inside the fixed #mscf overlay, and `css` is scoped to #mscf. Dark-mode
 * overrides use the DK selector. Any element with class `mscf-thumb` inside a
 * `.rail` tracks page scroll through the --p / --r custom properties.
 *
 * To make one permanent: copy BASE_FRAME_CSS + that preset's css/html into a
 * small always-on component and delete the picker.
 */

export type BorderPreset = {
  n: number;
  name: string;
  desc: string;
  /** FX (edge shimmer + click/scroll glow) on by default. */
  fx: boolean;
  /** Glow colours for FX. */
  fxc: [string, string];
  /** Width (px) of the edge band FX glows inside. */
  band: number;
  /** Swatch background for the jump list. */
  sw: string;
  html: string;
  css: string;
};

const DK = 'html[data-site-theme="dark"] #mscf';
const ring = '<div class="abs ring"></div>';
const rail = '<div class="abs rail"><div class="abs mscf-thumb"></div></div>';
const corners = (cls: string, off: string) =>
  [
    'left:' + off + ';top:' + off,
    'right:' + off + ';top:' + off,
    'left:' + off + ';bottom:' + off,
    'right:' + off + ';bottom:' + off,
  ]
    .map((s) => '<div class="abs ' + cls + '" style="' + s + '"></div>')
    .join("");

const blueprintLabels = (() => {
  let out = "";
  for (let i = 1; i <= 30; i++) {
    out += '<span class="abs lbl" style="left:calc(18px + ' + i * 100 + 'px);top:3px">' + i * 100 + "</span>";
  }
  for (let i = 1; i <= 20; i++) {
    out += '<span class="abs lbl v" style="right:3px;top:calc(18px + ' + i * 100 + 'px)">' + String.fromCharCode(64 + i) + "</span>";
  }
  return out;
})();

export const BASE_FRAME_CSS = `
html.mscf-on{scrollbar-width:none!important;scrollbar-gutter:auto!important}
html.mscf-on::-webkit-scrollbar{display:none;width:0;height:0}
#mscf{position:fixed;inset:0;pointer-events:none;z-index:2147483000;--ink:#1e251c;--mat:#f3f4f0;--page:#e3e5e0;contain:layout style}
html[data-site-theme="dark"] #mscf{--ink:#e6ebe6;--mat:#111715;--page:#090e0d}
#mscf *{box-sizing:border-box;pointer-events:none}
#mscf .abs{position:absolute}
#mscf .ring{inset:0;-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0)}
#mscf .mscf-thumb{--th:max(var(--tmin,28px),calc(var(--r,.25) * 100%));height:var(--th);top:calc(var(--p,0) * (100% - var(--th)));will-change:top}
#mscf .fx{position:absolute;inset:0;padding:var(--fb,6px);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0)}
#mscf .fx-amb{overflow:hidden;contain:strict;opacity:.45;animation:mscf-bloom 42s ease-in-out infinite}
#mscf .fx-amb:before{content:"";position:absolute;top:0;left:0;width:300%;height:300%;background:linear-gradient(160deg,transparent 0%,var(--fx) 15%,var(--fx2) 20%,transparent 30% 40%,var(--fx) 55%,var(--fx2) 60%,transparent 72% 80%,var(--fx) 95%,var(--fx2) 100%);animation:mscf-arc 14s linear infinite alternate}
#mscf .fx-click{opacity:0;background:radial-gradient(ellipse 180px 180px at var(--cx,50%) var(--cy,0%),var(--fx),transparent 100%)}
#mscf .fx-click.on{animation:mscf-click .9s ease-out}
#mscf .fx-scroll{opacity:0;background:radial-gradient(ellipse 120px 240px at 0% var(--sy,10%),var(--fx),transparent),radial-gradient(ellipse 120px 240px at 100% var(--sy,10%),var(--fx),transparent);transition:opacity .6s ease-out}
#mscf .fx-scroll.on{opacity:.6;transition-duration:.16s}
@keyframes mscf-arc{0%{transform:translate(-10%,-10%)}to{transform:translate(-50%,-50%)}}
@keyframes mscf-bloom{0%,68%,92%,to{opacity:.45}80%{opacity:.9}}
@keyframes mscf-click{0%{opacity:0}14%{opacity:.95}to{opacity:0}}
@media (prefers-reduced-motion:reduce){#mscf .fx-amb,#mscf .fx-amb:before{animation:none}#mscf .fx-click,#mscf .fx-scroll{display:none}}
`;

export const PRESETS: BorderPreset[] = [
  {
    n: 1, name: "Nous homage, cobalt", fx: true, fxc: ["#a9a9ff", "#3a3af7"], band: 5,
    desc: "Straight Nous port: 5px cobalt frame, pale thumb in a blue right rail, corner notch.",
    sw: "#0000f2",
    html: ring + rail + '<div class="abs notch"></div>',
    css: `#mscf .ring{padding:5px 11px 5px 5px;background:#0000f2}
#mscf .rail{top:5px;bottom:5px;right:0;width:11px}
#mscf .mscf-thumb{left:3px;width:5px;border-radius:3px;background:rgba(242,242,242,.75)}
#mscf .notch{top:5px;right:11px;width:13px;height:13px;background:#00006e;clip-path:polygon(0 0,100% 0,100% 100%)}
${DK} .ring{background:#1717ff}`,
  },
  {
    n: 2, name: "Razor hairline, paper mat", fx: false, fxc: ["#ffffff", "#c9c7bf"], band: 12,
    desc: "12px paper mat, 1px ink rule and a white inner hairline so the page sits recessed.",
    sw: "#e7e6e1",
    html: ring + '<div class="abs edge"></div><div class="abs rule"></div>' + rail,
    css: `#mscf .ring{padding:12px;background:#e7e6e1}
#mscf .rule{inset:11px;border:1px solid #0a0a0a;box-shadow:inset 0 0 0 1px rgba(255,255,255,.65),inset 0 10px 22px -12px rgba(0,0,0,.28)}
#mscf .edge{inset:0;box-shadow:inset 0 0 0 1px rgba(255,255,255,.9)}
#mscf .rail{top:12px;bottom:12px;right:4px;width:4px}
#mscf .mscf-thumb{left:1px;width:2px;background:#0a0a0a}
${DK} .ring{background:#1a1c1a}
${DK} .rule{border-color:#d9dcd6;box-shadow:inset 0 0 0 1px rgba(0,0,0,.7),inset 0 10px 22px -12px rgba(0,0,0,.8)}
${DK} .edge{box-shadow:inset 0 0 0 1px rgba(255,255,255,.07)}
${DK} .mscf-thumb{background:#d9dcd6}`,
  },
  {
    n: 3, name: "Graphite bezel, grooved rail", fx: false, fxc: ["#e5e3da", "#7c8086"], band: 16,
    desc: "16px dark bezel, 28px on the right with a recessed groove, bone thumb and corner screws.",
    sw: "linear-gradient(180deg,#2c2f34,#101214)",
    html: ring + '<div class="abs hl"></div><div class="abs bev"></div>' + rail + corners("scr", "5px"),
    css: `#mscf .ring{padding:16px 28px 16px 16px;background:linear-gradient(180deg,#2c2f34,#15171a 40%,#101214)}
#mscf .bev{inset:16px 28px 16px 16px;box-shadow:0 0 0 1px rgba(0,0,0,.9),inset 0 8px 18px rgba(0,0,0,.30),inset 0 0 0 1px rgba(0,0,0,.25)}
#mscf .hl{inset:0;box-shadow:inset 0 0 0 1px rgba(255,255,255,.14)}
#mscf .rail{top:16px;bottom:16px;right:8px;width:12px;background:#07080a;border-radius:6px;box-shadow:inset 0 1px 3px #000,0 0 0 1px rgba(255,255,255,.10)}
#mscf .mscf-thumb{left:2px;width:8px;border-radius:4px;background:linear-gradient(90deg,#9a9d9a,#e5e3da 50%,#9a9d9a);box-shadow:0 0 0 1px rgba(0,0,0,.6)}
#mscf .scr{width:5px;height:5px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#777,#222)}
${DK} .bev{box-shadow:0 0 0 1px rgba(255,255,255,.08),inset 0 8px 18px rgba(0,0,0,.6)}`,
  },
  {
    n: 4, name: "Double rule, archival", fx: false, fxc: ["#ffffff", "#bbbbbb"], band: 6,
    desc: "4px outer rule, 1px inner rule 6px in, square corner nodes; inverts over light and dark.",
    sw: "repeating-linear-gradient(90deg,#111 0 3px,#eee 3px 5px)",
    html: ring + '<div class="abs in"></div>' + corners("n", "6px") + rail,
    css: `#mscf{mix-blend-mode:difference}
#mscf .ring{padding:4px;background:#fff}
#mscf .in{inset:10px;border:1px solid #fff}
#mscf .n{width:9px;height:9px;background:#fff}
#mscf .rail{top:10px;bottom:10px;right:4px;width:6px}
#mscf .mscf-thumb{left:2px;width:2px;background:#fff}`,
  },
  {
    n: 5, name: "Chamfered technical frame", fx: false, fxc: ["#ffffff", "#999999"], band: 6,
    desc: "4px ink frame with 45° cut corners and a thin ink scroll thumb on a guide line.",
    sw: "var(--ink)",
    html: '<div class="abs plate"></div>' + rail,
    css: `#mscf .plate{inset:0;background:var(--ink);clip-path:polygon(48px 0,calc(100% - 48px) 0,100% 48px,100% calc(100% - 48px),calc(100% - 48px) 100%,48px 100%,0 calc(100% - 48px),0 48px,48px 0,49.66px 4px,4px 49.66px,4px calc(100% - 49.66px),49.66px calc(100% - 4px),calc(100% - 49.66px) calc(100% - 4px),calc(100% - 4px) calc(100% - 49.66px),calc(100% - 4px) 49.66px,calc(100% - 49.66px) 4px,49.66px 4px,48px 0)}
#mscf .rail{top:62px;bottom:62px;right:9px;width:3px}
#mscf .rail:before{content:"";position:absolute;left:1px;top:0;bottom:0;width:1px;background:var(--ink);opacity:.25}
#mscf .mscf-thumb{left:0;width:3px;background:var(--ink)}`,
  },
  {
    n: 6, name: "Brass, amber phosphor", fx: true, fxc: ["#ffc15a", "#d8b865"], band: 7,
    desc: "7px brushed-brass rim, faint amber inner glow, lit amber thumb in a dark channel.",
    sw: "linear-gradient(135deg,#5e4519,#d8b865,#8a6a2a,#efd994)",
    html: ring + '<div class="abs glow"></div>' + rail + '<div class="abs notch"></div>',
    css: `#mscf .ring{padding:7px 14px 7px 7px;background:linear-gradient(135deg,#5e4519 0,#d8b865 22%,#8a6a2a 40%,#efd994 58%,#7a5c22 78%,#c9a652 100%)}
#mscf .glow{inset:7px 14px 7px 7px;box-shadow:inset 0 0 0 1px rgba(60,40,10,.85),inset 0 0 70px rgba(214,150,40,.24),inset 0 0 14px rgba(214,150,40,.28)}
#mscf .rail{top:7px;bottom:7px;right:2px;width:10px;background:#2a1d08;border-radius:5px;box-shadow:inset 0 0 3px #000}
#mscf .mscf-thumb{left:2px;width:6px;border-radius:3px;background:#ffc15a;box-shadow:0 0 8px 2px rgba(255,170,60,.75)}
#mscf .notch{top:7px;right:14px;width:12px;height:12px;background:#3a2a0c;clip-path:polygon(0 0,100% 0,100% 100%)}`,
  },
  {
    n: 7, name: "Oxblood signal", fx: true, fxc: ["#ff6a45", "#8a1a12"], band: 6,
    desc: "6px deep-red frame, soft dark-red edge vignette, vermilion corner squares and marker.",
    sw: "#5a0f0c",
    html: ring + '<div class="abs vig"></div>' + rail + corners("sq", "0"),
    css: `#mscf .ring{padding:6px 12px 6px 6px;background:linear-gradient(180deg,#6b130f,#4a0b09)}
#mscf .vig{inset:6px 12px 6px 6px;box-shadow:inset 0 0 0 1px #2a0504,inset 0 0 90px rgba(110,15,10,.30),inset 0 0 22px rgba(110,15,10,.22)}
#mscf .rail{top:6px;bottom:6px;right:0;width:12px}
#mscf .mscf-thumb{left:4px;width:4px;background:#ff4a24}
#mscf .sq{width:8px;height:8px;background:#ff4a24}
${DK} .vig{box-shadow:inset 0 0 0 1px #2a0504,inset 0 0 90px rgba(150,20,12,.35),inset 0 0 22px rgba(150,20,12,.3)}`,
  },
  {
    n: 8, name: "Etched steel", fx: false, fxc: ["#ffffff", "#9aa0a6"], band: 9,
    desc: "9px machined-steel rim with directional rim light and a dark inner groove.",
    sw: "conic-gradient(#f3f4f5,#8c9197,#d9dcde,#5d6368,#f3f4f5)",
    html: ring + '<div class="abs hi"></div><div class="abs key"></div>' + rail,
    css: `#mscf .ring{padding:9px 16px 9px 9px;background:conic-gradient(from 0deg at 50% 50%,#f3f4f5,#8c9197 12%,#d9dcde 25%,#5d6368 37%,#e9ebec 50%,#8c9197 62%,#cfd2d5 75%,#5d6368 87%,#f3f4f5)}
#mscf .key{inset:9px 16px 9px 9px;box-shadow:0 0 0 1px #23272b,inset 0 2px 5px rgba(0,0,0,.28)}
#mscf .hi{inset:0;box-shadow:inset 0 0 0 1px rgba(255,255,255,.75)}
#mscf .rail{top:9px;bottom:9px;right:3px;width:10px;background:#2d3135;box-shadow:inset 0 0 3px #000;border-radius:2px}
#mscf .mscf-thumb{left:1px;width:8px;border-radius:2px;background:linear-gradient(90deg,#b9bdc1,#fafbfb 45%,#8d9297);box-shadow:0 0 0 1px #111}
${DK} .ring{filter:brightness(.72)}`,
  },
  {
    n: 9, name: "Luminous halo, hero teal", fx: true, fxc: ["#bfeef5", "#50aabe"], band: 6,
    desc: "4px dark-teal rim, lit inner edge and a wide soft teal glow pulled from the hero art.",
    sw: "#0b1e25",
    html: ring + '<div class="abs glow"></div>' + rail,
    css: `#mscf .ring{padding:4px 10px 4px 4px;background:#0b1e25}
#mscf .glow{inset:4px 10px 4px 4px;box-shadow:inset 0 0 0 1px #8fd3e0,inset 0 0 18px rgba(80,170,190,.60),inset 0 0 70px rgba(80,170,190,.32),inset 0 0 180px rgba(80,170,190,.16)}
#mscf .rail{top:4px;bottom:4px;right:0;width:10px}
#mscf .mscf-thumb{left:3px;width:4px;border-radius:2px;background:#bfeef5;box-shadow:0 0 10px 2px rgba(120,210,225,.9)}`,
  },
  {
    n: 10, name: "HUD telemetry rail", fx: false, fxc: ["#ffffff", "#bbbbbb"], band: 14,
    desc: "Inset hairline, L-shaped corner brackets, midpoint crosshairs and a tick ruler that tracks scroll.",
    sw: "repeating-linear-gradient(180deg,#111 0 1px,#ddd 1px 5px)",
    html: '<div class="abs line"></div>' + '<div class="abs br" style="left:8px;top:8px;border-right:0;border-bottom:0"></div><div class="abs br" style="right:8px;top:8px;border-left:0;border-bottom:0"></div><div class="abs br" style="left:8px;bottom:8px;border-right:0;border-top:0"></div><div class="abs br" style="right:8px;bottom:8px;border-left:0;border-top:0"></div><div class="abs x" style="left:calc(50% - 5px);top:9px"></div><div class="abs x" style="left:calc(50% - 5px);bottom:9px"></div><div class="abs x" style="left:9px;top:calc(50% - 5px)"></div>' + rail,
    css: `#mscf{mix-blend-mode:difference}
#mscf .line{inset:14px;border:1px solid rgba(255,255,255,.8)}
#mscf .br{width:26px;height:26px;border:2px solid #fff}
#mscf .x{width:11px;height:11px}
#mscf .x:before,#mscf .x:after{content:"";position:absolute;background:#fff}
#mscf .x:before{left:5px;top:0;width:1px;height:11px}
#mscf .x:after{top:5px;left:0;height:1px;width:11px}
#mscf .rail{top:40px;bottom:40px;right:14px;width:14px;background:repeating-linear-gradient(180deg,#fff 0 1px,transparent 1px 8px) right/6px 100% no-repeat,repeating-linear-gradient(180deg,#fff 0 1px,transparent 1px 40px) right/12px 100% no-repeat}
#mscf .mscf-thumb{left:0;width:14px;border:2px solid #fff;border-right:0;background:rgba(255,255,255,.12)}`,
  },
  {
    n: 11, name: "Bone & parchment museum mat", fx: false, fxc: ["#fffaf0", "#d8ccb0"], band: 20,
    desc: "20px bone mat with a white bevel cut and soft shadow, like a print hung in a museum.",
    sw: "#ece4d2",
    html: ring + '<div class="abs bevel"></div>' + rail,
    css: `#mscf .ring{padding:20px;background:linear-gradient(180deg,#f1eadb,#e9e0cc)}
#mscf .bevel{inset:17px;border:3px solid #fbf8f1;box-shadow:inset 0 0 0 1px rgba(120,100,60,.25),inset 2px 3px 6px rgba(60,45,20,.18),0 0 0 1px rgba(120,100,60,.18)}
#mscf .rail{top:20px;bottom:20px;right:7px;width:5px}
#mscf .mscf-thumb{left:2px;width:1px;background:#6b5a3a;box-shadow:0 0 0 .5px rgba(107,90,58,.4)}
${DK} .ring{background:linear-gradient(180deg,#1f1c16,#191710)}
${DK} .bevel{border-color:#3a3427;box-shadow:inset 0 0 0 1px rgba(0,0,0,.6),inset 2px 3px 8px rgba(0,0,0,.6),0 0 0 1px rgba(0,0,0,.5)}
${DK} .mscf-thumb{background:#c8b88f}`,
  },
  {
    n: 12, name: "Obsidian ink monolith", fx: false, fxc: ["#ffffff", "#777777"], band: 10,
    desc: "Heavy 10px matte black frame with a stark white scroll slug in the right side.",
    sw: "#070707",
    html: ring + '<div class="abs key"></div>' + rail,
    css: `#mscf .ring{padding:10px;background:#070707}
#mscf .key{inset:10px;box-shadow:0 0 0 1px rgba(0,0,0,.6)}
#mscf .rail{top:10px;bottom:10px;right:0;width:10px}
#mscf .mscf-thumb{left:3px;width:4px;background:#fff;--tmin:40px}
${DK} .key{box-shadow:0 0 0 1px #2a2f2d}`,
  },
  {
    n: 13, name: "International signal orange", fx: true, fxc: ["#ffb489", "#ff4f00"], band: 6,
    desc: "Sharp 5px Braun/aerospace orange rim with a subtle warm inner glow.",
    sw: "#ff4f00",
    html: ring + '<div class="abs glow"></div>' + rail,
    css: `#mscf .ring{padding:5px 9px 5px 5px;background:#ff4f00}
#mscf .glow{inset:5px 9px 5px 5px;box-shadow:inset 0 0 40px rgba(255,79,0,.14),inset 0 0 8px rgba(255,79,0,.18)}
#mscf .rail{top:5px;bottom:5px;right:0;width:9px}
#mscf .mscf-thumb{left:3px;width:3px;background:#1a0800}
${DK} .glow{box-shadow:inset 0 0 50px rgba(255,79,0,.2),inset 0 0 10px rgba(255,79,0,.3)}`,
  },
  {
    n: 14, name: "British racing green, brass keyline", fx: false, fxc: ["#e3c77e", "#2c6b52"], band: 6,
    desc: "6px archival deep-pine frame with a fine brass hairline keyline inside.",
    sw: "linear-gradient(135deg,#0f2d22 70%,#b8964a 70%)",
    html: ring + '<div class="abs keyl"></div>' + rail,
    css: `#mscf .ring{padding:6px 12px 6px 6px;background:#0f2d22}
#mscf .keyl{inset:6px 12px 6px 6px;box-shadow:inset 0 0 0 1px #b8964a,inset 0 0 0 2px rgba(15,45,34,.6)}
#mscf .rail{top:6px;bottom:6px;right:0;width:12px}
#mscf .mscf-thumb{left:5px;width:2px;background:#d6b465}`,
  },
  {
    n: 15, name: "Anodized titanium", fx: false, fxc: ["#ffffff", "#bdb7ae"], band: 8,
    desc: "8px satin warm-grey metal bezel with a crisp bevel and a darker anodized thumb.",
    sw: "linear-gradient(135deg,#8a8580,#cfcac2,#6f6a64)",
    html: ring + '<div class="abs bev"></div>' + rail,
    css: `#mscf .ring{padding:8px 14px 8px 8px;background:linear-gradient(135deg,#9a958e,#d2cdc5 30%,#8d8881 55%,#c6c1b9 80%,#7b766f)}
#mscf .bev{inset:0;box-shadow:inset 1px 1px 0 rgba(255,255,255,.7),inset -1px -1px 0 rgba(0,0,0,.35),inset 8px 8px 0 -7px rgba(255,255,255,.0)}
#mscf .bev:after{content:"";position:absolute;inset:8px 14px 8px 8px;box-shadow:0 0 0 1px rgba(40,36,32,.65),-1px -1px 0 1px rgba(0,0,0,.15),1px 1px 0 1px rgba(255,255,255,.45)}
#mscf .rail{top:8px;bottom:8px;right:3px;width:8px;background:linear-gradient(90deg,#6d6862,#8c8780);box-shadow:inset 0 1px 2px rgba(0,0,0,.5)}
#mscf .mscf-thumb{left:1px;width:6px;background:linear-gradient(90deg,#3c3833,#57524c)}
${DK} .ring{filter:brightness(.62)}`,
  },
  {
    n: 16, name: "Tungsten warm hairline", fx: true, fxc: ["#ffd9a0", "#ff9e3d"], band: 6,
    desc: "Ultra-thin 2px warm filament with a soft darkroom falloff toward the edges.",
    sw: "radial-gradient(#1a120a 55%,#ffd9a0 56% 62%,#1a120a 63%)",
    html: '<div class="abs fall"></div>' + ring + rail,
    css: `#mscf .ring{padding:2px;background:#ffd9a0;filter:drop-shadow(0 0 3px rgba(255,170,80,.9))}
#mscf .fall{inset:0;box-shadow:inset 0 0 140px rgba(40,22,5,.16),inset 0 0 30px rgba(255,170,80,.12)}
#mscf .rail{top:2px;bottom:2px;right:5px;width:2px}
#mscf .mscf-thumb{left:0;width:2px;background:#ffcf8a;box-shadow:0 0 6px rgba(255,170,80,.9)}
${DK} .fall{box-shadow:inset 0 0 160px rgba(0,0,0,.55),inset 0 0 40px rgba(255,170,80,.14)}`,
  },
  {
    n: 17, name: "Darkroom print border", fx: false, fxc: ["#ffffff", "#888888"], band: 14,
    desc: "14px gallery-black easel border with a fine inner registration line and corner marks.",
    sw: "#0d0d0d",
    html: ring + '<div class="abs reg"></div>' + corners("rm", "3px") + rail,
    css: `#mscf .ring{padding:14px;background:#0d0d0d}
#mscf .reg{inset:18px;border:1px solid var(--ink);opacity:.35}
#mscf .rm{width:8px;height:8px;border:1px solid rgba(255,255,255,.55);border-radius:50%}
#mscf .rm:before,#mscf .rm:after{content:"";position:absolute;background:rgba(255,255,255,.55)}
#mscf .rm:before{left:3px;top:-3px;width:1px;height:12px}
#mscf .rm:after{top:3px;left:-3px;height:1px;width:12px}
#mscf .rail{top:20px;bottom:20px;right:6px;width:2px}
#mscf .mscf-thumb{left:0;width:2px;background:#f2f2f2}
${DK} .ring{background:#000;box-shadow:none}
${DK} .reg{opacity:.22}`,
  },
  {
    n: 18, name: "Blueprint coordinate edge", fx: false, fxc: ["#bfe3f5", "#3f6f8a"], band: 18,
    desc: "Cyan-slate hairline with ticked, numbered coordinates along the top and right.",
    sw: "repeating-linear-gradient(90deg,#3f6f8a 0 1px,#dbe7ec 1px 6px)",
    html: '<div class="abs line"></div><div class="abs tt"></div><div class="abs tr"></div>' + blueprintLabels + rail,
    css: `#mscf{--bp:#3f6f8a}
html[data-site-theme="dark"] #mscf{--bp:#7fb2cc}
#mscf .line{inset:18px;border:1px solid var(--bp);opacity:.85}
#mscf .tt{left:18px;right:18px;top:12px;height:6px;background:repeating-linear-gradient(90deg,var(--bp) 0 1px,transparent 1px 10px) bottom/100% 3px no-repeat,repeating-linear-gradient(90deg,var(--bp) 0 1px,transparent 1px 100px) bottom/100% 6px no-repeat;opacity:.8}
#mscf .tr{top:18px;bottom:18px;right:12px;width:6px;background:repeating-linear-gradient(180deg,var(--bp) 0 1px,transparent 1px 10px) right/3px 100% no-repeat,repeating-linear-gradient(180deg,var(--bp) 0 1px,transparent 1px 100px) right/6px 100% no-repeat;opacity:.8}
#mscf .lbl{font:500 7px/1 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.04em;color:var(--bp);transform:translateX(3px)}
#mscf .lbl.v{transform:translateY(3px)}
#mscf .rail{top:18px;bottom:18px;right:19px;width:4px}
#mscf .mscf-thumb{left:0;width:3px;background:var(--bp);opacity:.9}`,
  },
  {
    n: 19, name: "Triple hairline, fine press", fx: false, fxc: ["#ffffff", "#aaaaaa"], band: 14,
    desc: "Three nested 1px rules at asymmetric spacing, like a fine-press title page.",
    sw: "repeating-linear-gradient(90deg,#222 0 1px,#eee 1px 4px,#222 4px 5px,#eee 5px 11px)",
    html: '<div class="abs r1"></div><div class="abs r2"></div><div class="abs r3"></div>' + rail,
    css: `#mscf .r1{inset:4px;border:1px solid var(--ink)}
#mscf .r2{inset:7px;border:1px solid var(--ink);opacity:.45}
#mscf .r3{inset:14px;border:1px solid var(--ink)}
#mscf .rail{top:14px;bottom:14px;right:9px;width:3px}
#mscf .mscf-thumb{left:0;width:3px;background:var(--ink)}`,
  },
  {
    n: 20, name: "Floating inset frame", fx: false, fxc: ["#ffffff", "#999999"], band: 13,
    desc: "3px ink frame floated 10px off the edges so the grainy paper breathes outside it.",
    sw: "var(--ink)",
    html: '<div class="abs f"></div>' + rail,
    css: `#mscf .f{inset:10px;border:3px solid var(--ink)}
#mscf .rail{top:10px;bottom:10px;right:3px;width:4px}
#mscf .mscf-thumb{left:1px;width:2px;background:var(--ink)}`,
  },
  {
    n: 21, name: "Asymmetric heavy-right rail", fx: false, fxc: ["#ffffff", "#999999"], band: 6,
    desc: "2px hairline top, left and bottom with a bold 22px solid telemetry rail on the right.",
    sw: "linear-gradient(90deg,transparent 60%,var(--ink) 60%)",
    html: ring + '<div class="abs ticks"></div>' + rail,
    css: `#mscf .ring{padding:2px 22px 2px 2px;background:var(--ink)}
#mscf .ticks{top:2px;bottom:2px;right:0;width:22px;background:repeating-linear-gradient(180deg,var(--page) 0 1px,transparent 1px 10%) left 3px top 0/4px 100% no-repeat;opacity:.5}
#mscf .rail{top:2px;bottom:2px;right:0;width:22px}
#mscf .mscf-thumb{left:9px;width:8px;background:var(--page)}`,
  },
  {
    n: 22, name: "Vernier caliper rail", fx: false, fxc: ["#ffffff", "#999999"], band: 22,
    desc: "Hairline perimeter with a graduated mm/cm scale on the right and a sliding vernier.",
    sw: "repeating-linear-gradient(180deg,var(--ink) 0 1px,transparent 1px 4px)",
    html: '<div class="abs line"></div><div class="abs scale"></div>' + rail,
    css: `#mscf .line{inset:6px;border:1px solid var(--ink);opacity:.55}
#mscf .scale{top:6px;bottom:6px;right:6px;width:16px;background:repeating-linear-gradient(180deg,var(--ink) 0 1px,transparent 1px 4px) right/4px 100% no-repeat,repeating-linear-gradient(180deg,var(--ink) 0 1px,transparent 1px 20px) right/7px 100% no-repeat,repeating-linear-gradient(180deg,var(--ink) 0 1px,transparent 1px 40px) right/11px 100% no-repeat;opacity:.7}
#mscf .rail{top:6px;bottom:6px;right:6px;width:18px}
#mscf .mscf-thumb{--th:44px;left:0;width:9px;border-left:2px solid var(--ink);background:repeating-linear-gradient(180deg,var(--ink) 0 1px,transparent 1px 3.6px) left/5px 100% no-repeat}
#mscf .mscf-thumb:after{content:"";position:absolute;left:-2px;top:50%;width:18px;height:1px;background:#d12e1a}`,
  },
  {
    n: 23, name: "Open corner L-brackets", fx: false, fxc: ["#ffffff", "#999999"], band: 12,
    desc: "No side lines, just crisp 32px L-brackets in the corners and a floating scroll pip.",
    sw: "conic-gradient(from 90deg at 30% 30%,var(--ink) 25%,transparent 0)",
    html: '<div class="abs l" style="left:10px;top:10px;border-right:0;border-bottom:0"></div><div class="abs l" style="right:10px;top:10px;border-left:0;border-bottom:0"></div><div class="abs l" style="left:10px;bottom:10px;border-right:0;border-top:0"></div><div class="abs l" style="right:10px;bottom:10px;border-left:0;border-top:0"></div>' + rail,
    css: `#mscf .l{width:32px;height:32px;border:2px solid var(--ink)}
#mscf .rail{top:54px;bottom:54px;right:5px;width:4px}
#mscf .mscf-thumb{--th:24px;left:0;width:4px;background:var(--ink)}`,
  },
  {
    n: 24, name: "Film-strip sprocket rail", fx: false, fxc: ["#ffd9a0", "#e8a33a"], band: 6,
    desc: "35mm stock: thin black edges and a right bezel of perforations that advance as you scroll.",
    sw: "repeating-linear-gradient(180deg,#111 0 5px,#e9e5da 5px 9px)",
    html: ring + '<div class="abs perf"></div>' + rail,
    css: `#mscf .ring{padding:3px 24px 3px 3px;background:#121110}
#mscf .perf{top:3px;bottom:3px;right:7px;width:10px;background:repeating-linear-gradient(180deg,transparent 0 6px,#e9e5da 6px 13px);background-position:0 calc(var(--s,0) * -0.25px);opacity:.9;-webkit-mask:linear-gradient(90deg,#000,#000);border-radius:0}
#mscf .rail{top:3px;bottom:3px;right:2px;width:20px}
#mscf .mscf-thumb{left:0;width:20px;border:1px solid #e8a33a;box-shadow:0 0 6px rgba(232,163,58,.35)}
${DK} .perf{background-image:repeating-linear-gradient(180deg,transparent 0 6px,#2b2a27 6px 13px)}`,
  },
  {
    n: 25, name: "Letterpress debossed recess", fx: false, fxc: ["#ffffff", "#aaaaaa"], band: 8,
    desc: "Inner top/left shadow and bottom/right highlight so the page reads as pressed into stock.",
    sw: "linear-gradient(135deg,#bdbcb5,#f7f6f1)",
    html: '<div class="abs press"></div>' + rail,
    css: `#mscf .press{inset:0;box-shadow:inset 0 0 0 6px rgba(0,0,0,.035),inset 4px 4px 7px rgba(0,0,0,.22),inset 1px 1px 0 rgba(0,0,0,.18),inset -2px -2px 3px rgba(255,255,255,.85),inset -1px -1px 0 rgba(255,255,255,.9)}
#mscf .rail{top:12px;bottom:12px;right:5px;width:5px;box-shadow:inset 1px 1px 2px rgba(0,0,0,.3),inset -1px -1px 0 rgba(255,255,255,.8)}
#mscf .mscf-thumb{left:1px;width:3px;background:rgba(30,37,28,.55)}
${DK} .press{box-shadow:inset 0 0 0 6px rgba(0,0,0,.25),inset 5px 5px 10px rgba(0,0,0,.85),inset 1px 1px 0 rgba(0,0,0,.9),inset -1px -1px 0 rgba(255,255,255,.08),inset -2px -2px 4px rgba(255,255,255,.04)}
${DK} .rail{box-shadow:inset 1px 1px 2px rgba(0,0,0,.9),inset -1px -1px 0 rgba(255,255,255,.08)}
${DK} .mscf-thumb{background:rgba(230,235,230,.45)}`,
  },
  {
    n: 26, name: "Smoked glass inner rim", fx: false, fxc: ["#ffffff", "#9fb0b8"], band: 12,
    desc: "12px translucent smoked-glass perimeter with backdrop blur and a crisp 1px inner edge.",
    sw: "linear-gradient(135deg,rgba(20,22,26,.55),rgba(20,22,26,.25))",
    html: '<div class="abs g t"></div><div class="abs g b"></div><div class="abs g l"></div><div class="abs g r"></div><div class="abs edge"></div>' + rail,
    css: `#mscf .g{background:rgba(16,18,22,.34);-webkit-backdrop-filter:blur(10px) saturate(1.2);backdrop-filter:blur(10px) saturate(1.2)}
#mscf .t{left:0;right:0;top:0;height:12px}
#mscf .b{left:0;right:0;bottom:0;height:12px}
#mscf .l{left:0;top:12px;bottom:12px;width:12px}
#mscf .r{right:0;top:12px;bottom:12px;width:12px}
#mscf .edge{inset:12px;box-shadow:0 0 0 1px rgba(255,255,255,.6),0 0 0 2px rgba(0,0,0,.18)}
#mscf .rail{top:12px;bottom:12px;right:4px;width:4px}
#mscf .mscf-thumb{left:0;width:4px;background:rgba(255,255,255,.85)}
${DK} .g{background:rgba(160,190,200,.08)}
${DK} .edge{box-shadow:0 0 0 1px rgba(255,255,255,.28),0 0 0 2px rgba(0,0,0,.5)}`,
  },
  {
    n: 27, name: "Difference-blend wire", fx: false, fxc: ["#ffffff", "#bbbbbb"], band: 8,
    desc: "2px difference-blend perimeter and corner crosshairs that invert over paper and hero alike.",
    sw: "linear-gradient(90deg,#111 50%,#eee 50%)",
    html: '<div class="abs w"></div>' + corners("ch", "0") + rail,
    css: `#mscf{mix-blend-mode:difference}
#mscf .w{inset:6px;border:2px solid #fff}
#mscf .ch{width:15px;height:15px}
#mscf .ch:before,#mscf .ch:after{content:"";position:absolute;background:#fff}
#mscf .ch:before{left:7px;top:0;width:1px;height:15px}
#mscf .ch:after{top:7px;left:0;height:1px;width:15px}
#mscf .rail{top:16px;bottom:16px;right:1px;width:3px}
#mscf .mscf-thumb{left:0;width:2px;background:#fff}`,
  },
  {
    n: 28, name: "Aged copper patina", fx: false, fxc: ["#9fe0cc", "#c98a5a"], band: 6,
    desc: "6px oxidized copper rim streaked with verdigris and a dark inner keyline.",
    sw: "linear-gradient(135deg,#3d7a6a,#b06a3b,#5fa08a,#8a4a26)",
    html: ring + '<div class="abs keyl"></div>' + rail,
    css: `#mscf .ring{padding:6px 12px 6px 6px;background:linear-gradient(135deg,#3d7a6a 0,#b06a3b 18%,#5fa08a 34%,#8a4a26 50%,#4f8f7c 68%,#a8693f 84%,#5c9a86 100%)}
#mscf .keyl{inset:6px 12px 6px 6px;box-shadow:0 0 0 1px #1c1410,inset 0 0 0 1px rgba(28,20,16,.25)}
#mscf .rail{top:6px;bottom:6px;right:2px;width:8px;background:#1c1410;box-shadow:inset 0 0 2px #000}
#mscf .mscf-thumb{left:2px;width:4px;background:#7fc2ad}`,
  },
  {
    n: 29, name: "Glacier technical blue", fx: true, fxc: ["#f0fbff", "#9ccbe4"], band: 6,
    desc: "4px pale ice-blue technical frame with a steel keyline and a cool inner sheen.",
    sw: "#bfe0f0",
    html: ring + '<div class="abs sheen"></div>' + rail,
    css: `#mscf .ring{padding:4px 9px 4px 4px;background:linear-gradient(180deg,#cfe8f4,#b4d8ea)}
#mscf .sheen{inset:4px 9px 4px 4px;box-shadow:inset 0 0 0 1px #6aa6c4,inset 0 0 34px rgba(170,215,240,.35)}
#mscf .rail{top:4px;bottom:4px;right:0;width:9px}
#mscf .mscf-thumb{left:3px;width:3px;background:#2f6f90}
${DK} .ring{background:linear-gradient(180deg,#9ccbe4,#7fb6d4)}
${DK} .sheen{box-shadow:inset 0 0 0 1px #3d7fa3,inset 0 0 40px rgba(120,190,230,.16)}`,
  },
  {
    n: 30, name: "Swiss gallery, stark", fx: false, fxc: ["#ffffff", "#999999"], band: 18,
    desc: "18px pure white (black in dark mode) architectural mat with a razor inner shadow.",
    sw: "linear-gradient(90deg,#fff 50%,#000 50%)",
    html: ring + '<div class="abs razor"></div>' + rail,
    css: `#mscf .ring{padding:18px;background:#fff}
#mscf .razor{inset:18px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.14),inset 0 1px 0 rgba(0,0,0,.35),inset 0 7px 10px -8px rgba(0,0,0,.45)}
#mscf .rail{top:18px;bottom:18px;right:8px;width:2px}
#mscf .mscf-thumb{left:0;width:2px;background:#000}
${DK} .ring{background:#000}
${DK} .razor{box-shadow:inset 0 0 0 1px rgba(255,255,255,.16),inset 0 1px 0 rgba(255,255,255,.22)}
${DK} .mscf-thumb{background:#fff}`,
  },
];

export const TOTAL = PRESETS.length;
export const pad2 = (n: number) => String(n).padStart(2, "0");

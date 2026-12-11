import { useState } from "react";
import { CloseIcon } from "./Icons";

export type BoardTheme = "classico" | "selva" | "gelo" | "vulcao";
export type GraphicsQuality = "economico" | "equilibrado" | "alto";

const themes: { id: BoardTheme; name: string; description: string; light: string; dark: string; glow: string }[] = [
  { id: "classico", name: "Clássico", description: "Verde e madeira", light: "#e6ddc5", dark: "#4a5940", glow: "#d9fc6d" },
  { id: "selva", name: "Selva", description: "Folhas e pedra", light: "#c9d3a0", dark: "#31583d", glow: "#9cf27b" },
  { id: "gelo", name: "Gelo", description: "Neve e azul glacial", light: "#e5f2f7", dark: "#507b99", glow: "#8fe7ff" },
  { id: "vulcao", name: "Vulcão", description: "Cinzas e lava", light: "#e5c7a4", dark: "#623d37", glow: "#ff9b55" },
];

const qualities: { id: GraphicsQuality; name: string; description: string }[] = [
  { id: "economico", name: "Econômico", description: "Menos animações e efeitos; recomendado para PCs mais lentos." },
  { id: "equilibrado", name: "Equilibrado", description: "Visual completo com desempenho suave." },
  { id: "alto", name: "Alto", description: "Mantém todos os efeitos visuais e animações." },
];

export function SettingsModal({
  theme,
  quality,
  onThemeChange,
  onQualityChange,
  onClose,
}: {
  theme: BoardTheme;
  quality: GraphicsQuality;
  onThemeChange: (theme: BoardTheme) => void;
  onQualityChange: (quality: GraphicsQuality) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"temas" | "graficos">("temas");

  return (
    <div className="fade-in fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-void/85 p-3 backdrop-blur-md sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="settings-title" className="w-full max-w-xl rounded-2xl border border-white/10 bg-coal p-5 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="label text-[9px] text-acid/70">PERSONALIZE SUA PARTIDA</p>
            <h2 id="settings-title" className="mt-1 text-2xl font-semibold text-bone">Configurações</h2>
          </div>
          <button onClick={onClose} aria-label="Fechar configurações" className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-sage/70 hover:text-bone"><CloseIcon className="h-4 w-4" /></button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl border border-white/8 bg-black/15 p-1">
          <button role="tab" aria-selected={tab === "temas"} onClick={() => setTab("temas")} className={`rounded-lg px-3 py-2.5 text-sm font-medium transition ${tab === "temas" ? "bg-acid/10 text-acid" : "text-sage/70 hover:text-bone"}`}>Temas do tabuleiro</button>
          <button role="tab" aria-selected={tab === "graficos"} onClick={() => setTab("graficos")} className={`rounded-lg px-3 py-2.5 text-sm font-medium transition ${tab === "graficos" ? "bg-acid/10 text-acid" : "text-sage/70 hover:text-bone"}`}>Gráficos</button>
        </div>

        {tab === "temas" ? (
          <div role="tabpanel" className="mt-4 grid grid-cols-2 gap-3">
            {themes.map((item) => (
              <button key={item.id} onClick={() => onThemeChange(item.id)} aria-pressed={theme === item.id} className={`rounded-xl border p-3 text-left transition ${theme === item.id ? "border-acid/55 bg-acid/[0.06]" : "border-white/10 bg-white/[0.02] hover:border-white/25"}`}>
                <div className="grid aspect-[2.5/1] grid-cols-8 overflow-hidden rounded-lg border border-black/20">
                  {Array.from({ length: 16 }, (_, index) => <span key={index} style={{ backgroundColor: (Math.floor(index / 8) + index % 8) % 2 === 0 ? item.light : item.dark }} />)}
                </div>
                <span className="mt-2 block text-sm font-semibold text-bone">{item.name}{theme === item.id ? " · Ativo" : ""}</span>
                <span className="mt-0.5 block text-[11px] text-sage/60">{item.description}</span>
              </button>
            ))}
          </div>
        ) : (
          <div role="tabpanel" className="mt-4 space-y-2">
            {qualities.map((item) => (
              <button key={item.id} onClick={() => onQualityChange(item.id)} aria-pressed={quality === item.id} className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition ${quality === item.id ? "border-acid/50 bg-acid/[0.06]" : "border-white/10 hover:border-white/25"}`}>
                <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${quality === item.id ? "border-acid" : "border-sage/40"}`}>{quality === item.id && <span className="h-2 w-2 rounded-full bg-acid" />}</span>
                <span><strong className="block text-sm font-semibold text-bone">{item.name}</strong><span className="mt-0.5 block text-xs leading-relaxed text-sage/65">{item.description}</span></span>
              </button>
            ))}
          </div>
        )}
        <p className="mt-4 text-[10px] text-sage/40">Suas escolhas são salvas neste computador.</p>
      </section>
    </div>
  );
}

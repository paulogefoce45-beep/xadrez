import appIcon from "../../assets/xadrez-icon.png";
import { ArrowRightIcon } from "./Icons";

export function IntroScreen({ onContinue }: { onContinue: () => void }) {
  return (
    <main className="intro-screen relative isolate flex min-h-screen items-center justify-center overflow-hidden px-5 py-10 text-center">
      <div className="intro-grid pointer-events-none absolute inset-0 -z-20" />
      <div className="intro-glow pointer-events-none absolute left-1/2 top-[38%] -z-10 h-[min(72vw,620px)] w-[min(72vw,620px)] -translate-x-1/2 -translate-y-1/2 rounded-full" />

      <div className="intro-content flex w-full max-w-xl flex-col items-center">
        <span className="label intro-kicker mb-6 rounded-full border border-acid/20 bg-acid/[0.06] px-3 py-2 text-[9px] text-acid/80">
          XADREZ ARCADE · 3 MINUTOS
        </span>

        <div className="intro-icon-wrap relative mb-7 w-[min(62vw,300px)]">
          <div className="intro-icon-halo absolute inset-4 rounded-full bg-acid/20 blur-3xl" />
          <img
            src={appIcon}
            alt="Cavalo verde do XADREZ"
            className="intro-icon relative block aspect-square w-full rounded-[28%] shadow-[0_32px_100px_-34px_rgba(0,0,0,0.9)]"
          />
        </div>

        <p className="label mb-3 text-[9px] text-sage/55">UM NOVO JEITO DE JOGAR XADREZ</p>
        <h1 className="max-w-lg text-[clamp(2.6rem,8vw,5rem)] font-semibold leading-[0.92] tracking-[-0.06em] text-bone">
          Domine o tabuleiro.
          <span className="serif-accent mt-1 block font-normal tracking-[-0.035em] text-acid">
            Vença o relógio.
          </span>
        </h1>
        <p className="mt-5 max-w-sm text-sm leading-relaxed text-sage/65 sm:text-base">
          Três minutos. Uma partida em andamento. Faça cada jogada valer.
        </p>

        <button
          type="button"
          onClick={onContinue}
          className="intro-play primary-button group mt-8 flex h-14 min-w-[220px] items-center justify-between gap-8 rounded-xl bg-acid px-5 text-[15px] font-bold tracking-tight text-[#12180c]"
        >
          Jogar agora
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#12180c]/10 transition-transform duration-150 group-hover:translate-x-0.5">
            <ArrowRightIcon className="h-4 w-4" strokeWidth={2.4} />
          </span>
        </button>

        <span className="label mt-6 text-[8px] text-sage/35">APERTE ENTER PARA CONTINUAR</span>
      </div>
    </main>
  );
}

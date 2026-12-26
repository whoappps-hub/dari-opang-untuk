interface IntroScreenProps {
  lamaHubungan: string;
  onStart: () => void;
}

export function IntroScreen({ lamaHubungan, onStart }: IntroScreenProps) {
  return (
    <section className="animate-screen-in relative z-10 flex min-h-[100dvh] w-full flex-col items-center justify-center px-7 py-10 text-center">
      <div className="w-full max-w-[380px] flex flex-col items-center">
        <h1 className="font-display text-[clamp(2.55rem,11vw,3.4rem)] font-bold leading-[1.15] text-[#3E4C6D] [text-wrap:balance] drop-shadow-[0_1px_0_rgba(255,255,255,0.65)]">
          <span className="block">
            sebelum akhir 2026{' '}
            <span aria-hidden="true" className="inline-block align-middle text-[0.78em]">
              🤍
            </span>
          </span>
          <span className="mt-2 block text-[0.72em] font-semibold leading-snug">
            {lamaHubungan}
          </span>
        </h1>

        <p className="mt-6 max-w-[320px] text-[15.5px] font-medium leading-[1.7] text-[#3E4C6D]/90">
          Sebelum akhir 2026, Ini ada sedikit FunGame, supaya kamu bisa tersenyum dan terhibur meskipun jauh disana.
        </p>

        <button
          type="button"
          onClick={onStart}
          className="mt-10 inline-flex min-h-[54px] w-full max-w-[290px] items-center justify-center gap-2 rounded-full bg-[#3E4C6D] px-8 py-3.5 text-[15px] font-semibold tracking-wide text-[#FAF8F1] shadow-[0_10px_24px_rgba(62,76,109,0.28)] transition-all duration-150 hover:bg-[#303B56] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3E4C6D] focus-visible:ring-offset-2 focus-visible:ring-offset-[#EEEBDD] whitespace-nowrap"
        >
          <span>Mulai Petualangan</span>
          <span aria-hidden="true">✿</span>
        </button>
      </div>
    </section>
  );
}

interface LetterScreenProps {
  namaPasangan: string;
  namaSaya: string;
  isiSurat: string;
}

export function LetterScreen({
  namaPasangan,
  namaSaya,
  isiSurat,
}: LetterScreenProps) {
  return (
    <section className="animate-screen-in relative z-10 flex h-[100dvh] w-full flex-col items-center justify-center px-5 py-7">
      <article className="letter-scroll relative w-full max-w-[390px] max-h-[86dvh] overflow-y-auto rounded-[28px] border border-[#3E4C6D]/12 bg-[#FAF8F1]/96 px-7 py-9 shadow-[0_18px_46px_rgba(62,76,109,0.14)]">
        <header className="text-center">
          <h1 className="font-display text-[clamp(2.1rem,9vw,2.75rem)] font-bold leading-[1.18] text-[#3E4C6D] [text-wrap:balance]">
            surat dari hati yang selalu milikmu
          </h1>
          <div
            className="mx-auto mt-4 h-px w-16 bg-[#8A9BC0]/45"
            aria-hidden="true"
          />
        </header>

        <div className="mt-7 space-y-5 text-[15.5px] font-medium leading-[1.88] text-[#3E4C6D]/92">
          <p className="font-display text-[28px] font-semibold leading-snug text-[#3E4C6D]">
            halo {namaPasangan},
          </p>

          <p className="whitespace-pre-line">{isiSurat}</p>
        </div>

        <footer className="mt-10 pt-5 border-t border-[#8A9BC0]/25 text-right">
          <p className="text-[13.5px] font-medium text-[#8A9BC0]">
            dengan sepenuh cinta,
          </p>
          <p className="mt-1 font-display text-[32px] font-bold leading-tight text-[#3E4C6D]">
            {namaSaya}
          </p>
        </footer>
      </article>
    </section>
  );
}

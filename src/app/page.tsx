import { Monogram } from "@/components/monogram";
import wedding from "@/modules/wedding/preview.json";

const format = new Intl.DateTimeFormat("en-GB", {
  day: "numeric", month: "long", year: "numeric", timeZone: wedding.timezone,
});

export default function Home() {
  const ceremony = wedding.ceremonies.find(({ id }) => id === "wedding")!;
  const dates = [...new Set(wedding.ceremonies.map(({ date }) => date))];

  return (
    <main className="text-center">
      <header className="hero grid place-content-center gap-6 px-6">
        <Monogram />
        <p className="label">{wedding.title}</p>
        <h1>{wedding.groom} <i>&amp;</i> {wedding.bride}</h1>
        <p className="text-xl italic">A thousand little moments, one beautiful forever.</p>
        <p className="label leading-7">
          <time dateTime={ceremony.date}>{format.format(new Date(ceremony.date))}</time>
          <br />{ceremony.venue}
        </p>
        <a className="label mx-auto border-b pb-2" href="#celebrations">Celebrations ↓</a>
      </header>
      <section id="celebrations" className="mx-auto max-w-5xl px-6 py-20">
        <h2 className="text-4xl md:text-5xl">The Rituals of Our Love</h2>
        <ol className="mt-10 grid gap-8 md:grid-cols-3">
          {dates.map((date) => (
            <li key={date} className="border-t border-[#cb9690] pt-6">
              <time className="label" dateTime={date}>{format.format(new Date(date))}</time>
              {wedding.ceremonies.filter((item) => item.date === date).map((item) => (
                <p key={item.id} className="mt-3 text-2xl">{item.name}</p>
              ))}
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}

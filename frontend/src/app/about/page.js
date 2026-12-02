import Link from 'next/link';
import { ArrowRight, Compass, HeartHandshake, Leaf, ShieldCheck, Truck } from 'lucide-react';

const values = [
  {
    icon: Compass,
    title: 'Curated with care',
    text: 'Every product is selected for quality, usefulness, and lasting design.'
  },
  {
    icon: Leaf,
    title: 'Made to last',
    text: 'We favor durable materials and partners who take their craft seriously.'
  },
  {
    icon: HeartHandshake,
    title: 'People first',
    text: 'Helpful support, clear policies, and a checkout that respects your time.'
  }
];

export default function AboutPage() {
  return (
    <main className="bg-white">
      <section className="border-b border-slate-100 bg-slate-950 text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-300">Our story</p>
          <h1 className="mt-4 max-w-3xl text-balance text-4xl font-black tracking-tight sm:text-6xl">
            Good design should feel effortless.
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-8 text-slate-300 sm:text-lg">
            LUMA started with a simple idea: make everyday essentials feel a little more special.
            We bring together quality products, honest pricing, and a shopping experience that
            gets out of your way.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          {values.map(({ icon: Icon, title, text }) => (
            <article key={title} className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-600">
                <Icon className="h-6 w-6" />
              </span>
              <h2 className="mt-5 text-xl font-black text-slate-950">{title}</h2>
              <p className="mt-3 text-sm leading-7 text-slate-500">{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="bg-slate-50">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-2 lg:px-8">
          <div id="shipping">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-indigo-600 shadow-sm">
              <Truck className="h-6 w-6" />
            </span>
            <h2 className="mt-5 text-2xl font-black text-slate-950">Shipping</h2>
            <p className="mt-3 text-sm leading-7 text-slate-600">
              Orders over $75 ship free. Smaller orders are delivered with trusted carriers, and
              you&apos;ll get tracking details as soon as your package is on its way.
            </p>
          </div>
          <div id="returns">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-indigo-600 shadow-sm">
              <ShieldCheck className="h-6 w-6" />
            </span>
            <h2 className="mt-5 text-2xl font-black text-slate-950">Returns</h2>
            <p className="mt-3 text-sm leading-7 text-slate-600">
              Not the right fit? Send it back within 30 days in its original condition. We&apos;ll
              make the process straightforward from start to finish.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-[2rem] bg-slate-950 px-8 py-12 text-white sm:flex-row sm:items-center sm:px-12">
          <div>
            <h2 className="text-3xl font-black tracking-tight">Ready to explore?</h2>
            <p className="mt-2 text-sm text-slate-300">Your next favorite is a click away.</p>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-bold text-slate-950 transition hover:-translate-y-0.5"
          >
            Shop collection <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </main>
  );
}

import Link from 'next/link';
import { ArrowRight, Clock3, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';

const details = [
  { icon: Mail, label: 'Email', value: 'hello@luma.store', href: 'mailto:hello@luma.store' },
  { icon: Phone, label: 'Phone', value: '+1 (555) 123-4567', href: 'tel:+15551234567' },
  { icon: MapPin, label: 'Studio', value: '124 Market Street, San Francisco' },
  { icon: Clock3, label: 'Hours', value: 'Mon - Fri, 9:00 AM - 6:00 PM' }
];

export default function ContactPage() {
  return (
    <main className="min-h-[75vh] bg-slate-50/70">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600">Contact</p>
          <h1 className="mt-3 text-4xl font-black tracking-tight text-slate-950 sm:text-5xl">
            We&apos;re here to help
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-slate-500 sm:text-base">
            Questions about an order, a product, or anything else? Reach out and our team will get
            back to you as soon as possible.
          </p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-[1fr_1.1fr]">
          <div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-600">
              <MessageCircle className="h-6 w-6" />
            </span>
            <h2 className="mt-5 text-2xl font-black text-slate-950">Get in touch</h2>
            <p className="mt-3 text-sm leading-7 text-slate-500">
              The fastest way to reach us is email. Include your order number if your question is
              about a purchase.
            </p>
            <ul className="mt-8 space-y-4">
              {details.map(({ icon: Icon, label, value, href }) => (
                <li key={label} className="flex items-start gap-4 rounded-2xl bg-slate-50 p-4">
                  <Icon className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-slate-400">{label}</p>
                    {href ? (
                      <a href={href} className="mt-1 block text-sm font-semibold text-slate-900 hover:text-indigo-600">
                        {value}
                      </a>
                    ) : (
                      <p className="mt-1 text-sm font-semibold text-slate-900">{value}</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col justify-between rounded-[2rem] bg-slate-950 p-8 text-white sm:p-10">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-300">FAQ</p>
              <h2 className="mt-4 text-3xl font-black tracking-tight">Answers, fast</h2>
              <div className="mt-8 space-y-6">
                {[
                  ['Where is my order?', 'Sign in and open My orders to see status and payment details.'],
                  ['How do returns work?', 'Send your item back within 30 days in its original condition.'],
                  ['Is checkout secure?', 'All payments are processed by Stripe on their secure page.']
                ].map(([question, answer]) => (
                  <div key={question} className="border-b border-white/10 pb-5 last:border-0">
                    <p className="text-sm font-bold">{question}</p>
                    <p className="mt-2 text-sm leading-7 text-slate-400">{answer}</p>
                  </div>
                ))}
              </div>
            </div>
            <Link
              href="/account"
              className="mt-10 inline-flex w-fit items-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-bold text-slate-950 transition hover:-translate-y-0.5"
            >
              View my account <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

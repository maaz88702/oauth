import { Geist, Geist_Mono } from 'next/font/google';
import { StoreProvider } from '../../components/providers/StoreProvider';
import CartDrawer from '../../components/store/CartDrawer';
import StoreFooter from '../../components/store/StoreFooter';
import StoreHeader from '../../components/store/StoreHeader';
import StoreToast from '../../components/store/StoreToast';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin']
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin']
});

export const metadata = {
  title: {
    default: 'LUMA — Everyday essentials, elevated',
    template: '%s | LUMA'
  },
  description:
    'Shop thoughtfully chosen essentials with secure Stripe checkout and fast delivery.'
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-white text-slate-900">
        <StoreProvider>
          <StoreHeader />
          <div className="min-h-[60vh] flex-1">{children}</div>
          <StoreFooter />
          <CartDrawer />
          <StoreToast />
        </StoreProvider>
      </body>
    </html>
  );
}

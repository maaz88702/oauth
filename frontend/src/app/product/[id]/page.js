'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Check, Minus, Plus, RotateCcw, ShieldCheck, Truck, Heart, Star } from 'lucide-react';
import ProductCard from '../../../../components/store/ProductCard';
import { formatMoney, loadCatalog } from '@/lib/catalog';
import { apiFetch } from '@/lib/api';
import { useStore } from '@/components/providers/StoreProvider';

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { addToCart, setCartOpen, user, notify } = useStore();
  const productId = decodeURIComponent(String(params.id || ''));
  const [product, setProduct] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [wishlisted, setWishlisted] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [reviewStats, setReviewStats] = useState({ average: 0, count: 0 });
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  useEffect(() => {
    let active = true;

    const load = async () => {
      const result = await loadCatalog();

      if (!active) return;

      setProducts(result.products);
      setProduct(result.products.find((item) => item.id === productId) || null);
      setLoading(false);
    };

    void load();

    return () => {
      active = false;
    };
  }, [productId]);

  useEffect(() => {
    let active = true;
    const loadReviews = async () => {
      const result = await apiFetch(`/api/features/reviews/${encodeURIComponent(productId)}`);
      if (active && result.ok) {
        setReviews(result.data.reviews || []);
        setReviewStats({ average: result.data.average || 0, count: result.data.count || 0 });
      }
    };
    void loadReviews();
    return () => { active = false; };
  }, [productId]);

  useEffect(() => {
    let active = true;
    const loadWishlist = async () => {
      if (!user) {
        if (active) setWishlisted(false);
        return;
      }
      const result = await apiFetch('/api/features/wishlist');
      if (active && result.ok) {
        setWishlisted((result.data.items || []).some((item) => String(item._id || item.id) === productId));
      }
    };
    void loadWishlist();
    return () => { active = false; };
  }, [productId, user]);

  const relatedProducts = useMemo(() => {
    if (!product) return [];

    const sameCategory = products.filter(
      (item) => item.id !== product.id && item.category === product.category
    );

    return (sameCategory.length > 0 ? sameCategory : products.filter((item) => item.id !== product.id)).slice(0, 4);
  }, [product, products]);

  const toggleWishlist = async () => {
    if (!user) {
      notify('Sign in to save favorites', 'error');
      router.push('/login?next=' + encodeURIComponent(`/product/${productId}`));
      return;
    }
    const result = await apiFetch('/api/features/wishlist/toggle', {
      method: 'POST',
      body: JSON.stringify({ productId })
    });
    if (result.ok) {
      setWishlisted(result.data.wished);
      notify(result.data.wished ? 'Saved to wishlist' : 'Removed from wishlist');
    }
  };

  const submitReview = async (event) => {
    event.preventDefault();
    if (!user) {
      notify('Sign in to write a review', 'error');
      return;
    }
    const result = await apiFetch('/api/features/reviews', {
      method: 'POST',
      body: JSON.stringify({ productId, rating, comment })
    });
    if (result.ok) {
      notify('Review saved');
      setComment('');
      const refreshed = await apiFetch(`/api/features/reviews/${encodeURIComponent(productId)}`);
      if (refreshed.ok) {
        setReviews(refreshed.data.reviews || []);
        setReviewStats({ average: refreshed.data.average || 0, count: refreshed.data.count || 0 });
      }
    }
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid animate-pulse gap-10 lg:grid-cols-2">
          <div className="aspect-square rounded-[2rem] bg-slate-100" />
          <div className="space-y-5 py-8">
            <div className="h-4 w-24 rounded bg-slate-100" />
            <div className="h-12 w-3/4 rounded bg-slate-100" />
            <div className="h-6 w-32 rounded bg-slate-100" />
            <div className="h-24 rounded bg-slate-100" />
            <div className="h-12 rounded bg-slate-100" />
          </div>
        </div>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
        <h1 className="text-3xl font-black text-slate-950">Product not found</h1>
        <p className="mt-3 text-sm text-slate-500">
          This product may have been removed or the link is incorrect.
        </p>
        <Link
          href="/shop"
          className="mt-8 inline-flex items-center gap-2 rounded-full bg-slate-950 px-6 py-3 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Back to shop
        </Link>
      </main>
    );
  }

  const images = product.images.length > 0 ? product.images : [null];

  return (
    <main className="bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <nav className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-400">
          <Link href="/" className="hover:text-indigo-600">
            Home
          </Link>
          <span>/</span>
          <Link href="/shop" className="hover:text-indigo-600">
            Shop
          </Link>
          <span>/</span>
          <span className="text-slate-700">{product.name}</span>
        </nav>

        <div className="mt-8 grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <div className="grid aspect-square place-items-center overflow-hidden rounded-[2rem] border border-slate-200 bg-gradient-to-br from-slate-50 via-white to-indigo-50 text-[10rem]">
              {images[activeImage] ? (
                <img
                  src={images[activeImage]}
                  alt={product.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span aria-hidden="true">{product.emoji}</span>
              )}
            </div>
            {images.length > 1 && (
              <div className="mt-4 flex gap-3 overflow-x-auto">
                {images.map((image, index) => (
                  <button
                    key={image + index}
                    type="button"
                    onClick={() => setActiveImage(index)}
                    aria-label={`View image ${index + 1}`}
                    className={`grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-2xl border-2 bg-slate-50 text-3xl transition ${
                      activeImage === index ? 'border-indigo-600' : 'border-transparent hover:border-slate-300'
                    }`}
                  >
                    {image ? (
                      <img src={image} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <span aria-hidden="true">{product.emoji}</span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="lg:py-6">
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-indigo-700">
                {product.badge}
              </span>
              <span className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                {product.category}
              </span>
            </div>
            <h1 className="mt-5 text-balance text-4xl font-black tracking-tight text-slate-950 sm:text-5xl">
              {product.name}
            </h1>
            <p className="mt-5 text-3xl font-black text-slate-950">
              {formatMoney(product.price, product.currency)}
            </p>
            <p className="mt-6 text-base leading-8 text-slate-600">{product.description}</p>

            <div className="mt-8 flex items-center gap-4">
              <div className="flex items-center rounded-full border border-slate-200 bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                  aria-label="Decrease quantity"
                  className="grid h-12 w-12 place-items-center rounded-full text-slate-600 transition hover:bg-slate-100"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-8 text-center font-bold text-slate-950">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((current) => current + 1)}
                  aria-label="Increase quantity"
                  className="grid h-12 w-12 place-items-center rounded-full text-slate-600 transition hover:bg-slate-100"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <span className="text-sm text-slate-500">
                Total:{' '}
                <strong className="text-slate-950">
                  {formatMoney(product.price * quantity, product.currency)}
                </strong>
              </span>
            </div>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => addToCart(product, quantity)}
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-indigo-600 px-6 py-4 text-sm font-bold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700"
              >
                Add to bag
              </button>
              <button
                type="button"
                onClick={() => {
                  addToCart(product, quantity);
                  setCartOpen(false);
                  router.push('/checkout');
                }}
                className="flex flex-1 items-center justify-center rounded-full border border-slate-900 px-6 py-4 text-sm font-bold text-slate-950 transition hover:bg-slate-950 hover:text-white"
              >
                Buy it now
              </button>
              <button
                type="button"
                onClick={() => void toggleWishlist()}
                aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                className={`grid h-14 w-14 shrink-0 place-items-center rounded-full border transition ${
                  wishlisted ? 'border-rose-200 bg-rose-50 text-rose-600' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Heart className="h-5 w-5" fill={wishlisted ? 'currentColor' : 'none'} />
              </button>
            </div>

            <div className="mt-9 grid gap-3 border-t border-slate-200 pt-7 sm:grid-cols-3">
              {[
                [Truck, 'Free delivery', 'Over $75'],
                [ShieldCheck, 'Secure payment', 'Stripe protected'],
                [RotateCcw, 'Easy returns', '30-day window']
              ].map(([Icon, title, text]) => (
                <div key={title} className="rounded-2xl bg-slate-50 p-4">
                  <Icon className="h-5 w-5 text-indigo-600" />
                  <p className="mt-3 text-sm font-bold text-slate-900">{title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{text}</p>
                </div>
              ))}
            </div>

            <div className="mt-8 rounded-2xl border border-slate-200 p-5">
              <h2 className="text-sm font-bold text-slate-950">Product details</h2>
              <ul className="mt-4 space-y-2 text-sm text-slate-600">
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-600" /> Sourced from our verified catalog
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-600" /> Product ID: {product.id}
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-600" /> {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
                </li>
              </ul>
            </div>
          </div>
        </div>

        <section className="mt-16 grid gap-6 border-t border-slate-100 pt-10 lg:grid-cols-[1fr_360px]">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-black text-slate-950">Customer reviews</h2>
              <span className="rounded-full bg-amber-50 px-3 py-1 text-sm font-bold text-amber-700">
                {reviewStats.average || 0} / 5 · {reviewStats.count}
              </span>
            </div>
            <div className="mt-5 space-y-3">
              {reviews.length === 0 ? (
                <p className="rounded-2xl bg-slate-50 p-5 text-sm text-slate-500">No reviews yet.</p>
              ) : reviews.map((review) => (
                <article key={String(review._id)} className="rounded-2xl border border-slate-200 p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-bold text-slate-900">{review.userId?.name || 'Customer'}</p>
                    <p className="flex items-center gap-1 text-sm font-bold text-amber-600">
                      <Star className="h-4 w-4 fill-current" /> {review.rating}
                    </p>
                  </div>
                  {review.comment && <p className="mt-2 text-sm text-slate-600">{review.comment}</p>}
                </article>
              ))}
            </div>
          </div>
          <form onSubmit={submitReview} className="h-fit rounded-3xl border border-slate-200 p-5">
            <h3 className="text-sm font-black text-slate-950">Write a review</h3>
            <label className="mt-4 block text-xs font-bold text-slate-600">
              Rating
              <select value={rating} onChange={(event) => setRating(Number(event.target.value))} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2.5">
                {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} stars</option>)}
              </select>
            </label>
            <textarea value={comment} onChange={(event) => setComment(event.target.value)} rows={4} placeholder="Share your experience..." className="mt-3 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
            <button type="submit" className="mt-3 w-full rounded-full bg-slate-950 px-5 py-3 text-sm font-bold text-white">
              Submit review
            </button>
          </form>
        </section>

        {relatedProducts.length > 0 && (
          <section className="mt-20 border-t border-slate-100 pt-14">
            <h2 className="text-2xl font-black tracking-tight text-slate-950">You may also like</h2>
            <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {relatedProducts.map((item) => (
                <ProductCard key={item.id} product={item} compact />
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

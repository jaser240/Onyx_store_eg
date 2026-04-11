import { Link } from "wouter";

export function Footer() {
  return (
    <footer className="border-t border-onyx-border py-12 px-6 mt-20 bg-onyx-surface">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8">
        <div>
          <h3 className="text-xl font-black tracking-widest mb-4 text-onyx-text">ONYX</h3>
          <p className="text-onyx-muted text-sm">Own the dark. Premium streetwear for the chosen few.</p>
        </div>
        <div>
          <h4 className="font-black mb-4 uppercase tracking-wider text-sm text-onyx-text">Shop</h4>
          <ul className="space-y-2 text-onyx-muted text-sm">
            <li><Link href="/shop?section=new_collection" className="hover:text-onyx-text transition-colors">New Collection</Link></li>
            <li><Link href="/shop?section=best_sellers" className="hover:text-onyx-text transition-colors">Best Sellers</Link></li>
            <li><Link href="/shop?section=limited_edition" className="hover:text-onyx-text transition-colors">Limited Edition</Link></li>
            <li><Link href="/wishlist" className="hover:text-onyx-text transition-colors">Wishlist</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-black mb-4 uppercase tracking-wider text-sm text-onyx-text">Support</h4>
          <ul className="space-y-2 text-onyx-muted text-sm">
            <li><Link href="/help" className="hover:text-onyx-text transition-colors">FAQ</Link></li>
            <li><Link href="/help" className="hover:text-onyx-text transition-colors">Shipping & Returns</Link></li>
            <li><a href="https://wa.me/201214540380" target="_blank" rel="noreferrer" className="hover:text-onyx-text transition-colors">Contact via WhatsApp</a></li>
          </ul>
        </div>
        <div>
          <h4 className="font-black mb-4 uppercase tracking-wider text-sm text-onyx-text">Info</h4>
          <ul className="space-y-2 text-onyx-muted text-sm">
            <li><Link href="#" className="hover:text-onyx-text transition-colors">Privacy Policy</Link></li>
            <li><Link href="#" className="hover:text-onyx-text transition-colors">Terms of Service</Link></li>
            <li><Link href="/admin" className="hover:text-onyx-text transition-colors text-xs opacity-40 mt-4 block">Admin</Link></li>
          </ul>
        </div>
      </div>
      <div className="max-w-7xl mx-auto mt-12 pt-8 border-t border-onyx-border text-center text-onyx-muted text-xs">
        &copy; {new Date().getFullYear()} ONYX. All rights reserved.
      </div>
    </footer>
  );
}
